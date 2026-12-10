const express = require('express');
const { getReports } = require('../controllers/reportsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('patient'), getReports);

module.exports = router;
