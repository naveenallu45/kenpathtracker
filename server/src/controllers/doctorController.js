const db = require('../config/db');
const {
  validateReportDate,
  getReportsForUser,
} = require('../services/reportsService');
const { buildAnalytics } = require('../services/analyticsService');

async function listPatients(req, res, next) {
  try {
    const result = await db.query(
      `SELECT u.id, u.name, u.email, dp.created_at AS assigned_at
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       WHERE dp.doctor_id = $1
       ORDER BY u.name ASC`,
      [req.user.id]
    );

    return res.json({
      patients: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        assignedAt: row.assigned_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function assignPatient(req, res, next) {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Please enter the patient email.' });
    }

    const patientResult = await db.query(
      `SELECT id, name, email, role FROM users WHERE email = $1`,
      [email]
    );
    if (patientResult.rows.length === 0) {
      return res.status(404).json({ error: 'No patient found with that email.' });
    }

    const patient = patientResult.rows[0];
    if (patient.role !== 'patient') {
      return res.status(400).json({ error: 'Only patient accounts can be assigned.' });
    }
    if (patient.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot assign yourself.' });
    }

    await db.query(
      `INSERT INTO doctor_patients (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
      [req.user.id, patient.id]
    );

    return res.status(201).json({
      patient: { id: patient.id, name: patient.name, email: patient.email },
    });
  } catch (err) {
    return next(err);
  }
}

async function ensureAssigned(doctorId, patientId) {
  const result = await db.query(
    `SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId]
  );
  return result.rows.length > 0;
}

async function getPatientReports(req, res, next) {
  try {
    const patientId = Number(req.params.patientId);
    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient id.' });
    }

    const assigned = await ensureAssigned(req.user.id, patientId);
    if (!assigned) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const patientResult = await db.query(
      `SELECT id, name, email FROM users WHERE id = $1 AND role = 'patient'`,
      [patientId]
    );
    if (patientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found.' });
    }

    const check = validateReportDate(req.query.date);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }

    const reports = await getReportsForUser(patientId, check.date);
    return res.json({
      patient: patientResult.rows[0],
      ...reports,
    });
  } catch (err) {
    return next(err);
  }
}

async function getPatientAnalytics(req, res, next) {
  try {
    const patientId = Number(req.params.patientId);
    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient id.' });
    }

    const assigned = await ensureAssigned(req.user.id, patientId);
    if (!assigned) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const analytics = await buildAnalytics(patientId);
    return res.json(analytics);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPatients,
  assignPatient,
  getPatientReports,
  getPatientAnalytics,
};
