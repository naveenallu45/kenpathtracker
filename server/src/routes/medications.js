const express = require('express');
const { listMeds, checkIn } = require('../controllers/medicationsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('patient'));
router.get('/', listMeds);
router.post('/check-in', checkIn);

module.exports = router;
