const db = require('../config/db');
const { roundOneDecimal, todayISO } = require('../utils/slots');

function daysAgoISO(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function asDate(value) {
  return String(value).slice(0, 10);
}

/** Estimated HbA1c from average glucose (ADAG approximation). */
function estimateHba1c(avgMgDl) {
  if (avgMgDl == null) return null;
  const pct = (avgMgDl + 46.7) / 28.7;
  return roundOneDecimal(pct);
}

function healthScore({ inRangePct, loggingPct, medAdherencePct, lowCount, highCount }) {
  let score = 0;
  score += Math.round((inRangePct || 0) * 0.45);
  score += Math.round((loggingPct || 0) * 0.3);
  score += Math.round((medAdherencePct || 0) * 0.15);
  if (lowCount > 0) score -= Math.min(15, lowCount * 5);
  if (highCount >= 5) score -= 8;
  return Math.max(0, Math.min(100, score));
}

function scoreLabel(score) {
  if (score >= 80) return { label: 'Strong control', level: 'good' };
  if (score >= 60) return { label: 'Building balance', level: 'warn' };
  return { label: 'Needs attention', level: 'alert' };
}

async function buildAnalytics(userId) {
  const today = todayISO();
  const start28 = daysAgoISO(27);
  const start7 = daysAgoISO(6);
  const prev7Start = daysAgoISO(13);
  const prev7End = daysAgoISO(7);

  const [userRes, readingsRes, medsRes] = await Promise.all([
    db.query(`SELECT name, target_low, target_high FROM users WHERE id = $1`, [userId]),
    db.query(
      `SELECT reading_date, time_slot, value
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date ASC`,
      [userId, start28, today]
    ),
    db.query(
      `SELECT taken_on, taken
       FROM medication_logs
       WHERE user_id = $1 AND taken_on >= $2 AND taken_on <= $3`,
      [userId, start28, today]
    ),
  ]);

  const user = userRes.rows[0];
  const rows = readingsRes.rows;
  const targetLow = user.target_low;
  const targetHigh = user.target_high;

  const values = rows.map((r) => r.value);
  const avg = values.length ? roundOneDecimal(values.reduce((a, b) => a + b, 0) / values.length) : null;
  const inRange = values.filter((v) => v >= targetLow && v <= targetHigh).length;
  const inRangePct = values.length ? Math.round((inRange / values.length) * 100) : 0;
  const lowCount = values.filter((v) => v < targetLow).length;
  const highCount = values.filter((v) => v > targetHigh).length;
  const veryHigh = values.filter((v) => v > 180).length;

  const daysLogged = new Set(rows.map((r) => asDate(r.reading_date))).size;
  const loggingPct = Math.round((daysLogged / 28) * 100);

  const medTaken = medsRes.rows.filter((m) => m.taken).length;
  const medDays = medsRes.rows.length;
  const medAdherencePct = medDays ? Math.round((medTaken / Math.max(medDays, 1)) * 100) : 0;

  // Heatmap: last 28 days
  const byDay = {};
  for (const r of rows) {
    const day = asDate(r.reading_date);
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(r.value);
  }

  const heatmap = [];
  for (let i = 27; i >= 0; i -= 1) {
    const day = daysAgoISO(i);
    const dayValues = byDay[day] || [];
    const dayAvg = dayValues.length
      ? roundOneDecimal(dayValues.reduce((a, b) => a + b, 0) / dayValues.length)
      : null;
    let intensity = 0;
    if (dayValues.length === 0) intensity = 0;
    else if (dayValues.length >= 4) intensity = 4;
    else intensity = dayValues.length;
    heatmap.push({
      date: day,
      count: dayValues.length,
      average: dayAvg,
      intensity,
    });
  }

  function weekStats(from, to) {
    const subset = rows.filter((r) => {
      const d = asDate(r.reading_date);
      return d >= from && d <= to;
    });
    const vals = subset.map((r) => r.value);
    const ir = vals.filter((v) => v >= targetLow && v <= targetHigh).length;
    return {
      count: vals.length,
      average: vals.length ? roundOneDecimal(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
      inRangePercent: vals.length ? Math.round((ir / vals.length) * 100) : 0,
    };
  }

  const thisWeek = weekStats(start7, today);
  const lastWeek = weekStats(prev7Start, prev7End);

  const score = healthScore({
    inRangePct,
    loggingPct,
    medAdherencePct: medDays ? medAdherencePct : loggingPct,
    lowCount,
    highCount,
  });
  const grade = scoreLabel(score);
  const hba1c = estimateHba1c(avg);

  // Slot breakdown
  const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
  const slotStats = slots.map((slot) => {
    const vals = rows.filter((r) => r.time_slot === slot).map((r) => r.value);
    return {
      slot,
      label:
        slot === 'morning'
          ? 'Morning (fasting)'
          : slot === 'after_breakfast'
            ? 'After breakfast'
            : slot === 'after_lunch'
              ? 'After lunch'
              : 'After dinner',
      count: vals.length,
      average: vals.length ? roundOneDecimal(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
    };
  });

  return {
    period: { start: start28, end: today, days: 28 },
    targets: { low: targetLow, high: targetHigh },
    overview: {
      readingCount: values.length,
      daysLogged,
      average: avg,
      highest: values.length ? Math.max(...values) : null,
      lowest: values.length ? Math.min(...values) : null,
      inRangePercent: inRangePct,
      lowCount,
      highCount,
      veryHighCount: veryHigh,
      estimatedHba1c: hba1c,
      healthScore: score,
      healthLabel: grade.label,
      healthLevel: grade.level,
      loggingPercent: loggingPct,
      medicationAdherencePercent: medDays ? medAdherencePct : null,
    },
    comparison: {
      thisWeek,
      lastWeek,
      averageDelta:
        thisWeek.average != null && lastWeek.average != null
          ? roundOneDecimal(thisWeek.average - lastWeek.average)
          : null,
      inRangeDelta: thisWeek.inRangePercent - lastWeek.inRangePercent,
    },
    slotStats,
    heatmap,
    visitSummary: {
      patientName: user.name,
      generatedAt: new Date().toISOString(),
      periodLabel: `${start28} to ${today}`,
      average: avg,
      estimatedHba1c: hba1c,
      inRangePercent: inRangePct,
      healthScore: score,
      highs: highCount,
      lows: lowCount,
      daysLogged,
      doctorTalkingPoints: [
        inRangePct < 70
          ? `Time-in-range is ${inRangePct}% (goal often ≥70%).`
          : `Time-in-range looks solid at ${inRangePct}%.`,
        hba1c != null
          ? `Estimated HbA1c from recent averages is about ${hba1c}%.`
          : 'Not enough readings yet to estimate HbA1c.',
        thisWeek.average != null && lastWeek.average != null
          ? `Week average changed by ${roundOneDecimal(thisWeek.average - lastWeek.average)} mg/dl vs last week.`
          : 'Need two weeks of data for week-over-week comparison.',
        lowCount > 0
          ? `${lowCount} low reading(s) in the last 28 days — review hypo risk.`
          : 'No lows recorded in the last 28 days.',
      ],
    },
  };
}

module.exports = { buildAnalytics, estimateHba1c };
