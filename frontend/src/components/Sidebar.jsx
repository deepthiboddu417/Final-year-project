import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Sidebar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    api.logout();
    onLogout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  const isAuditorOrAdmin = user && (user.role === 'ROLE_AUDITOR' || user.role === 'ROLE_ADMIN');

  return (
    <aside className="sidebar">
      <div>
        <div className="logo-container">
          {/* Cyber Shield Icon with neon pulse */}
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px rgba(0, 240, 255, 0.45))' }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <polyline points="12 8 12 12 15 14" strokeWidth="2" stroke="var(--color-swarm)" />
          </svg>
          <div className="logo-text">SWARM<span>DEFECT</span></div>
        </div>

        <nav>
          <ul className="menu-list">
            <li className={`menu-item ${isActive('/')}`}>
              <Link to="/">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="9"/>
                  <rect x="14" y="3" width="7" height="5"/>
                  <rect x="14" y="12" width="7" height="9"/>
                  <rect x="3" y="16" width="7" height="5"/>
                </svg>
                Dashboard
              </Link>
            </li>
            <li className={`menu-item ${isActive('/projects')}`}>
              <Link to="/projects">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
                Projects
              </Link>
            </li>
            {isAuditorOrAdmin && (
              <li className={`menu-item ${isActive('/audit-logs')}`}>
                <Link to="/audit-logs">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10 9 9 9 8 9"/>
                  </svg>
                  Security Audit Logs
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>

      <div className="user-profile">
        <div className="user-info">
          <div className="user-avatar-placeholder">
            {user ? user.username.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="user-details">
            <div className="username-label">{user ? user.username : 'User'}</div>
            <div className="user-role-container">
              <span className="pulse-dot"></span>
              <span className={`role-badge ${user && user.role === 'ROLE_AUDITOR' ? 'auditor' : ''}`}>
                {user ? user.role.replace('ROLE_', '') : ''}
              </span>
            </div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', fontSize: '0.825rem', padding: '0.5rem' }}>
          Logout
        </button>
      </div>
    </aside>
  );
}
