import { useEffect, useState } from 'react';
import { FileDown, Pill } from 'lucide-react';
import { analyticsApi, medicationsApi } from '../api/client';
import { PageFade } from '../components/Motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadVisitSummaryPdf } from '../utils/visitSummaryPdf';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [data, setData] = useState(null);
  const [meds, setMeds] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingMed, setSavingMed] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [analytics, medication] = await Promise.all([
        analyticsApi.get(),
        medicationsApi.list(),
      ]);
      setData(analytics);
      setMeds(medication);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function checkIn(taken) {
    setSavingMed(true);
    try {
      await medicationsApi.checkIn({ taken });
      push(taken ? 'Medicine marked as taken' : 'Marked as missed');
      const medication = await medicationsApi.list();
      setMeds(medication);
      const analytics = await analyticsApi.get();
      setData(analytics);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMed(false);
    }
  }

  const o = data?.overview;

  return (
    <PageFade className="page">
      <header className="page-header">
        <h1>Clinical analytics</h1>
        <p>
          Time-in-range, estimated HbA1c, logging heatmap, medicine check-ins, and a visit-ready
          summary.
        </p>
      </header>

      {loading && <p className="muted">Loading analytics…</p>}
      {error && <div className="alert">{error}</div>}

      {data && !loading && (
        <>
          <section className="analytics-score report-panel">
            <div className="score-ring-wrap">
              <div
                className={`score-ring score-${o.healthLevel}`}
                style={{ '--score': `${o.healthScore}%` }}
              >
                <div className="score-ring-inner">
                  <strong>{o.healthScore}</strong>
                  <span>/100</span>
                </div>
              </div>
              <div>
                <h2>{o.healthLabel}</h2>
                <p className="muted">
                  Blends time-in-range, logging consistency, and medicine check-ins over the last 28
                  days.
                </p>
              </div>
            </div>
            <div className="analytics-kpi">
              <div>
                <span className="stat-label">Time in range</span>
                <span className="stat-value">
                  {o.inRangePercent}
                  <small>%</small>
                </span>
              </div>
              <div>
                <span className="stat-label">Est. HbA1c</span>
                <span className="stat-value">
                  {o.estimatedHba1c ?? '—'}
                  {o.estimatedHba1c != null && <small>%</small>}
                </span>
              </div>
              <div>
                <span className="stat-label">Average</span>
                <span className="stat-value">
                  {o.average ?? '—'}
                  {o.average != null && <small>mg/dl</small>}
                </span>
              </div>
              <div>
                <span className="stat-label">Days logged</span>
                <span className="stat-value">
                  {o.daysLogged}
                  <small>/28</small>
                </span>
              </div>
            </div>
          </section>

          <section className="report-panel med-checkin">
            <div className="section-head">
              <h2>
                <Pill size={16} style={{ marginRight: 6, verticalAlign: -2 }} />
                Today’s medicine
              </h2>
            </div>
            <p className="muted" style={{ marginBottom: '0.85rem' }}>
              Quick check-in based on your doctor’s medicine plan. Adherence:{' '}
              {o.medicationAdherencePercent != null ? `${o.medicationAdherencePercent}%` : '—'}.
            </p>
            <div className="med-actions">
              <button
                type="button"
                className={`btn ${meds?.today?.taken === true ? 'btn-primary' : 'btn-ghost'}`}
                disabled={savingMed}
                onClick={() => checkIn(true)}
              >
                Taken today
              </button>
              <button
                type="button"
                className={`btn ${meds?.today?.taken === false ? 'btn-primary' : 'btn-ghost'}`}
                disabled={savingMed}
                onClick={() => checkIn(false)}
              >
                Missed
              </button>
            </div>
          </section>

          <section className="report-panel">
            <div className="section-head">
              <h2>28-day logging heatmap</h2>
              <span className="muted">Darker = more readings that day</span>
            </div>
            <div className="heatmap" aria-label="Logging heatmap">
              {data.heatmap.map((day) => (
                <div
                  key={day.date}
                  className={`heat-cell heat-${day.intensity}`}
                  title={`${day.date}: ${day.count} reading(s)${day.average != null ? ` · avg ${day.average}` : ''}`}
                />
              ))}
            </div>
          </section>

          <section className="analytics-compare">
            <article className="report-panel">
              <h2>This week</h2>
              <p className="stat-value">
                {data.comparison.thisWeek.average ?? '—'}
                {data.comparison.thisWeek.average != null && <small> mg/dl avg</small>}
              </p>
              <p className="muted">{data.comparison.thisWeek.inRangePercent}% in range</p>
            </article>
            <article className="report-panel">
              <h2>Last week</h2>
              <p className="stat-value">
                {data.comparison.lastWeek.average ?? '—'}
                {data.comparison.lastWeek.average != null && <small> mg/dl avg</small>}
              </p>
              <p className="muted">{data.comparison.lastWeek.inRangePercent}% in range</p>
            </article>
            <article className="report-panel">
              <h2>Change</h2>
              <p className="stat-value">
                {data.comparison.averageDelta == null
                  ? '—'
                  : `${data.comparison.averageDelta > 0 ? '+' : ''}${data.comparison.averageDelta}`}
                {data.comparison.averageDelta != null && <small> mg/dl</small>}
              </p>
              <p className="muted">
                In-range{' '}
                {data.comparison.inRangeDelta > 0 ? '+' : ''}
                {data.comparison.inRangeDelta} pts
              </p>
            </article>
          </section>

          <section className="report-panel">
            <h2 style={{ marginBottom: '0.85rem' }}>By time of day</h2>
            <div className="slot-bars">
              {data.slotStats.map((s) => (
                <div key={s.slot} className="slot-bar-row">
                  <span>{s.label}</span>
                  <div className="slot-bar-track">
                    <div
                      className="slot-bar-fill"
                      style={{
                        width: s.average ? `${Math.min(100, (s.average / 220) * 100)}%` : '0%',
                      }}
                    />
                  </div>
                  <strong>{s.average ?? '—'}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="report-panel visit-summary">
            <div className="section-head">
              <h2>Visit-ready summary</h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => {
                  downloadVisitSummaryPdf(data.visitSummary, user?.name);
                  push('Visit summary downloaded');
                }}
              >
                <FileDown size={15} />
                Download PDF
              </button>
            </div>
            <ul className="visit-points">
              {data.visitSummary.doctorTalkingPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        </>
      )}
    </PageFade>
  );
}
