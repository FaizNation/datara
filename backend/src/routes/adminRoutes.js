const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { updateBookingStatusSchema, verifyPaymentSchema, createAdminUserSchema, updateAdminUserSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);

// Bookings management
router.get('/bookings', adminController.listBookings);
router.patch(
  '/bookings/:id/status',
  validate(updateBookingStatusSchema),
  adminController.updateBookingStatus
);

// Services CRUD
router.get('/services', adminController.services.list);
router.post('/services', adminController.services.create);
router.put('/services/:id', adminController.services.update);
router.patch('/services/:id', adminController.services.update);
router.delete('/services/:id', adminController.services.remove);

// Menus CRUD
router.get('/menus', adminController.menus.list);
router.post('/menus', adminController.menus.create);
router.put('/menus/:id', adminController.menus.update);
router.patch('/menus/:id', adminController.menus.update);
router.delete('/menus/:id', adminController.menus.remove);

// Catalog 2027 Packages CRUD
router.get('/packages', adminController.packages.list);
router.post('/packages', adminController.packages.create);
router.put('/packages/:id', adminController.packages.update);
router.patch('/packages/:id', adminController.packages.update);
router.delete('/packages/:id', adminController.packages.remove);

// Package Menu Options CRUD
router.get('/package-menu-options', adminController.packageMenuOptions.list);
router.post('/package-menu-options', adminController.packageMenuOptions.create);
router.put('/package-menu-options/:id', adminController.packageMenuOptions.update);
router.patch('/package-menu-options/:id', adminController.packageMenuOptions.update);
router.delete('/package-menu-options/:id', adminController.packageMenuOptions.remove);

// Bundles CRUD
router.get('/bundles', adminController.bundles.list);
router.post('/bundles', adminController.bundles.create);
router.put('/bundles/:id', adminController.bundles.update);
router.patch('/bundles/:id', adminController.bundles.update);
router.delete('/bundles/:id', adminController.bundles.remove);

// Recommendation Rules CRUD
router.get('/recommendation-rules', adminController.rules.list);
router.post('/recommendation-rules', adminController.rules.create);
router.put('/recommendation-rules/:id', adminController.rules.update);
router.patch('/recommendation-rules/:id', adminController.rules.update);
router.delete('/recommendation-rules/:id', adminController.rules.remove);

// Users CRUD (DELETE = nonaktifkan / soft delete)
router.get('/users', adminController.users.list);
router.post('/users', validate(createAdminUserSchema), adminController.users.create);
router.put('/users/:id', validate(updateAdminUserSchema), adminController.users.update);
router.patch('/users/:id', validate(updateAdminUserSchema), adminController.users.update);
router.delete('/users/:id', adminController.users.remove);

// Payments management
router.get('/payments', adminController.listPayments);
router.patch(
  '/payments/:id/verify',
  validate(verifyPaymentSchema),
  adminController.verifyPayment
);

module.exports = router;
