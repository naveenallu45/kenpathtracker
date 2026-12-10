const {
  isValidSlot,
  slotLabel,
  isFutureDate,
  firstOfMonth,
  previousMonthRange,
  roundOneDecimal,
  formatDisplayDate,
} = require('../src/utils/slots');

describe('slots utils', () => {
  test('validates known time slots', () => {
    expect(isValidSlot('morning')).toBe(true);
    expect(isValidSlot('after_lunch')).toBe(true);
    expect(isValidSlot('midnight')).toBe(false);
  });

  test('returns friendly slot labels', () => {
    expect(slotLabel('after_breakfast')).toBe('After breakfast');
    expect(slotLabel('morning')).toBe('Morning (fasting)');
  });

  test('detects future dates against today ISO', () => {
    expect(isFutureDate('2099-01-01')).toBe(true);
    expect(isFutureDate('2020-01-01')).toBe(false);
  });

  test('computes first of month and previous month range', () => {
    expect(firstOfMonth('2026-10-15')).toBe('2026-10-01');
    expect(previousMonthRange('2026-10-15')).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
    });
    expect(previousMonthRange('2026-03-01')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
  });

  test('rounds averages to one decimal', () => {
    expect(roundOneDecimal(130.04)).toBe(130);
    expect(roundOneDecimal(130.05)).toBe(130.1);
    expect(roundOneDecimal(142.26)).toBe(142.3);
  });

  test('formats display dates like assignment examples', () => {
    expect(formatDisplayDate('2026-10-15')).toBe('15 Oct 2026');
  });
});
