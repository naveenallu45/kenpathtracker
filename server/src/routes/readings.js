const express = require('express');
const {
  listReadings,
  getReading,
  createReading,
  updateReading,
  deleteReading,
} = require('../controllers/readingsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('patient'));

router.get('/', listReadings);
router.get('/:id', getReading);
router.post('/', createReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
