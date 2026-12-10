import { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';
import { reportsApi } from '../api/client';
import { ReportsView } from '../components/ReportPanels';
import { PageFade } from '../components/Motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadReportsPdf } from '../utils/reportPdf';

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [date, setDate] = useState('2026-10-15');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await reportsApi.get(date);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <PageFade className="page">
      <div className="page-toolbar">
        <header className="page-header">
          <h1>Reports</h1>
          <p>Daily, month-to-date and previous-month summaries.</p>
        </header>

        <div className="report-controls toolbar-controls">
          <label>
            Selected date
            <input
              type="date"
              value={date}
              max={todayLocalISO()}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setDate('2026-10-15')}
          >
            15 Oct 2026
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            disabled={!data}
            onClick={() => {
              downloadReportsPdf(data, user?.name || 'Patient');
              push('PDF downloaded');
            }}
          >
            <FileDown size={15} />
            Download PDF
          </button>
        </div>
      </div>

      <ReportsView data={data} loading={loading} error={error} />
    </PageFade>
  );
}
