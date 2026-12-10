import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  ChartColumn,
  Flame,
  Plus,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { carePlanApi, dashboardApi, insightsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PageFade } from '../components/Motion';
import { glucoseStatus } from '../utils/glucose';

function AdviceBlock({ title, text }) {
  if (!text?.trim()) return null;
  return (
    <div className="advice-block">
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [insights, setInsights] = useState(null);
  const [carePlan, setCarePlan] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [dash, insightData, care] = await Promise.all([
          dashboardApi.get(),
          insightsApi.get(),
          carePlanApi.get(),
        ]);
        if (!cancelled) {
          setData(dash);
          setInsights(insightData);
          setCarePlan(care.carePlan);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const progress = data ? Math.round((data.todayCount / data.todayTarget) * 100) : 0;

  return (
    <PageFade className="page">
      <header className="page-header">
        <h1>Hi, {user?.name?.split(' ')[0] || 'there'}</h1>
        <p>Your sugar overview — explained in simple words, with food tips and doctor advice.</p>
        <div className="demo-actions" style={{ marginTop: '0.65rem' }}>
          <Link to="/analytics" className="btn btn-ghost btn-icon">
            <ChartColumn size={15} />
            Analytics
          </Link>
          <Link to="/coach" className="btn btn-ghost btn-icon">
            <Bot size={15} />
            Ask Coach
          </Link>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}
      {loading && <p className="muted">Loading dashboard…</p>}

      {data && !loading && (
        <>
          <section className="dash-hero">
            <div className="dash-progress">
              <div
                className="progress-ring"
                style={{ '--progress': `${progress}%` }}
                aria-label={`${data.todayCount} of ${data.todayTarget} readings today`}
              >
                <div className="progress-ring-inner">
                  <strong>
                    {data.todayCount}/{data.todayTarget}
                  </strong>
                  <span>today</span>
                </div>
              </div>
              <div className="dash-progress-copy">
                <h2>
                  {data.todayCount >= 4
                    ? 'Great work — all 4 readings logged'
                    : `${4 - data.todayCount} reading${4 - data.todayCount === 1 ? '' : 's'} left today`}
                </h2>
                <p className="muted">
                  {data.missingSlots.length > 0
                    ? `Still open: ${data.missingSlots.map((s) => s.label).join(', ')}`
                    : 'You’re all set for today.'}
                </p>
                <Link to="/readings" className="btn btn-primary btn-icon">
                  <Plus size={16} />
                  Add reading
                </Link>
              </div>
            </div>

            <div className="dash-stat-grid">
              <div className="dash-stat">
                <span className="stat-label">7-day average</span>
                <span className="stat-value">
                  {data.week.average ?? '—'}
                  {data.week.average != null && <small>mg/dl</small>}
                </span>
              </div>
              <div className="dash-stat">
                <span className="stat-label">Days logged</span>
                <span className="stat-value">
                  {data.week.daysLogged}
                  <small>/7</small>
                </span>
              </div>
              <div className="dash-stat">
                <span className="stat-label">
                  <Flame size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Streak
                </span>
                <span className="stat-value">
                  {data.streakDays}
                  <small>days</small>
                </span>
              </div>
              <div className="dash-stat">
                <span className="stat-label">Week high / low</span>
                <span className="stat-value compact">
                  {data.week.highest ?? '—'}
                  <small>/</small>
                  {data.week.lowest ?? '—'}
                </span>
              </div>
            </div>
          </section>

          {carePlan && (
            <section className="report-panel doctor-advice-panel">
              <div className="section-head">
                <h2>
                  <Stethoscope size={16} style={{ marginRight: 6, verticalAlign: -2 }} />
                  Advice from your doctor
                </h2>
              </div>
              <p className="muted diet-intro">
                From {carePlan.doctorName}
                {carePlan.updatedAt
                  ? ` · updated ${new Date(carePlan.updatedAt).toLocaleDateString()}`
                  : ''}
              </p>
              <div className="advice-grid">
                <AdviceBlock title="Medicines" text={carePlan.medicines} />
                <AdviceBlock title="Diet plan" text={carePlan.diet} />
                <AdviceBlock title="Daily habits" text={carePlan.lifestyle} />
                <AdviceBlock title="Doctor’s note" text={carePlan.notes} />
              </div>
            </section>
          )}

          {insights && (
            <section className="report-panel insights-panel">
              <div className="section-head">
                <h2>
                  <Sparkles size={16} style={{ marginRight: 6, verticalAlign: -2 }} />
                  Smart insights
                </h2>
              </div>
              <p className="insights-summary">{insights.headline || insights.plainSummary}</p>
              <p className="muted insights-sub">
                In simple words — based on your recent sugar readings.
              </p>
              <div className="insight-list">
                {insights.insights.map((item) => (
                  <article key={item.id} className={`insight-card insight-${item.level}`}>
                    <h3>{item.title}</h3>
                    {(item.simple || item.meaning) && (
                      <p className="insight-meaning">{item.simple || item.meaning}</p>
                    )}
                    <p>{item.detail}</p>
                    {item.tip && (
                      <p className="insight-tip">
                        <span>What you can do</span>
                        {item.tip}
                      </p>
                    )}
                  </article>
                ))}
              </div>

              {insights.dietTips?.length > 0 && (
                <div className="diet-block">
                  <h3 className="diet-heading">Diet tips for balance</h3>
                  <p className="muted diet-intro">
                    Easy food ideas from your readings. Your doctor’s plan above comes first if they
                    gave one.
                  </p>
                  <ul className="diet-list">
                    {insights.dietTips.map((tip) => (
                      <li key={tip.id}>
                        <strong>{tip.title}</strong>
                        <span>{tip.detail}</span>
                        {tip.example && <em className="diet-example">{tip.example}</em>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <section className="report-panel">
            <div className="section-head">
              <h2>
                <CalendarDays size={16} style={{ marginRight: 6, verticalAlign: -2 }} />
                Today’s readings
              </h2>
              <Link to="/reports" className="btn btn-ghost btn-icon">
                View reports
                <ArrowRight size={14} />
              </Link>
            </div>

            {data.todayReadings.length === 0 ? (
              <div className="empty compact">
                <p>No readings yet today.</p>
                <p className="muted">Add your first value to start the day.</p>
              </div>
            ) : (
              <ul className="today-list">
                {data.todayReadings.map((r) => {
                  const status = glucoseStatus(r.value);
                  return (
                    <li key={r.id}>
                      <div>
                        <strong>{r.timeSlotLabel}</strong>
                        <span className={`badge ${status.className}`}>{status.label}</span>
                      </div>
                      <span className="value-pill">
                        {r.value} <span className="unit">mg/dl</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </PageFade>
  );
}
