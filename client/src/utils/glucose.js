/** Simplified display ranges for UI badges (mg/dl). */
export function glucoseStatus(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return { key: 'unknown', label: '—', className: 'bg-unknown' };
  }
  if (n < 70) return { key: 'low', label: 'Low', className: 'bg-low' };
  if (n <= 140) return { key: 'normal', label: 'In range', className: 'bg-normal' };
  if (n <= 180) return { key: 'elevated', label: 'Elevated', className: 'bg-elevated' };
  return { key: 'high', label: 'High', className: 'bg-high' };
}

export function exportReadingsCsv(readings) {
  const header = ['Date', 'Time slot', 'Value (mg/dl)', 'Status', 'Note'];
  const rows = readings.map((r) => {
    const status = glucoseStatus(r.value).label;
    return [r.date, r.timeSlotLabel, r.value, status, r.note || ''];
  });

  const csv = [header, ...rows]
    .map((cols) =>
      cols
        .map((cell) => {
          const text = String(cell ?? '');
          return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kenpath-readings-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
