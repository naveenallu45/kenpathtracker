const db = require('../config/db');
const { todayISO } = require('../utils/slots');

async function listMeds(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, taken_on, taken, note, created_at
       FROM medication_logs
       WHERE user_id = $1
       ORDER BY taken_on DESC
       LIMIT 28`,
      [req.user.id]
    );

    const today = todayISO();
    const todayRow = result.rows.find((r) => String(r.taken_on).slice(0, 10) === today);

    return res.json({
      today: todayRow
        ? {
            id: todayRow.id,
            date: String(todayRow.taken_on).slice(0, 10),
            taken: todayRow.taken,
            note: todayRow.note,
          }
        : { date: today, taken: null, note: null },
      logs: result.rows.map((r) => ({
        id: r.id,
        date: String(r.taken_on).slice(0, 10),
        taken: r.taken,
        note: r.note,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function checkIn(req, res, next) {
  try {
    const taken = Boolean(req.body.taken);
    const note = req.body.note ? String(req.body.note).trim().slice(0, 200) : null;
    const date = req.body.date || todayISO();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please use a valid date.' });
    }
    if (date > todayISO()) {
      return res.status(400).json({ error: 'Cannot log medicine for a future date.' });
    }

    const result = await db.query(
      `INSERT INTO medication_logs (user_id, taken_on, taken, note)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, taken_on) DO UPDATE
         SET taken = EXCLUDED.taken,
             note = EXCLUDED.note
       RETURNING id, taken_on, taken, note, created_at`,
      [req.user.id, date, taken, note]
    );

    const row = result.rows[0];
    return res.json({
      log: {
        id: row.id,
        date: String(row.taken_on).slice(0, 10),
        taken: row.taken,
        note: row.note,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMeds, checkIn };
