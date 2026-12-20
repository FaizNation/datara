const bcrypt = require('bcryptjs');
const { fn, col } = require('sequelize');
const {
  sequelize,
  Service,
  ServicePrice,
  Menu,
  MenuCategory,
  Package,
  PackageComponent,
  PackageMenuOption,
  BundlePackage,
  BundleItem,
  RecommendationRule,
  Booking,
  BookingItem,
  BookingPayment,
  EventType,
  User,
  RefreshToken,
} = require('../models');
const { BadRequestError, NotFoundError } = require('../utils/errors');
const { paginateModel } = require('../utils/pagination');

async function getDashboardStats() {
  const [bookingsByStatus, paymentsByStatus, totalRevenueVerified] = await Promise.all([
    Booking.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    }),
    BookingPayment.findAll({
      attributes: ['verification_status', [fn('COUNT', col('id')), 'count']],
      group: ['verification_status'],
      raw: true,
    }),
    BookingPayment.sum('amount', {
      where: { verification_status: 'verified' },
    }),
  ]);

  return {
    bookings_by_status: bookingsByStatus.reduce((acc, r) => {
      acc[r.status] = Number(r.count);
      return acc;
    }, {}),
    payments_by_status: paymentsByStatus.reduce((acc, r) => {
      acc[r.verification_status] = Number(r.count);
      return acc;
    }, {}),
    total_verified_revenue: Number(totalRevenueVerified || 0),
  };
}

async function listAdminBookings(query = {}) {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.event_date) where.event_date = query.event_date;

  return paginateModel(
    Booking,
    {
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] },
        { model: EventType, as: 'event_type', attributes: ['id', 'code', 'name'] },
        { model: BookingItem, as: 'items' },
        { model: BookingPayment, as: 'payments' },
      ],
      order: [['created_at', 'DESC']],
    },
    query,
    { defaultLimit: 20 }
  );
}

// --- Services CRUD ---
async function listServices(query = {}) {
  return paginateModel(
    Service,
    {
      include: [{ model: ServicePrice, as: 'prices' }],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createService(data) {
  return Service.create(data);
}

async function updateService(id, data) {
  const service = await Service.findByPk(id);
  if (!service) throw new NotFoundError('Service not found');
  return service.update(data);
}

async function deleteService(id) {
  const service = await Service.findByPk(id);
  if (!service) throw new NotFoundError('Service not found');
  await service.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Menus CRUD ---
async function listMenus(query = {}) {
  return paginateModel(
    Menu,
    {
      include: [
        { model: Service, as: 'service', attributes: ['id', 'code', 'name'] },
        { model: MenuCategory, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createMenu(data) {
  return Menu.create(data);
}

async function updateMenu(id, data) {
  const menu = await Menu.findByPk(id);
  if (!menu) throw new NotFoundError('Menu not found');
  return menu.update(data);
}

async function deleteMenu(id) {
  const menu = await Menu.findByPk(id);
  if (!menu) throw new NotFoundError('Menu not found');
  await menu.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Catalog 2027 Packages CRUD ---
const PACKAGE_COMPONENT_FIELDS = [
  'sort_order',
  'component_type',
  'label',
  'selection_count',
  'options_json',
  'joglo_price_rp',
  'qty_pax',
  'ref_package_id',
  'ref_menu_id',
];

const packageInclude = [
  {
    model: PackageComponent,
    as: 'components',
    required: false,
    include: [
      {
        model: MenuCategory,
        as: 'categories',
        through: { attributes: [] },
        attributes: ['id', 'name', 'slug'],
        required: false,
      },
    ],
  },
];

async function replacePackageComponents(packageId, components, transaction) {
  await PackageComponent.destroy({ where: { package_id: packageId }, transaction });
  for (const comp of components) {
    const data = { package_id: packageId };
    for (const field of PACKAGE_COMPONENT_FIELDS) {
      if (comp[field] !== undefined) data[field] = comp[field];
    }
    const created = await PackageComponent.create(data, { transaction });
    if (Array.isArray(comp.category_ids)) {
      await created.setCategories(comp.category_ids, { transaction });
    }
  }
}

async function listPackages(query = {}) {
  return paginateModel(
    Package,
    {
      include: packageInclude,
      order: [
        ['id', 'ASC'],
        [{ model: PackageComponent, as: 'components' }, 'sort_order', 'ASC'],
      ],
    },
    query
  );
}

async function createPackage(data) {
  const { components = [], ...packageData } = data;
  return sequelize.transaction(async (t) => {
    const pkg = await Package.create(packageData, { transaction: t });
    if (Array.isArray(components) && components.length > 0) {
      await replacePackageComponents(pkg.id, components, t);
    }
    return Package.findByPk(pkg.id, { include: packageInclude, transaction: t });
  });
}

async function updatePackage(id, data) {
  const pkg = await Package.findByPk(id);
  if (!pkg) throw new NotFoundError('Package not found');
  const { components, id: _ignoredId, ...packageData } = data;
  return sequelize.transaction(async (t) => {
    await pkg.update(packageData, { transaction: t });
    if (components !== undefined) {
      if (!Array.isArray(components)) {
        throw new BadRequestError('components must be an array');
      }
      await replacePackageComponents(pkg.id, components, t);
    }
    return Package.findByPk(pkg.id, { include: packageInclude, transaction: t });
  });
}

async function deletePackage(id) {
  const pkg = await Package.findByPk(id);
  if (!pkg) throw new NotFoundError('Package not found');
  await pkg.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Package Menu Options CRUD ---
async function listPackageMenuOptions(query = {}) {
  return paginateModel(
    PackageMenuOption,
    {
      include: [
        { model: MenuCategory, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createPackageMenuOption(data) {
  return PackageMenuOption.create(data);
}

async function updatePackageMenuOption(id, data) {
  const option = await PackageMenuOption.findByPk(id);
  if (!option) throw new NotFoundError('Package menu option not found');
  return option.update(data);
}

async function deletePackageMenuOption(id) {
  const option = await PackageMenuOption.findByPk(id);
  if (!option) throw new NotFoundError('Package menu option not found');
  await option.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Bundles CRUD (is_customizable remains false in MVP) ---
async function listBundles(query = {}) {
  return paginateModel(
    BundlePackage,
    {
      include: [{ model: BundleItem, as: 'items' }],
      order: [['price', 'ASC']],
    },
    query
  );
}

async function createBundle(data) {
  return BundlePackage.create({
    ...data,
    is_customizable: false,
  });
}

async function updateBundle(id, data) {
  const bundle = await BundlePackage.findByPk(id);
  if (!bundle) throw new NotFoundError('Bundle not found');
  if (data.is_customizable === true) {
    throw new BadRequestError('Bundle customization is disabled in MVP');
  }
  return bundle.update({ ...data, is_customizable: false });
}

async function deleteBundle(id) {
  const bundle = await BundlePackage.findByPk(id);
  if (!bundle) throw new NotFoundError('Bundle not found');
  await bundle.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Recommendation Rules CRUD ---
async function listRules(query = {}) {
  return paginateModel(
    RecommendationRule,
    { order: [['priority', 'ASC'], ['id', 'ASC']] },
    query
  );
}

async function createRule(data) {
  return RecommendationRule.create(data);
}

async function updateRule(id, data) {
  const rule = await RecommendationRule.findByPk(id);
  if (!rule) throw new NotFoundError('Recommendation rule not found');
  return rule.update(data);
}

async function deleteRule(id) {
  const rule = await RecommendationRule.findByPk(id);
  if (!rule) throw new NotFoundError('Recommendation rule not found');
  await rule.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Users CRUD ---
const USER_PUBLIC_ATTRIBUTES = { exclude: ['password_hash'] };

async function listUsers(query = {}) {
  const where = {};
  if (query.role) where.role = query.role;
  if (query.is_active !== undefined && query.is_active !== '') {
    where.is_active = ['true', '1', true].includes(query.is_active);
  }

  return paginateModel(
    User,
    {
      where,
      attributes: USER_PUBLIC_ATTRIBUTES,
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createUser(data) {
  const { password, ...userData } = data;
  const user = await User.create({
    ...userData,
    email: userData.email.toLowerCase(),
    password_hash: await bcrypt.hash(password, 10),
  });
  return User.findByPk(user.id, { attributes: USER_PUBLIC_ATTRIBUTES });
}

async function updateUser(id, data, requestingUser) {
  const user = await User.findByPk(id);
  if (!user) throw new NotFoundError('User not found');

  if (requestingUser && requestingUser.id === user.id) {
    if (data.role !== undefined && data.role !== user.role) {
      throw new BadRequestError('Cannot change your own role');
    }
    if (data.is_active === false) {
      throw new BadRequestError('Cannot deactivate your own account');
    }
  }

  const { password, ...userData } = data;
  const changes = { ...userData };
  if (changes.email) changes.email = changes.email.toLowerCase();
  if (password) changes.password_hash = await bcrypt.hash(password, 10);

  await user.update(changes);
  if (password || changes.is_active === false) {
    await RefreshToken.update(
      { revoked_at: new Date() },
      { where: { user_id: user.id, revoked_at: null } }
    );
  }
  return User.findByPk(user.id, { attributes: USER_PUBLIC_ATTRIBUTES });
}

async function deleteUser(id, requestingUser) {
  if (requestingUser && requestingUser.id === Number(id)) {
    throw new BadRequestError('Cannot delete your own account');
  }
  const user = await User.findByPk(id);
  if (!user) throw new NotFoundError('User not found');

  // Soft delete: keep booking/payment history intact.
  await user.update({ is_active: false });
  await RefreshToken.update(
    { revoked_at: new Date() },
    { where: { user_id: user.id, revoked_at: null } }
  );
  return { deleted: true, deactivated: true, id: Number(id) };
}

// --- Payments List ---
async function listPayments(query = {}) {
  const where = {};
  if (query.verification_status) where.verification_status = query.verification_status;
  if (query.booking_id) where.booking_id = query.booking_id;

  return paginateModel(
    BookingPayment,
    {
      where,
      include: [
        { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'total_amount', 'status'] },
        { model: User, as: 'verifier', attributes: ['id', 'name', 'email'], required: false },
      ],
      order: [['created_at', 'DESC']],
    },
    query
  );
}

module.exports = {
  getDashboardStats,
  listAdminBookings,
  listServices,
  createService,
  updateService,
  deleteService,
  listMenus,
  createMenu,
  updateMenu,
  deleteMenu,
  listPackages,
  createPackage,
  updatePackage,
  deletePackage,
  listPackageMenuOptions,
  createPackageMenuOption,
  updatePackageMenuOption,
  deletePackageMenuOption,
  listBundles,
  createBundle,
  updateBundle,
  deleteBundle,
  listRules,
  createRule,
  updateRule,
  deleteRule,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listPayments,
};
