import React, { useState } from 'react';
import { api } from '../services/api';

export default function Login({ onLoginSuccess }) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('DEVELOPER'); // default role
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (isLoginMode) {
        const data = await api.login(username, password);
        onLoginSuccess(data);
      } else {
        const msg = await api.register(username, email, password, role);
        setMessage(msg + '. Please login now.');
        setIsLoginMode(true);
      }
    } catch (err) {
      setError(err.message || 'Action failed. Please try again.');
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100vw',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Floating background glowing spheres */}
      <div className="aurora-left"></div>
      <div style={{
        position: 'absolute',
        top: '20%',
        right: '15%',
        width: '350px',
        height: '350px',
        background: 'radial-gradient(circle, rgba(191, 70, 255, 0.05) 0%, transparent 70%)',
        filter: 'blur(80px)',
        zIndex: -1,
        pointerEvents: 'none'
      }}></div>

      <div className="card" style={{
        width: '450px',
        padding: '3rem',
        borderTop: '4px solid var(--color-accent)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(0, 240, 255, 0.05)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px rgba(0, 240, 255, 0.5))' }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <polyline points="12 8 12 12 15 14" strokeWidth="2" stroke="var(--color-swarm)" />
            </svg>
            <h2 style={{ margin: 0, fontSize: '1.9rem', fontWeight: 800, letterSpacing: '0.05em' }}>
              SWARM<span style={{ color: 'var(--color-accent)' }}>DEFECT</span>
            </h2>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {isLoginMode ? 'AI-Powered Security Code Auditing & Defect Predictor' : 'Deploy a new inspector terminal account'}
          </p>
        </div>

        {error && (
          <div className="badge badge-high" style={{ width: '100%', marginBottom: '1.5rem', padding: '0.85rem', borderRadius: '8px', display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="badge badge-low" style={{ width: '100%', marginBottom: '1.5rem', padding: '0.85rem', borderRadius: '8px', display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ flexShrink: 0 }}>
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              required
              className="form-control"
              placeholder="e.g. sec_auditor_01"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          {!isLoginMode && (
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="developer@swarmdefect.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          <div className="form-group" style={{ marginBottom: isLoginMode ? '2rem' : '1.5rem' }}>
            <label className="form-label">Password</label>
            <input
              type="password"
              required
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isLoginMode && (
            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label className="form-label">Security Clearance / Role</label>
              <div style={{ position: 'relative' }}>
                <select
                  className="form-control"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    width: '100%',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    paddingRight: '2rem',
                    background: 'var(--bg-input)'
                  }}
                >
                  <option value="DEVELOPER">Developer (Scans code & fixes defects)</option>
                  <option value="AUDITOR">Security Auditor (Views logs & reports)</option>
                  <option value="ADMIN">System Administrator (All access)</option>
                </select>
                <div style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                  color: 'var(--text-secondary)'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </div>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.95rem' }}>
            {isLoginMode ? 'Initialize Session' : 'Provision Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            {isLoginMode ? "No security clearance yet? " : "Access credentials already mapped? "}
          </span>
          <button
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setError('');
              setMessage('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-accent)',
              cursor: 'pointer',
              fontWeight: 700,
              padding: 0,
              textDecoration: 'underline'
            }}
          >
            {isLoginMode ? 'Request Account' : 'Authenticate'}
          </button>
        </div>
      </div>
    </div>
  );
}
