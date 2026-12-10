const db = require('../config/db');
const {
  slotLabel,
  formatDisplayDate,
  firstOfMonth,
  previousMonthRange,
  roundOneDecimal,
  isFutureDate,
} = require('../utils/slots');
const { cacheGet, cacheSet, reportCacheKey } = require('../config/redis');

function summarize(rows) {
  if (rows.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  const values = rows.map((r) => r.value);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: roundOneDecimal(sum / values.length),
  };
}

function asDateString(value) {
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function mapReading(row) {
  return {
    id: row.id,
    date: asDateString(row.reading_date),
    timeSlot: row.time_slot,
    timeSlotLabel: slotLabel(row.time_slot),
    value: row.value,
  };
}

function buildChartPoints(rows) {
  const byDate = new Map();
  for (const row of rows) {
    const date = asDateString(row.reading_date);
    if (!byDate.has(date)) {
      byDate.set(date, {
        date,
        morning: null,
        after_breakfast: null,
        after_lunch: null,
        after_dinner: null,
      });
    }
    byDate.get(date)[row.time_slot] = row.value;
  }
  return Array.from(byDate.values());
}

async function fetchRange(userId, start, end) {
  const result = await db.query(
    `SELECT * FROM readings
     WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
     ORDER BY reading_date ASC, time_slot ASC`,
    [userId, start, end]
  );
  return result.rows;
}

function validateReportDate(date) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Please select a valid date.' };
  }
  if (isFutureDate(date)) {
    return { error: 'Date cannot be in the future.' };
  }
  return { date };
}

async function buildReports(userId, date) {
  const mtdStart = firstOfMonth(date);
  const { start: monthlyStart, end: monthlyEnd } = previousMonthRange(date);

  const [dailyRows, mtdRows, monthlyRows] = await Promise.all([
    fetchRange(userId, date, date),
    fetchRange(userId, mtdStart, date),
    fetchRange(userId, monthlyStart, monthlyEnd),
  ]);

  return {
    selectedDate: date,
    daily: {
      label: 'Daily',
      rangeLabel: formatDisplayDate(date),
      start: date,
      end: date,
      ...summarize(dailyRows),
      readings: dailyRows.map(mapReading),
    },
    monthToDate: {
      label: 'Month-to-date',
      rangeLabel: `${formatDisplayDate(mtdStart)} – ${formatDisplayDate(date)}`,
      start: mtdStart,
      end: date,
      ...summarize(mtdRows),
    },
    monthly: {
      label: 'Monthly (previous month)',
      rangeLabel: `${formatDisplayDate(monthlyStart)} – ${formatDisplayDate(monthlyEnd)}`,
      start: monthlyStart,
      end: monthlyEnd,
      ...summarize(monthlyRows),
    },
    chartPoints: buildChartPoints(mtdRows),
  };
}

async function getReportsForUser(userId, date, { useCache = true } = {}) {
  const key = reportCacheKey(userId, date);

  if (useCache) {
    const cached = await cacheGet(key);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  const reports = await buildReports(userId, date);
  await cacheSet(key, reports, 3600);
  return { ...reports, cached: false };
}

module.exports = {
  validateReportDate,
  getReportsForUser,
  buildReports,
};
