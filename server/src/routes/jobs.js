const express = require('express');
const { runReminder } = require('../controllers/jobsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Manual trigger for demos / testing (doctor or any authenticated user for assignment simplicity)
router.post('/reminders/run', authenticate, requireRole('doctor'), runReminder);

module.exports = router;
