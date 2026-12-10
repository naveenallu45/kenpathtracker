import { jsPDF } from 'jspdf';

export function downloadVisitSummaryPdf(summary, patientName) {
  const doc = new jsPDF();
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Kenpath — Visit Summary', 20, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(90, 110, 102);
  doc.text(`${patientName || summary.patientName}`, 20, y);
  y += 6;
  doc.text(`Period: ${summary.periodLabel}`, 20, y);
  y += 6;
  doc.text(`Generated: ${new Date(summary.generatedAt).toLocaleString()}`, 20, y);
  y += 12;

  doc.setTextColor(18, 32, 27);
  doc.setFont('helvetica', 'bold');
  doc.text('Key numbers', 20, y);
  y += 8;
  doc.setFont('helvetica', 'normal');

  const rows = [
    ['Average glucose', summary.average != null ? `${summary.average} mg/dl` : '—'],
    ['Estimated HbA1c', summary.estimatedHba1c != null ? `${summary.estimatedHba1c}%` : '—'],
    ['Time in range', `${summary.inRangePercent}%`],
    ['Health score', `${summary.healthScore}/100`],
    ['Days logged', String(summary.daysLogged)],
    ['High readings', String(summary.highs)],
    ['Low readings', String(summary.lows)],
  ];

  for (const [label, value] of rows) {
    doc.setTextColor(90, 110, 102);
    doc.text(label, 20, y);
    doc.setTextColor(18, 32, 27);
    doc.setFont('helvetica', 'bold');
    doc.text(String(value), 90, y);
    doc.setFont('helvetica', 'normal');
    y += 7;
  }

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Talking points for the visit', 20, y);
  y += 8;
  doc.setFont('helvetica', 'normal');
  for (const point of summary.doctorTalkingPoints || []) {
    const lines = doc.splitTextToSize(`• ${point}`, 170);
    doc.text(lines, 20, y);
    y += lines.length * 6 + 2;
  }

  y += 8;
  doc.setFontSize(9);
  doc.setTextColor(120, 130, 125);
  doc.text('Not a lab report. Bring this together with your meter log and medicines list.', 20, y);

  doc.save(`kenpath-visit-summary.pdf`);
}
