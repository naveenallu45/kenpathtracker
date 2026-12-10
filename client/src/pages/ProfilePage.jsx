import { useEffect, useState } from 'react';
import { Flame, Mail, Shield, Target, UserRound } from 'lucide-react';
import { profileApi } from '../api/client';
import { PageFade } from '../components/Motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';
}

function formatMemberSince(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]} ${y}`;
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const { push } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'patient',
    memberSince: null,
    targetLow: 70,
    targetHigh: 140,
    currentPassword: '',
    newPassword: '',
  });
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await profileApi.get();
        if (cancelled) return;
        setForm((prev) => ({
          ...prev,
          name: data.profile.name,
          email: data.profile.email,
          role: data.profile.role,
          memberSince: data.profile.memberSince,
          targetLow: data.profile.targetLow,
          targetHigh: data.profile.targetHigh,
        }));
        setStats(data.stats);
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

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = {
        name: form.name,
        targetLow: Number(form.targetLow),
        targetHigh: Number(form.targetHigh),
      };
      if (form.newPassword) {
        body.currentPassword = form.currentPassword;
        body.newPassword = form.newPassword;
      }
      const data = await profileApi.update(body);
      setForm((prev) => ({
        ...prev,
        name: data.profile.name,
        role: data.profile.role,
        memberSince: data.profile.memberSince,
        targetLow: data.profile.targetLow,
        targetHigh: data.profile.targetHigh,
        currentPassword: '',
        newPassword: '',
      }));
      setStats(data.stats);
      updateUser({ name: data.profile.name });
      push('Profile saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageFade className="page profile-page">
      <header className="page-header">
        <h1>Your profile</h1>
        <p>Account details, glucose goals, security, and your tracking summary.</p>
      </header>

      {loading && <p className="muted">Loading profile…</p>}
      {error && !loading && <div className="alert">{error}</div>}

      {!loading && (
        <div className="profile-layout">
          <aside className="profile-hero report-panel">
            <div className="profile-avatar" aria-hidden="true">
              {initials(form.name)}
            </div>
            <div className="profile-hero-copy">
              <h2>{form.name || 'Patient'}</h2>
              <p className="profile-email">
                <Mail size={14} />
                {form.email}
              </p>
              <div className="profile-meta">
                <span className="profile-pill">{form.role === 'doctor' ? 'Doctor' : 'Patient'}</span>
                <span className="muted">Member since {formatMemberSince(form.memberSince)}</span>
              </div>
            </div>

            <dl className="profile-facts">
              <div>
                <dt>Account email</dt>
                <dd>{form.email}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{form.role === 'doctor' ? 'Doctor' : 'Patient'}</dd>
              </div>
              <div>
                <dt>Target range</dt>
                <dd>
                  {form.targetLow}–{form.targetHigh} mg/dl
                </dd>
              </div>
              <div>
                <dt>First reading</dt>
                <dd>{formatDate(stats?.firstReading)}</dd>
              </div>
              <div>
                <dt>Latest reading</dt>
                <dd>{formatDate(stats?.lastReading)}</dd>
              </div>
            </dl>
          </aside>

          <div className="profile-main">
            {stats && (
              <section className="profile-stats">
                <div className="profile-stat">
                  <span className="stat-label">Total readings</span>
                  <span className="stat-value">{stats.totalReadings}</span>
                </div>
                <div className="profile-stat">
                  <span className="stat-label">Days logged</span>
                  <span className="stat-value">{stats.daysLogged}</span>
                </div>
                <div className="profile-stat">
                  <span className="stat-label">
                    <Flame size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Streak
                  </span>
                  <span className="stat-value">
                    {stats.streakDays}
                    <small>days</small>
                  </span>
                </div>
                <div className="profile-stat">
                  <span className="stat-label">Overall average</span>
                  <span className="stat-value">
                    {stats.average ?? '—'}
                    {stats.average != null && <small>mg/dl</small>}
                  </span>
                </div>
                <div className="profile-stat">
                  <span className="stat-label">Highest</span>
                  <span className="stat-value">
                    {stats.highest ?? '—'}
                    {stats.highest != null && <small>mg/dl</small>}
                  </span>
                </div>
                <div className="profile-stat">
                  <span className="stat-label">Lowest</span>
                  <span className="stat-value">
                    {stats.lowest ?? '—'}
                    {stats.lowest != null && <small>mg/dl</small>}
                  </span>
                </div>
              </section>
            )}

            <form className="profile-panels" onSubmit={handleSubmit}>
              {error && <div className="alert">{error}</div>}

              <section className="report-panel form profile-section">
                <div className="profile-section-head">
                  <UserRound size={16} />
                  <div>
                    <h3>Account details</h3>
                    <p className="muted">Your name as shown across Kenpath. Email cannot be changed.</p>
                  </div>
                </div>
                <div className="form-row profile-two">
                  <label>
                    Full name
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => update('name', e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Email
                    <input type="email" value={form.email} disabled />
                  </label>
                </div>
              </section>

              <section className="report-panel form profile-section">
                <div className="profile-section-head">
                  <Target size={16} />
                  <div>
                    <h3>Glucose goals</h3>
                    <p className="muted">
                      Personal target used for status badges, insights, and diet tips.
                    </p>
                  </div>
                </div>
                <div className="form-row profile-two">
                  <label>
                    Target low (mg/dl)
                    <input
                      type="number"
                      min={40}
                      max={200}
                      value={form.targetLow}
                      onChange={(e) => update('targetLow', e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Target high (mg/dl)
                    <input
                      type="number"
                      min={80}
                      max={300}
                      value={form.targetHigh}
                      onChange={(e) => update('targetHigh', e.target.value)}
                      required
                    />
                  </label>
                </div>
                <div className="target-preview" aria-hidden="true">
                  <div className="target-preview-bar">
                    <span className="target-zone" />
                  </div>
                  <div className="target-preview-labels">
                    <span>Low &lt; {form.targetLow}</span>
                    <span>
                      In range {form.targetLow}–{form.targetHigh}
                    </span>
                    <span>High &gt; {form.targetHigh}</span>
                  </div>
                </div>
              </section>

              <section className="report-panel form profile-section">
                <div className="profile-section-head">
                  <Shield size={16} />
                  <div>
                    <h3>Security</h3>
                    <p className="muted">Leave blank to keep your current password.</p>
                  </div>
                </div>
                <div className="form-row profile-two">
                  <label>
                    Current password
                    <input
                      type="password"
                      value={form.currentPassword}
                      onChange={(e) => update('currentPassword', e.target.value)}
                      autoComplete="current-password"
                      placeholder="Required only when changing"
                    />
                  </label>
                  <label>
                    New password
                    <input
                      type="password"
                      value={form.newPassword}
                      onChange={(e) => update('newPassword', e.target.value)}
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
                      minLength={6}
                    />
                  </label>
                </div>
              </section>

              <div className="form-actions profile-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save all changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageFade>
  );
}
