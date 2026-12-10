const bcrypt = require('bcrypt');
const db = require('../config/db');
const { roundOneDecimal, todayISO } = require('../utils/slots');

function daysAgoISO(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function publicProfile(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    targetLow: row.target_low,
    targetHigh: row.target_high,
    memberSince: row.created_at,
  };
}

async function loadStats(userId) {
  const today = todayISO();
  const weekStart = daysAgoISO(6);

  const [totals, week, streakRows, firstLast] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS total,
              COALESCE(ROUND(AVG(value)::numeric, 1), 0)::float AS average,
              COALESCE(MAX(value), 0)::int AS highest,
              COALESCE(MIN(value), 0)::int AS lowest,
              COUNT(DISTINCT reading_date)::int AS days_logged
       FROM readings
       WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT COUNT(*)::int AS count,
              COALESCE(ROUND(AVG(value)::numeric, 1), 0)::float AS average
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3`,
      [userId, weekStart, today]
    ),
    db.query(
      `SELECT DISTINCT reading_date::text AS day
       FROM readings
       WHERE user_id = $1
       ORDER BY day DESC
       LIMIT 60`,
      [userId]
    ),
    db.query(
      `SELECT MIN(reading_date)::text AS first_reading,
              MAX(reading_date)::text AS last_reading
       FROM readings
       WHERE user_id = $1`,
      [userId]
    ),
  ]);

  const daySet = new Set(streakRows.rows.map((r) => r.day));
  let streak = 0;
  let cursor = new Date(`${today}T00:00:00Z`);
  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (!daySet.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const t = totals.rows[0];
  const w = week.rows[0];
  const fl = firstLast.rows[0];

  return {
    totalReadings: t.total,
    daysLogged: t.days_logged,
    average: t.total ? roundOneDecimal(Number(t.average)) : null,
    highest: t.total ? t.highest : null,
    lowest: t.total ? t.lowest : null,
    weekReadings: w.count,
    weekAverage: w.count ? roundOneDecimal(Number(w.average)) : null,
    streakDays: streak,
    firstReading: fl.first_reading || null,
    lastReading: fl.last_reading || null,
  };
}

async function getProfile(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, name, email, role, target_low, target_high, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const profile = publicProfile(result.rows[0]);
    const stats = await loadStats(req.user.id);

    return res.json({ profile, stats });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, targetLow, targetHigh, currentPassword, newPassword } = req.body;

    const existing = await db.query(
      `SELECT id, name, email, role, password_hash, target_low, target_high, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = existing.rows[0];
    let nextName = user.name;
    let nextLow = user.target_low;
    let nextHigh = user.target_high;
    let nextHash = user.password_hash;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: 'Please enter your name.' });
      }
      nextName = String(name).trim();
    }

    if (targetLow !== undefined || targetHigh !== undefined) {
      const low = targetLow !== undefined ? Number(targetLow) : nextLow;
      const high = targetHigh !== undefined ? Number(targetHigh) : nextHigh;
      if (!Number.isInteger(low) || !Number.isInteger(high) || low < 40 || high > 300 || low >= high) {
        return res.status(400).json({
          error: 'Target range must be whole numbers, and low must be less than high.',
        });
      }
      nextLow = low;
      nextHigh = high;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Enter your current password to set a new one.' });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      const match = await bcrypt.compare(currentPassword, user.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      nextHash = await bcrypt.hash(newPassword, 10);
    }

    const result = await db.query(
      `UPDATE users
       SET name = $1, target_low = $2, target_high = $3, password_hash = $4
       WHERE id = $5
       RETURNING id, name, email, role, target_low, target_high, created_at`,
      [nextName, nextLow, nextHigh, nextHash, req.user.id]
    );

    const stats = await loadStats(req.user.id);
    return res.json({ profile: publicProfile(result.rows[0]), stats });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProfile, updateProfile };
