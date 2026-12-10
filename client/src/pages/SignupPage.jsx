import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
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
      await signup(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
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
          <h2>Start your daily rhythm.</h2>
          <p>Create an account, log up to four readings a day, and watch trends take shape.</p>
        </div>
      </aside>

      <div className="auth-panel-wrap">
        <div className="auth-panel">
          <p className="auth-tagline">Join Kenpath</p>
          <h1>Create account</h1>
          <form onSubmit={handleSubmit} className="form">
            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </label>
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
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  minLength={6}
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
              {submitting ? 'Creating…' : 'Sign up'}
              {!submitting && <ArrowRight size={16} />}
            </motion.button>
          </form>
          <p className="auth-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
