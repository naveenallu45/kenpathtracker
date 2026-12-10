import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMOS = {
  patient: { email: 'demo@sweety.app', password: 'Demo1234' },
  doctor: { email: 'doctor@sweety.app', password: 'Demo1234' },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'doctor' ? '/patients' : '/readings');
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
          <h2>Glucose tracking with calm clarity.</h2>
          <p>Four readings a day. Reports that make sense. Built for everyday diabetes care.</p>
        </div>
      </aside>

      <div className="auth-panel-wrap">
        <div className="auth-panel">
          <p className="auth-tagline">Welcome back</p>
          <h1>Log in</h1>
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
                autoComplete="email"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <motion.button
              type="submit"
              className="btn btn-primary btn-icon"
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
            <span className="muted">Quick demo</span>
            <button type="button" className="btn btn-ghost" onClick={() => fillDemo('patient')}>
              Patient
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => fillDemo('doctor')}>
              Doctor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
