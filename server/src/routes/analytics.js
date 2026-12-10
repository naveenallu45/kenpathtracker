const express = require('express');
const { getAnalytics } = require('../controllers/analyticsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('patient'));
router.get('/', getAnalytics);

module.exports = router;
