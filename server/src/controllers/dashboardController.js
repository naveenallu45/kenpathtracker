const db = require('../config/db');
const { TIME_SLOTS, slotLabel, todayISO, roundOneDecimal } = require('../utils/slots');

function asDateString(value) {
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function daysAgoISO(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function getDashboard(req, res, next) {
  try {
    const today = todayISO();
    const weekStart = daysAgoISO(6);

    const [todayResult, weekResult, streakResult] = await Promise.all([
      db.query(
        `SELECT * FROM readings
         WHERE user_id = $1 AND reading_date = $2
         ORDER BY time_slot ASC`,
        [req.user.id, today]
      ),
      db.query(
        `SELECT reading_date, value FROM readings
         WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
         ORDER BY reading_date ASC`,
        [req.user.id, weekStart, today]
      ),
      db.query(
        `SELECT DISTINCT reading_date::text AS day
         FROM readings
         WHERE user_id = $1
         ORDER BY day DESC
         LIMIT 60`,
        [req.user.id]
      ),
    ]);

    const todayReadings = todayResult.rows.map((row) => ({
      id: row.id,
      date: asDateString(row.reading_date),
      timeSlot: row.time_slot,
      timeSlotLabel: slotLabel(row.time_slot),
      value: row.value,
    }));

    const loggedSlots = new Set(todayReadings.map((r) => r.timeSlot));
    const missingSlots = TIME_SLOTS.filter((s) => !loggedSlots.has(s)).map((s) => ({
      value: s,
      label: slotLabel(s),
    }));

    const weekValues = weekResult.rows.map((r) => r.value);
    const weekDays = new Set(weekResult.rows.map((r) => asDateString(r.reading_date)));

    const daySet = new Set(streakResult.rows.map((r) => r.day));
    let streak = 0;
    let offset = daySet.has(today) ? 0 : 1;
    for (let i = offset; i < 60; i += 1) {
      if (!daySet.has(daysAgoISO(i))) break;
      streak += 1;
    }

    return res.json({
      today,
      todayCount: todayReadings.length,
      todayTarget: 4,
      todayReadings,
      missingSlots,
      week: {
        start: weekStart,
        end: today,
        readingCount: weekValues.length,
        daysLogged: weekDays.size,
        average: weekValues.length
          ? roundOneDecimal(weekValues.reduce((a, b) => a + b, 0) / weekValues.length)
          : null,
        highest: weekValues.length ? Math.max(...weekValues) : null,
        lowest: weekValues.length ? Math.min(...weekValues) : null,
      },
      streakDays: streak,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
