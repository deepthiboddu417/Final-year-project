import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoading(true);
        const data = await api.getAuditLogs();
        setLogs(data);
      } catch (err) {
        setError(err.message || 'Access Denied: Only Security Auditors and System Admins can view audit logs.');
      } finally {
        setLoading(false);
      }
    }

    loadLogs();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
        <div className="scan-pulse-circle">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          </svg>
        </div>
        <div style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Querying security registers...</div>
      </div>
    );
  }

  return (
    <div>
      <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <h1>Security Audit Logs</h1>
        <p style={{ marginTop: '0.25rem' }}>Comprehensive registry of system provisionings, swarm optimizations, credentials mappings, and operations</p>
      </header>

      {error ? (
        <div className="card" style={{ borderLeft: '4px solid var(--risk-high)', padding: '2.5rem', background: 'linear-gradient(135deg, rgba(255, 62, 62, 0.04) 0%, rgba(0,0,0,0) 100%)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--risk-high)', marginBottom: '0.75rem' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Access Clearance Refused</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        </div>
      ) : (
        <div className="card">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.4))' }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Audit Log Registries
          </h3>

          <div className="audit-table-container">
            <table className="audit-table">
              <thead>
                <tr>
                  <th style={{ width: '22%' }}>Timestamp</th>
                  <th style={{ width: '15%' }}>Operator</th>
                  <th style={{ width: '20%' }}>Action Type</th>
                  <th style={{ width: '43%' }}>Operational Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 1rem' }}>
                      No events registered in this session context.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const isSystem = log.username === 'SYSTEM';
                    const isScan = log.action === 'RUN_SCAN';
                    const isTrain = log.action === 'RETRAIN_MODEL';
                    
                    return (
                      <tr key={log.id}>
                        <td style={{ color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85rem' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td>
                          <span style={{ 
                            fontWeight: 700, 
                            color: isSystem ? 'var(--color-swarm)' : 'var(--text-primary)' 
                          }}>
                            {log.username}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${
                            isScan ? 'badge-low' : 
                            isTrain ? 'badge-medium' : 'badge-high'
                          }`} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                          {log.details}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
