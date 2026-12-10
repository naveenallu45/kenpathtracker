const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('patient'), getDashboard);

module.exports = router;
