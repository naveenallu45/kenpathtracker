const db = require('../config/db');
const {
  isValidSlot,
  slotLabel,
  isFutureDate,
} = require('../utils/slots');
const { invalidateUserReports } = require('../config/redis');

function parseValue(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { error: 'Please enter a glucose value.' };
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 40 || n > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }
  return { value: n };
}

function validateDate(date) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Please select a valid date.' };
  }
  if (isFutureDate(date)) {
    return { error: 'Date cannot be in the future.' };
  }
  return { date };
}

function validateSlot(slot) {
  if (!slot || !isValidSlot(slot)) {
    return { error: 'Please select a valid time slot.' };
  }
  return { slot };
}

async function countForDay(userId, date, excludeId = null) {
  const params = [userId, date];
  let sql = `SELECT COUNT(*)::int AS count FROM readings
             WHERE user_id = $1 AND reading_date = $2`;
  if (excludeId) {
    params.push(excludeId);
    sql += ` AND id <> $3`;
  }
  const result = await db.query(sql, params);
  return result.rows[0].count;
}

async function findDuplicate(userId, date, slot, excludeId = null) {
  const params = [userId, date, slot];
  let sql = `SELECT id FROM readings
             WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3`;
  if (excludeId) {
    params.push(excludeId);
    sql += ` AND id <> $4`;
  }
  const result = await db.query(sql, params);
  return result.rows[0] || null;
}

function asDateString(value) {
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function normalizeNote(note) {
  if (note === undefined || note === null || note === '') return null;
  const text = String(note).trim();
  if (!text) return null;
  return text.slice(0, 280);
}

function mapReading(row) {
  return {
    id: row.id,
    date: asDateString(row.reading_date),
    timeSlot: row.time_slot,
    timeSlotLabel: slotLabel(row.time_slot),
    value: row.value,
    note: row.note || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listReadings(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;

    const countResult = await db.query(
      'SELECT COUNT(*)::int AS total FROM readings WHERE user_id = $1',
      [req.user.id]
    );
    const total = countResult.rows[0].total;

    const result = await db.query(
      `SELECT * FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, time_slot ASC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    return res.json({
      readings: result.rows.map(mapReading),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReading(req, res, next) {
  try {
    const result = await db.query(
      'SELECT * FROM readings WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }
    return res.json({ reading: mapReading(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function createReading(req, res, next) {
  try {
    const dateCheck = validateDate(req.body.date);
    if (dateCheck.error) return res.status(400).json({ error: dateCheck.error });

    const slotCheck = validateSlot(req.body.timeSlot);
    if (slotCheck.error) return res.status(400).json({ error: slotCheck.error });

    const valueCheck = parseValue(req.body.value);
    if (valueCheck.error) return res.status(400).json({ error: valueCheck.error });

    const { date } = dateCheck;
    const { slot } = slotCheck;
    const { value } = valueCheck;
    const note = normalizeNote(req.body.note);

    const duplicate = await findDuplicate(req.user.id, date, slot);
    if (duplicate) {
      return res.status(409).json({
        error: `You already have an ${slotLabel(slot)} reading for this date.`,
      });
    }

    const count = await countForDay(req.user.id, date);
    if (count >= 4) {
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    const result = await db.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, date, slot, value, note]
    );

    await invalidateUserReports(req.user.id);
    return res.status(201).json({ reading: mapReading(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: `You already have an ${slotLabel(req.body.timeSlot)} reading for this date.`,
      });
    }
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const existing = await db.query(
      'SELECT * FROM readings WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const current = existing.rows[0];
    const date =
      req.body.date !== undefined ? req.body.date : asDateString(current.reading_date);
    const slot = req.body.timeSlot !== undefined ? req.body.timeSlot : current.time_slot;
    const rawValue = req.body.value !== undefined ? req.body.value : current.value;
    const note =
      req.body.note !== undefined ? normalizeNote(req.body.note) : current.note;

    const dateCheck = validateDate(date);
    if (dateCheck.error) return res.status(400).json({ error: dateCheck.error });

    const slotCheck = validateSlot(slot);
    if (slotCheck.error) return res.status(400).json({ error: slotCheck.error });

    const valueCheck = parseValue(rawValue);
    if (valueCheck.error) return res.status(400).json({ error: valueCheck.error });

    const duplicate = await findDuplicate(req.user.id, date, slot, current.id);
    if (duplicate) {
      return res.status(409).json({
        error: `You already have an ${slotLabel(slot)} reading for this date.`,
      });
    }

    // If moving to a different day, enforce max 4 on the target day
    const currentDate = asDateString(current.reading_date);
    if (date !== currentDate) {
      const count = await countForDay(req.user.id, date, current.id);
      if (count >= 4) {
        return res.status(409).json({ error: 'You can add only 4 readings per day.' });
      }
    }

    const result = await db.query(
      `UPDATE readings
       SET reading_date = $1, time_slot = $2, value = $3, note = $4, updated_at = NOW()
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [date, slot, valueCheck.value, note, current.id, req.user.id]
    );

    await invalidateUserReports(req.user.id);
    return res.json({ reading: mapReading(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: `You already have an ${slotLabel(req.body.timeSlot)} reading for this date.`,
      });
    }
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const result = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }
    await invalidateUserReports(req.user.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listReadings,
  getReading,
  createReading,
  updateReading,
  deleteReading,
};
