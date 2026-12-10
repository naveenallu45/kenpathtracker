const express = require('express');
const { getInsights } = require('../controllers/insightsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('patient'), getInsights);

module.exports = router;
