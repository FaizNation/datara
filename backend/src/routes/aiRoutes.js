const express = require('express');
const aiController = require('../controllers/aiController');

const router = express.Router();

router.get('/health', aiController.getHealth);
router.get('/katalog', aiController.getKatalog);
router.get('/recommendations', aiController.recommendByQuery);
router.post('/recommendations', aiController.recommend);
router.post('/chat', aiController.chat);

module.exports = router;
