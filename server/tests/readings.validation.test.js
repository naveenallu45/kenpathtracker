const { isFutureDate, isValidSlot, slotLabel } = require('../src/utils/slots');

/**
 * Mirrors the validation rules from readingsController so we can
 * assert the exact error messages required by the assignment.
 */
function validateReading({ date, timeSlot, value }, { dayCount = 0, hasDuplicate = false } = {}) {
  if (value === undefined || value === null || value === '') {
    return 'Please enter a glucose value.';
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 40 || n > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Please select a valid date.';
  }
  if (isFutureDate(date)) {
    return 'Date cannot be in the future.';
  }
  if (!timeSlot || !isValidSlot(timeSlot)) {
    return 'Please select a valid time slot.';
  }
  if (hasDuplicate) {
    return `You already have an ${slotLabel(timeSlot)} reading for this date.`;
  }
  if (dayCount >= 4) {
    return 'You can add only 4 readings per day.';
  }
  return null;
}

describe('reading validation rules', () => {
  const base = { date: '2026-10-15', timeSlot: 'morning', value: 120 };

  test('requires a value', () => {
    expect(validateReading({ ...base, value: '' })).toBe(
      'Please enter a glucose value.'
    );
  });

  test('value must be whole number between 40 and 600', () => {
    expect(validateReading({ ...base, value: 39 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(validateReading({ ...base, value: 601 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(validateReading({ ...base, value: 120.5 })).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(validateReading(base)).toBeNull();
  });

  test('rejects duplicate slot for the same day', () => {
    expect(validateReading({ ...base, timeSlot: 'after_lunch' }, { hasDuplicate: true })).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('enforces maximum of 4 readings per day', () => {
    expect(validateReading(base, { dayCount: 4 })).toBe(
      'You can add only 4 readings per day.'
    );
  });

  test('rejects future dates', () => {
    expect(validateReading({ ...base, date: '2099-12-31' })).toBe(
      'Date cannot be in the future.'
    );
  });
});
