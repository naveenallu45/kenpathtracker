import { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { doctorApi, jobsApi } from '../api/client';
import { ReportsView } from '../components/ReportPanels';
import { PageFade } from '../components/Motion';

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [email, setEmail] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [date, setDate] = useState('2026-10-15');
  const [reports, setReports] = useState(null);
  const [listError, setListError] = useState('');
  const [assignError, setAssignError] = useState('');
  const [reportError, setReportError] = useState('');
  const [jobMessage, setJobMessage] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);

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
      setJobMessage(
        `Queued job #${data.jobId} for ${data.date} — ${data.patientsNeedingReminder} patient(s) need a reminder. Check server logs.`
      );
    } catch (err) {
      setJobMessage(err.message);
    }
  }

  const selected = patients.find((p) => p.id === selectedId);

  return (
    <PageFade className="page">
      <header className="page-header">
        <h1>Patients</h1>
        <p>View reports for patients assigned to you.</p>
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
            Run reminder job
          </button>
        </div>
        {jobMessage && <p className="hint" style={{ marginBottom: '0.75rem' }}>{jobMessage}</p>}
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
            <h2>Reports for {selected.name}</h2>
            <p className="muted">{selected.email}</p>
          </header>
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
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setDate('2026-10-15')}
            >
              Use demo date (15 Oct 2026)
            </button>
          </div>
          <ReportsView data={reports} loading={loadingReports} error={reportError} />
        </section>
      )}
    </PageFade>
  );
}
