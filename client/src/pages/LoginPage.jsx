import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, ClipboardList, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMOS = {
  patient: { email: 'priya.sharma@kenpath.app', password: 'Demo1234' },
  doctor: { email: 'ananya.reddy@kenpath.app', password: 'Demo1234' },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'doctor' ? '/patients' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(kind) {
    setEmail(DEMOS[kind].email);
    setPassword(DEMOS[kind].password);
    setError('');
  }

  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <div className="auth-visual-copy">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">Kenpath</span>
          </div>
          <p className="brand-product">Blood Glucose Tracker</p>
          <h2>Track glucose with clarity every day.</h2>
          <p>
            Log up to four readings, spot trends early, and keep your care routine simple.
          </p>

          <ul className="auth-features">
            <li>
              <Activity size={16} />
              Daily readings in four clear slots
            </li>
            <li>
              <ClipboardList size={16} />
              Daily, month-to-date and monthly reports
            </li>
            <li>
              <ShieldCheck size={16} />
              Private accounts for patients and doctors
            </li>
          </ul>
        </div>
      </aside>

      <div className="auth-panel-wrap">
        <motion.div
          className="auth-panel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-panel-head">
            <p className="auth-tagline">Welcome back</p>
            <h1>Log in to Kenpath</h1>
            <p className="auth-sub">Enter your email and password to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="form">
            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}

            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <motion.button
              type="submit"
              className="btn btn-primary btn-icon auth-submit"
              disabled={submitting}
              whileTap={{ scale: 0.98 }}
            >
              {submitting ? 'Signing in…' : 'Log in'}
              {!submitting && <ArrowRight size={16} />}
            </motion.button>
          </form>

          <p className="auth-footer">
            New here? <Link to="/signup">Create an account</Link>
          </p>

          <div className="demo-fill">
            <span className="muted">Try a demo account</span>
            <div className="demo-actions">
              <button type="button" className="btn btn-ghost" onClick={() => fillDemo('patient')}>
                Priya Sharma
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => fillDemo('doctor')}>
                Dr. Ananya Reddy
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
