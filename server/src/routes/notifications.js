const express = require('express');
const { listNotifications, markRead } = require('../controllers/notificationsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', listNotifications);
router.post('/read-all', markRead);

module.exports = router;
