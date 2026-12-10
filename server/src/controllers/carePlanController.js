const db = require('../config/db');

function mapPlan(row) {
  return {
    id: row.id,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name,
    patientId: row.patient_id,
    medicines: row.medicines || '',
    diet: row.diet || '',
    lifestyle: row.lifestyle || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function ensureAssigned(doctorId, patientId) {
  const result = await db.query(
    `SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId]
  );
  return result.rows.length > 0;
}

async function getLatestForPatient(patientId) {
  const result = await db.query(
    `SELECT cp.*, d.name AS doctor_name
     FROM care_plans cp
     JOIN users d ON d.id = cp.doctor_id
     WHERE cp.patient_id = $1
     ORDER BY cp.updated_at DESC
     LIMIT 1`,
    [patientId]
  );
  return result.rows[0] ? mapPlan(result.rows[0]) : null;
}

async function getPatientCarePlan(req, res, next) {
  try {
    const plan = await getLatestForPatient(req.user.id);
    return res.json({ carePlan: plan });
  } catch (err) {
    return next(err);
  }
}

async function getDoctorCarePlan(req, res, next) {
  try {
    const patientId = Number(req.params.patientId);
    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient id.' });
    }

    const assigned = await ensureAssigned(req.user.id, patientId);
    if (!assigned) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const plan = await getLatestForPatient(patientId);
    return res.json({ carePlan: plan });
  } catch (err) {
    return next(err);
  }
}

async function upsertDoctorCarePlan(req, res, next) {
  try {
    const patientId = Number(req.params.patientId);
    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient id.' });
    }

    const assigned = await ensureAssigned(req.user.id, patientId);
    if (!assigned) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const medicines = String(req.body.medicines || '').trim();
    const diet = String(req.body.diet || '').trim();
    const lifestyle = String(req.body.lifestyle || '').trim();
    const notes = String(req.body.notes || '').trim();

    if (!medicines && !diet && !lifestyle && !notes) {
      return res.status(400).json({
        error: 'Please add at least one of: medicines, diet, lifestyle, or notes.',
      });
    }

    // Update latest plan from this doctor, or insert a new one
    const existing = await db.query(
      `SELECT id FROM care_plans
       WHERE doctor_id = $1 AND patient_id = $2
       ORDER BY updated_at DESC
       LIMIT 1`,
      [req.user.id, patientId]
    );

    let result;
    if (existing.rows.length > 0) {
      result = await db.query(
        `UPDATE care_plans
         SET medicines = $1, diet = $2, lifestyle = $3, notes = $4, updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [medicines, diet, lifestyle, notes, existing.rows[0].id]
      );
    } else {
      result = await db.query(
        `INSERT INTO care_plans (doctor_id, patient_id, medicines, diet, lifestyle, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [req.user.id, patientId, medicines, diet, lifestyle, notes]
      );
    }

    const doctor = await db.query(`SELECT name FROM users WHERE id = $1`, [req.user.id]);
    const row = { ...result.rows[0], doctor_name: doctor.rows[0]?.name };

    await db.query(
      `INSERT INTO notifications (user_id, title, body, type)
       VALUES ($1, $2, $3, 'care_plan')`,
      [
        patientId,
        'New advice from your doctor',
        `${doctor.rows[0]?.name || 'Your doctor'} shared medicines / diet guidance for you. Check Home.`,
      ]
    );

    return res.json({ carePlan: mapPlan(row) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPatientCarePlan,
  getDoctorCarePlan,
  upsertDoctorCarePlan,
};
