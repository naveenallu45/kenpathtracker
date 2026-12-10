const express = require('express');
const {
  listPatients,
  assignPatient,
  getPatientReports,
} = require('../controllers/doctorController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('doctor'));

router.get('/patients', listPatients);
router.post('/patients', assignPatient);
router.get('/patients/:patientId/reports', getPatientReports);

module.exports = router;
