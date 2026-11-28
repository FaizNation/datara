const express = require('express');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const bookingRoutes = require('./bookingRoutes');
const adminRoutes = require('./adminRoutes');
const pricingController = require('../controllers/pricingController');
const recommendationController = require('../controllers/recommendationController');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middlewares/auth');
const { requireApiKey } = require('../middlewares/apiKey');
const validate = require('../middlewares/validate');
const { pricingCalculateSchema, recommendationSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Reza Catering API is healthy', timestamp: new Date().toISOString() });
});

// Require valid x-api-key header for all business API routes
router.use(requireApiKey);

router.use('/auth', authRoutes);
router.use('/catalog', catalogRoutes);
router.post('/pricing/calculate', validate(pricingCalculateSchema), pricingController.calculate);
router.post('/recommendations', validate(recommendationSchema), recommendationController.recommend);
router.use('/bookings', bookingRoutes);
router.get('/my-bookings', authenticate, bookingController.getMyBookings);
router.use('/admin', adminRoutes);

module.exports = router;
