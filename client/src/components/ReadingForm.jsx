import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TIME_SLOTS } from '../api/client';

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const emptyForm = {
  date: todayLocalISO(),
  timeSlot: 'morning',
  value: '',
  note: '',
};

export default function ReadingForm({
  initial = null,
  onSubmit,
  onCancel,
  submitLabel = 'Save reading',
}) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initial) {
      setForm({
        date: initial.date,
        timeSlot: initial.timeSlot,
        value: String(initial.value),
        note: initial.note || '',
      });
    } else {
      setForm({ ...emptyForm, date: todayLocalISO() });
    }
    setError('');
  }, [initial]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.value === '' || form.value === null || form.value === undefined) {
      setError('Please enter a glucose value.');
      return;
    }

    const n = Number(form.value);
    if (!Number.isInteger(n) || n < 40 || n > 600) {
      setError('Value must be between 40 and 600 mg/dl.');
      return;
    }

    if (form.date > todayLocalISO()) {
      setError('Date cannot be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        date: form.date,
        timeSlot: form.timeSlot,
        value: n,
        note: form.note.trim() || null,
      });
      if (!initial) {
        setForm({ ...emptyForm, date: todayLocalISO() });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="reading-form form" onSubmit={handleSubmit} noValidate>
      <h2>{initial ? 'Edit reading' : 'Add reading'}</h2>
      <AnimatePresence>
        {error && (
          <motion.div
            className="alert"
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="form-row">
        <label>
          Date
          <input
            type="date"
            value={form.date}
            max={todayLocalISO()}
            onChange={(e) => update('date', e.target.value)}
            required
          />
        </label>
        <label>
          Time slot
          <select
            value={form.timeSlot}
            onChange={(e) => update('timeSlot', e.target.value)}
            required
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Value (mg/dl)
          <input
            type="number"
            inputMode="numeric"
            min={40}
            max={600}
            step={1}
            value={form.value}
            onChange={(e) => update('value', e.target.value)}
            placeholder="e.g. 120"
            required
          />
        </label>
      </div>
      <label>
        Note (optional)
        <input
          type="text"
          maxLength={280}
          value={form.note}
          onChange={(e) => update('note', e.target.value)}
          placeholder="e.g. After a walk / felt tired"
        />
      </label>
      <div className="form-actions">
        <motion.button
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
          whileTap={{ scale: 0.98 }}
        >
          {submitting ? 'Saving…' : submitLabel}
        </motion.button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
