import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';
import ProfilePage from './pages/ProfilePage';
import AnalyticsPage from './pages/AnalyticsPage';
import CoachPage from './pages/CoachPage';
import DoctorPatientsPage from './pages/DoctorPatientsPage';

function homeFor(user) {
  return user?.role === 'doctor' ? '/patients' : '/dashboard';
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="page-center muted">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="page-center muted">Loading…</div>;
  }
  if (user) return <Navigate to={homeFor(user)} replace />;
  return children;
}

function PatientOnly({ children }) {
  const { user } = useAuth();
  if (user?.role === 'doctor') return <Navigate to="/patients" replace />;
  return children;
}

function DoctorOnly({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'doctor') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/signup"
        element={
          <GuestOnly>
            <SignupPage />
          </GuestOnly>
        }
      />
      <Route
        path="/"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Navigate to={homeFor(user)} replace />} />
        <Route
          path="dashboard"
          element={
            <PatientOnly>
              <DashboardPage />
            </PatientOnly>
          }
        />
        <Route
          path="readings"
          element={
            <PatientOnly>
              <ReadingsPage />
            </PatientOnly>
          }
        />
        <Route
          path="reports"
          element={
            <PatientOnly>
              <ReportsPage />
            </PatientOnly>
          }
        />
        <Route
          path="analytics"
          element={
            <PatientOnly>
              <AnalyticsPage />
            </PatientOnly>
          }
        />
        <Route
          path="coach"
          element={
            <PatientOnly>
              <CoachPage />
            </PatientOnly>
          }
        />
        <Route
          path="profile"
          element={
            <PatientOnly>
              <ProfilePage />
            </PatientOnly>
          }
        />
        <Route
          path="patients"
          element={
            <DoctorOnly>
              <DoctorPatientsPage />
            </DoctorOnly>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
