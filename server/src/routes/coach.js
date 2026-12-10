const express = require('express');
const { listMessages, ask, clear } = require('../controllers/coachController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('patient'));
router.get('/messages', listMessages);
router.post('/ask', ask);
router.delete('/messages', clear);

module.exports = router;
