const express = require('express');
const { getPatientCarePlan } = require('../controllers/carePlanController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('patient'));
router.get('/', getPatientCarePlan);

module.exports = router;
