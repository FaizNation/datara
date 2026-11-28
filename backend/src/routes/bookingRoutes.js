const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createBookingSchema, submitPaymentSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/availability', bookingController.getAvailability);
router.post('/', authenticate, validate(createBookingSchema), bookingController.createBooking);
router.get('/:id', authenticate, bookingController.getBookingById);
router.post(
  '/:id/payments',
  authenticate,
  validate(submitPaymentSchema),
  bookingController.submitPayment
);

module.exports = router;
