const express = require('express');
const {
  listPatients,
  assignPatient,
  getPatientReports,
  getPatientAnalytics,
} = require('../controllers/doctorController');
const {
  getDoctorCarePlan,
  upsertDoctorCarePlan,
} = require('../controllers/carePlanController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('doctor'));

router.get('/patients', listPatients);
router.post('/patients', assignPatient);
router.get('/patients/:patientId/reports', getPatientReports);
router.get('/patients/:patientId/analytics', getPatientAnalytics);
router.get('/patients/:patientId/care-plan', getDoctorCarePlan);
router.put('/patients/:patientId/care-plan', upsertDoctorCarePlan);

module.exports = router;
