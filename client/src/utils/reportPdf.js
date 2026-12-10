import { jsPDF } from 'jspdf';

function line(doc, label, value, y) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(90, 110, 102);
  doc.text(label, 20, y);
  doc.setTextColor(18, 32, 27);
  doc.setFont('helvetica', 'bold');
  doc.text(String(value), 80, y);
}

export function downloadReportsPdf(data, patientName = 'Patient') {
  const doc = new jsPDF();
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Kenpath Blood Glucose Report', 20, y);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(90, 110, 102);
  doc.text(`${patientName}  ·  Selected date: ${data.selectedDate}`, 20, y);
  y += 14;

  const blocks = [
    ['Daily', data.daily],
    ['Month to date', data.monthToDate],
    ['Previous month', data.monthly],
  ];

  for (const [title, report] of blocks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(13, 107, 87);
    doc.text(title, 20, y);
    y += 7;
    doc.setTextColor(18, 32, 27);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(report.rangeLabel || '', 20, y);
    y += 8;

    if (!report.count) {
      doc.text('No readings in this period.', 20, y);
      y += 12;
      continue;
    }

    line(doc, 'Highest', `${report.highest} mg/dl`, y);
    y += 7;
    line(doc, 'Lowest', `${report.lowest} mg/dl`, y);
    y += 7;
    line(doc, 'Average', `${report.average} mg/dl`, y);
    y += 7;
    line(doc, 'Readings', report.count, y);
    y += 12;

    if (report.readings?.length) {
      doc.setFont('helvetica', 'bold');
      doc.text('Daily slots', 20, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      for (const r of report.readings) {
        doc.text(`${r.timeSlotLabel}: ${r.value} mg/dl`, 24, y);
        y += 6;
      }
      y += 6;
    }
  }

  doc.save(`kenpath-report-${data.selectedDate}.pdf`);
}
