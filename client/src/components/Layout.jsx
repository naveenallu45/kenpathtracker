import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Bot,
  ChartColumn,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Layout() {
  const { user, logout } = useAuth();
  const isDoctor = user?.role === 'doctor';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" aria-label="Kenpath">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">Kenpath</span>
          </div>

          <nav className="nav">
            {isDoctor ? (
              <NavLink to="/patients">
                <Users size={15} strokeWidth={2.25} />
                Patients
              </NavLink>
            ) : (
              <>
                <NavLink to="/dashboard">
                  <LayoutDashboard size={15} strokeWidth={2.25} />
                  Home
                </NavLink>
                <NavLink to="/readings">
                  <Activity size={15} strokeWidth={2.25} />
                  Readings
                </NavLink>
                <NavLink to="/analytics">
                  <ChartColumn size={15} strokeWidth={2.25} />
                  Analytics
                </NavLink>
                <NavLink to="/coach">
                  <Bot size={15} strokeWidth={2.25} />
                  Coach
                </NavLink>
                <NavLink to="/reports">
                  <ClipboardList size={15} strokeWidth={2.25} />
                  Reports
                </NavLink>
                <NavLink to="/profile">
                  <UserRound size={15} strokeWidth={2.25} />
                  Profile
                </NavLink>
              </>
            )}
          </nav>

          <div className="user-chip">
            <NotificationBell />
            <span className="user-name">
              {user?.name}
              {isDoctor ? ' · Doctor' : ''}
            </span>
            <button type="button" className="btn btn-ghost btn-icon" onClick={logout}>
              <LogOut size={15} strokeWidth={2.25} />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
