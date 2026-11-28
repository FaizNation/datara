const crypto = require('crypto');
const { Op, fn, col } = require('sequelize');
const {
  sequelize,
  Booking,
  BookingItem,
  BookingPayment,
  EventType,
  BundlePackage,
  RecommendationRule,
  User,
} = require('../models');
const config = require('../config/env');
const pricingService = require('./pricingService');
const { paginateModel, parsePagination, buildPaginationMeta } = require('../utils/pagination');
const {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} = require('../utils/errors');

function generateBookingCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RC-${datePart}-${randPart}`;
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysDateString(baseDateStr, days) {
  const d = new Date(`${baseDateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Checks booking capacity for a given date or rolling 1-year window.
 * Only 'confirmed' bookings count toward the max 3/day capacity (AC-12..AC-15).
 */
async function getAvailability({ date, start_date, end_date } = {}) {
  const maxCapacity = config.businessRules.maxConfirmedBookingsPerDate;
  const today = getTodayDateString();
  const maxRollingEnd = addDaysDateString(today, config.businessRules.calendarRollingDays);

  if (date) {
    const confirmedCount = await Booking.count({
      where: {
        event_date: date,
        status: 'confirmed',
      },
    });
    const remainingSlots = Math.max(0, maxCapacity - confirmedCount);
    return {
      date,
      max_capacity: maxCapacity,
      confirmed_count: confirmedCount,
      remaining_slots: remainingSlots,
      status: confirmedCount >= maxCapacity ? 'Fully booked' : 'Available',
      is_available: confirmedCount < maxCapacity,
    };
  }

  const rangeStart = start_date && start_date >= today ? start_date : today;
  const rangeEnd = end_date && end_date <= maxRollingEnd ? end_date : maxRollingEnd;

  const rows = await Booking.findAll({
    attributes: [
      'event_date',
      [fn('COUNT', col('id')), 'confirmed_count'],
    ],
    where: {
      status: 'confirmed',
      event_date: {
        [Op.between]: [rangeStart, rangeEnd],
      },
    },
    group: ['event_date'],
    order: [['event_date', 'ASC']],
    raw: true,
  });

  const datesWithBookings = rows.map((r) => {
    const confirmedCount = Number(r.confirmed_count);
    const remainingSlots = Math.max(0, maxCapacity - confirmedCount);
    return {
      event_date: r.event_date,
      confirmed_count: confirmedCount,
      remaining_slots: remainingSlots,
      status: confirmedCount >= maxCapacity ? 'Fully booked' : 'Available',
      is_available: confirmedCount < maxCapacity,
    };
  });

  return {
    range: {
      start_date: rangeStart,
      end_date: rangeEnd,
    },
    max_capacity_per_date: maxCapacity,
    booked_dates: datesWithBookings,
  };
}

/**
 * Creates a new booking with backend-computed dynamic pricing and immutable item snapshots (AC-17, AC-18).
 */
async function createBooking(userId, payload) {
  const {
    event_type,
    event_date,
    event_time,
    location,
    invitation_quantity,
    budget,
    configuration_type = 'custom',
    bundle_id = null,
    recommendation_rule_id = null,
    items = [],
    custom_bundle_items = null,
    client_total_amount = null,
    notes = null,
  } = payload;

  const today = getTodayDateString();
  if (event_date < today) {
    throw new BadRequestError('Event date cannot be in the past', null, 'INVALID_EVENT_DATE');
  }

  const maxRollingEnd = addDaysDateString(today, config.businessRules.calendarRollingDays);
  if (event_date > maxRollingEnd) {
    throw new BadRequestError(
      `Event date must be within ${config.businessRules.calendarRollingDays} days from today`,
      null,
      'DATE_OUT_OF_RANGE'
    );
  }

  // Strictly calculate pricing on backend from DB
  const pricingResult = await pricingService.calculatePricing({
    event_type,
    invitation_quantity,
    mode: configuration_type === 'bundle' || bundle_id ? 'bundle' : configuration_type,
    items,
    bundle_id,
    custom_bundle_items,
  });

  // Reject price manipulation if client sent a mismatched total (AC-18)
  if (
    client_total_amount !== null &&
    client_total_amount !== undefined &&
    Number(client_total_amount) !== pricingResult.total_amount
  ) {
    throw new BadRequestError(
      'Submitted total amount does not match backend calculation',
      null,
      'PRICE_MANIPULATION_DETECTED'
    );
  }

  if (recommendation_rule_id) {
    const rule = await RecommendationRule.findOne({
      where: { id: recommendation_rule_id, is_active: true },
    });
    if (!rule) {
      throw new BadRequestError('Invalid recommendation_rule_id');
    }
  }

  const eventTypeRecord = await EventType.findOne({
    where: { code: pricingResult.event_summary.event_type },
  });

  // Check current capacity on the date before creating pending booking
  const confirmedCount = await Booking.count({
    where: { event_date, status: 'confirmed' },
  });
  if (confirmedCount >= config.businessRules.maxConfirmedBookingsPerDate) {
    throw new ConflictError(
      `Date ${event_date} is fully booked (${config.businessRules.maxConfirmedBookingsPerDate}/${config.businessRules.maxConfirmedBookingsPerDate} confirmed)`,
      'DATE_FULLY_BOOKED'
    );
  }

  const booking = await sequelize.transaction(async (t) => {
    const created = await Booking.create(
      {
        booking_code: generateBookingCode(),
        user_id: userId,
        event_type_id: eventTypeRecord.id,
        event_type_code: eventTypeRecord.code,
        event_date,
        event_time: event_time || null,
        location,
        invitation_quantity,
        estimated_attendees: pricingResult.event_summary.estimated_attendees,
        budget: Number(budget),
        total_amount: pricingResult.total_amount,
        paid_amount: 0,
        remaining_amount: pricingResult.total_amount,
        configuration_type: pricingResult.configuration_type,
        bundle_id: pricingResult.bundle ? pricingResult.bundle.id : null,
        recommendation_rule_id: recommendation_rule_id || null,
        status: 'pending',
        notes,
        submitted_at: new Date(),
      },
      { transaction: t }
    );

    const itemRows = pricingResult.items.map((item) => ({
      booking_id: created.id,
      service_id: item.service_id,
      menu_id: item.menu_id,
      bundle_id: item.bundle_id,
      service_name_snapshot: item.service_name_snapshot,
      menu_name_snapshot: item.menu_name_snapshot,
      unit_price_snapshot: item.unit_price_snapshot,
      portions: item.portions,
      subtotal: item.subtotal,
      configuration_type: item.configuration_type,
      slot_index: item.slot_index,
    }));

    await BookingItem.bulkCreate(itemRows, { transaction: t });
    return created;
  });

  return getBookingById(booking.id, { id: userId, role: 'customer' });
}

async function getBookingById(bookingId, requestingUser) {
  const booking = await Booking.findByPk(bookingId, {
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] },
      { model: EventType, as: 'event_type', attributes: ['id', 'code', 'name'] },
      { model: BundlePackage, as: 'bundle', required: false },
      { model: RecommendationRule, as: 'recommendation_rule', required: false },
      { model: BookingItem, as: 'items', order: [['slot_index', 'ASC']] },
      { model: BookingPayment, as: 'payments', order: [['created_at', 'DESC']] },
    ],
  });

  if (!booking) {
    throw new NotFoundError('Booking not found');
  }

  if (requestingUser.role !== 'admin' && booking.user_id !== requestingUser.id) {
    throw new ForbiddenError('You do not have permission to view this booking');
  }

  return booking;
}

async function getMyBookings(userId, query = {}) {
  const where = { user_id: userId };
  if (query.status) {
    where.status = query.status;
  }

  return paginateModel(
    Booking,
    {
      where,
      include: [
        { model: EventType, as: 'event_type', attributes: ['id', 'code', 'name'] },
        { model: BookingItem, as: 'items' },
        { model: BookingPayment, as: 'payments' },
      ],
      order: [['created_at', 'DESC']],
    },
    query
  );
}

/**
 * Admin updates booking status.
 * Uses a MySQL named advisory lock per event_date + DB transaction to prevent overbooking
 * when concurrent approvals happen at the exact same time (AC-16).
 */
async function updateBookingStatus(bookingId, newStatus) {
  const existingBooking = await Booking.findByPk(bookingId);
  if (!existingBooking) {
    throw new NotFoundError('Booking not found');
  }

  if (newStatus !== 'confirmed') {
    return sequelize.transaction(async (t) => {
      const booking = await Booking.findByPk(bookingId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      booking.status = newStatus;
      await booking.save({ transaction: t });
      return booking;
    });
  }

  const lockName = `reza_catering_date_${existingBooking.event_date}`;
  const lockConn = await sequelize.connectionManager.getConnection();

  try {
    const [lockRows] = await lockConn.promise().query('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
    if (lockRows?.[0]?.acquired !== 1) {
      throw new ConflictError('Could not acquire date capacity lock, please retry');
    }

    return await sequelize.transaction(async (t) => {
      const booking = await Booking.findByPk(bookingId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (booking.status !== 'confirmed') {
        const confirmedCount = await Booking.count({
          where: {
            event_date: booking.event_date,
            status: 'confirmed',
          },
          transaction: t,
        });

        if (confirmedCount >= config.businessRules.maxConfirmedBookingsPerDate) {
          throw new ConflictError(
            `Cannot confirm booking: date ${booking.event_date} already has ${confirmedCount} confirmed bookings (max ${config.businessRules.maxConfirmedBookingsPerDate})`,
            'DATE_FULLY_BOOKED'
          );
        }

        booking.confirmed_at = new Date();
      }

      booking.status = 'confirmed';
      await booking.save({ transaction: t });
      return booking;
    });
  } finally {
    await lockConn
      .promise()
      .query('SELECT RELEASE_LOCK(?)', [lockName])
      .catch(() => {});
    sequelize.connectionManager.releaseConnection(lockConn);
  }
}

module.exports = {
  getAvailability,
  createBooking,
  getBookingById,
  getMyBookings,
  updateBookingStatus,
};
