const TIME_SLOTS = [
  'morning',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
];

const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

function isValidSlot(slot) {
  return TIME_SLOTS.includes(slot);
}

function slotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

/** Today's date as YYYY-MM-DD in local/server timezone (UTC for API consistency). */
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function isFutureDate(dateStr) {
  return dateStr > todayISO();
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatDisplayDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function firstOfMonth(dateStr) {
  return `${dateStr.slice(0, 7)}-01`;
}

function previousMonthRange(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevYear = m === 1 ? y - 1 : y;
  const start = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
  // Last day of previous month = day 0 of current month
  const lastDay = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  const end = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

function roundOneDecimal(n) {
  return Math.round(n * 10) / 10;
}

module.exports = {
  TIME_SLOTS,
  SLOT_LABELS,
  isValidSlot,
  slotLabel,
  todayISO,
  isFutureDate,
  formatDisplayDate,
  firstOfMonth,
  previousMonthRange,
  roundOneDecimal,
};
