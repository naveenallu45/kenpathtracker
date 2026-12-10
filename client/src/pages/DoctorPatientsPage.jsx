import { useCallback, useEffect, useState } from 'react';
import { Bell, ClipboardPlus, FileDown } from 'lucide-react';
import { doctorApi, jobsApi } from '../api/client';
import { ReportsView } from '../components/ReportPanels';
import { PageFade } from '../components/Motion';
import { useToast } from '../context/ToastContext';
import { downloadVisitSummaryPdf } from '../utils/visitSummaryPdf';

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const emptyPlan = {
  medicines: '',
  diet: '',
  lifestyle: '',
  notes: '',
};

export default function DoctorPatientsPage() {
  const { push } = useToast();
  const [patients, setPatients] = useState([]);
  const [email, setEmail] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [date, setDate] = useState('2026-10-15');
  const [reports, setReports] = useState(null);
  const [careForm, setCareForm] = useState(emptyPlan);
  const [analytics, setAnalytics] = useState(null);
  const [listError, setListError] = useState('');
  const [assignError, setAssignError] = useState('');
  const [reportError, setReportError] = useState('');
  const [careError, setCareError] = useState('');
  const [jobMessage, setJobMessage] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [savingCare, setSavingCare] = useState(false);

  const loadPatients = useCallback(async () => {
    setListError('');
    setLoadingList(true);
    try {
      const data = await doctorApi.listPatients();
      setPatients(data.patients);
      setSelectedId((current) => current ?? data.patients[0]?.id ?? null);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!selectedId) {
      setReports(null);
      setCareForm(emptyPlan);
      return undefined;
    }

    let cancelled = false;
    async function loadReports() {
      setLoadingReports(true);
      setReportError('');
      try {
        const data = await doctorApi.patientReports(selectedId, date);
        if (!cancelled) setReports(data);
      } catch (err) {
        if (!cancelled) {
          setReports(null);
          setReportError(err.message);
        }
      } finally {
        if (!cancelled) setLoadingReports(false);
      }
    }
    loadReports();
    return () => {
      cancelled = true;
    };
  }, [selectedId, date]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let cancelled = false;
    async function loadCare() {
      setCareError('');
      try {
        const [careData, analyticsData] = await Promise.all([
          doctorApi.getCarePlan(selectedId),
          doctorApi.patientAnalytics(selectedId),
        ]);
        if (cancelled) return;
        if (careData.carePlan) {
          setCareForm({
            medicines: careData.carePlan.medicines || '',
            diet: careData.carePlan.diet || '',
            lifestyle: careData.carePlan.lifestyle || '',
            notes: careData.carePlan.notes || '',
          });
        } else {
          setCareForm(emptyPlan);
        }
        setAnalytics(analyticsData);
      } catch (err) {
        if (!cancelled) setCareError(err.message);
      }
    }
    loadCare();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  async function handleAssign(e) {
    e.preventDefault();
    setAssignError('');
    try {
      const data = await doctorApi.assignPatient(email);
      setEmail('');
      await loadPatients();
      setSelectedId(data.patient.id);
    } catch (err) {
      setAssignError(err.message);
    }
  }

  async function runReminder() {
    setJobMessage('');
    try {
      const data = await jobsApi.runReminder(date);
      const count = data.patientsNeedingReminder;
      if (count === 0) {
        setJobMessage('Everyone is up to date — no reminders needed for this date.');
      } else if (count === 1) {
        setJobMessage('Reminder sent for 1 patient with fewer than 4 readings.');
      } else {
        setJobMessage(`Reminders sent for ${count} patients with fewer than 4 readings.`);
      }
    } catch {
      setJobMessage('Could not send reminders. Please try again.');
    }
  }

  async function saveCarePlan(e) {
    e.preventDefault();
    if (!selectedId) return;
    setCareError('');
    setSavingCare(true);
    try {
      await doctorApi.saveCarePlan(selectedId, careForm);
      push('Care plan sent to patient');
    } catch (err) {
      setCareError(err.message);
    } finally {
      setSavingCare(false);
    }
  }

  const selected = patients.find((p) => p.id === selectedId);

  return (
    <PageFade className="page">
      <header className="page-header">
        <h1>Patients</h1>
        <p>Review readings, then send medicines, diet, and daily advice the patient can follow.</p>
      </header>

      <section className="reading-form">
        <h2>Assign patient</h2>
        <form className="form form-row-inline" onSubmit={handleAssign} style={{ marginTop: '0.85rem' }}>
          {assignError && <div className="alert">{assignError}</div>}
          <label>
            Patient email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@example.com"
              required
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Assign
          </button>
        </form>
      </section>

      <section className="list-section">
        <div className="section-head">
          <h2>Assigned patients</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={runReminder}>
            <Bell size={15} />
            Send reminders
          </button>
        </div>
        {jobMessage && (
          <p className="hint" style={{ marginBottom: '0.75rem' }}>
            {jobMessage}
          </p>
        )}
        {listError && <div className="alert">{listError}</div>}
        {loadingList && <p className="muted">Loading patients…</p>}
        {!loadingList && patients.length === 0 && (
          <div className="empty">
            <p>No patients assigned yet.</p>
            <p className="muted">Assign a patient by email above.</p>
          </div>
        )}
        {!loadingList && patients.length > 0 && (
          <div className="patient-list">
            {patients.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`patient-chip ${selectedId === p.id ? 'active' : ''}`}
                onClick={() => setSelectedId(p.id)}
              >
                <strong>{p.name}</strong>
                <span className="muted">{p.email}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section className="stack-gap">
          <header className="page-header">
            <h2>Care for {selected.name}</h2>
            <p className="muted">{selected.email}</p>
          </header>

          {analytics && (
            <section className="report-panel">
              <div className="section-head">
                <h2>28-day clinical snapshot</h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    downloadVisitSummaryPdf(analytics.visitSummary, selected.name);
                    push('Visit summary downloaded');
                  }}
                >
                  <FileDown size={15} />
                  Visit PDF
                </button>
              </div>
              <div className="analytics-kpi doctor-kpi">
                <div>
                  <span className="stat-label">Health score</span>
                  <span className="stat-value">{analytics.overview.healthScore}</span>
                </div>
                <div>
                  <span className="stat-label">Time in range</span>
                  <span className="stat-value">
                    {analytics.overview.inRangePercent}
                    <small>%</small>
                  </span>
                </div>
                <div>
                  <span className="stat-label">Est. HbA1c</span>
                  <span className="stat-value">
                    {analytics.overview.estimatedHba1c ?? '—'}
                    {analytics.overview.estimatedHba1c != null && <small>%</small>}
                  </span>
                </div>
                <div>
                  <span className="stat-label">Avg glucose</span>
                  <span className="stat-value">
                    {analytics.overview.average ?? '—'}
                    {analytics.overview.average != null && <small>mg/dl</small>}
                  </span>
                </div>
              </div>
              <ul className="visit-points" style={{ marginTop: '0.85rem' }}>
                {analytics.visitSummary.doctorTalkingPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          )}

          <form className="report-panel form care-plan-form" onSubmit={saveCarePlan}>
            <div className="profile-section-head">
              <ClipboardPlus size={16} />
              <div>
                <h3>Medicines, diet & advice</h3>
                <p className="muted">
                  Based on their readings below — write clear steps the patient can follow at home.
                </p>
              </div>
            </div>
            {careError && <div className="alert">{careError}</div>}
            <div className="form-row profile-two">
              <label>
                Medicines
                <textarea
                  rows={5}
                  value={careForm.medicines}
                  onChange={(e) => setCareForm((f) => ({ ...f, medicines: e.target.value }))}
                  placeholder="Tablets, timing, what to do if sugar goes low…"
                />
              </label>
              <label>
                Diet plan
                <textarea
                  rows={5}
                  value={careForm.diet}
                  onChange={(e) => setCareForm((f) => ({ ...f, diet: e.target.value }))}
                  placeholder="What to eat / avoid, meal ideas, portion tips…"
                />
              </label>
            </div>
            <div className="form-row profile-two">
              <label>
                Daily habits
                <textarea
                  rows={4}
                  value={careForm.lifestyle}
                  onChange={(e) => setCareForm((f) => ({ ...f, lifestyle: e.target.value }))}
                  placeholder="Walking, sleep, water, meal timing…"
                />
              </label>
              <label>
                Note for patient
                <textarea
                  rows={4}
                  value={careForm.notes}
                  onChange={(e) => setCareForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Short personal message based on their pattern…"
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={savingCare}>
                {savingCare ? 'Sending…' : 'Save & send to patient'}
              </button>
            </div>
          </form>

          <div className="report-controls">
            <label>
              Selected date
              <input
                type="date"
                value={date}
                max={todayLocalISO()}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <button type="button" className="btn btn-ghost" onClick={() => setDate('2026-10-15')}>
              Use demo date (15 Oct 2026)
            </button>
          </div>
          <ReportsView data={reports} loading={loadingReports} error={reportError} />
        </section>
      )}
    </PageFade>
  );
}
