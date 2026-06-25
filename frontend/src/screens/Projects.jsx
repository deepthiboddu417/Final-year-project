import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProjects = async () => {
    try {
      setLoading(true);
      const data = await api.getProjects();
      setProjects(data);
    } catch (err) {
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return;

    try {
      await api.createProject(name, description);
      setName('');
      setDescription('');
      loadProjects();
    } catch (err) {
      setError('Failed to create project');
    }
  };

  return (
    <div>
      <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <h1>Vulnerability Scanned Projects</h1>
        <p style={{ marginTop: '0.25rem' }}>Manage target software repositories and monitor prediction logs</p>
      </header>

      {error && (
        <div className="badge badge-high" style={{ width: '100%', marginBottom: '2rem', padding: '0.85rem', borderRadius: '8px', display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="grid-3col">
        {/* Left Side: Create Form */}
        <div className="card" style={{ height: 'fit-content', borderTop: '4px solid var(--color-accent)' }}>
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Provision Repository
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. AuthGatewayService"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label className="form-label">Description / Scope</label>
              <textarea
                className="form-control"
                placeholder="e.g. Core microservice routing authentication modules..."
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ resize: 'none' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Initialize Project
            </button>
          </form>
        </div>

        {/* Right Side: List (spans 2 columns on grid) */}
        <div style={{ gridColumn: 'span 2' }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '40vh', gap: '1rem' }}>
              <div className="scan-pulse-circle" style={{ width: '56px', height: '56px' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Querying software index...</div>
            </div>
          ) : projects.length === 0 ? (
            <div className="card" style={{ padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                marginBottom: '1.5rem'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <h3 style={{ marginBottom: '0.5rem' }}>No code projects catalogued</h3>
              <p style={{ maxWidth: '400px', margin: '0 auto', fontSize: '0.85rem' }}>Use the provisioning form on the left to map your repository metrics for vulnerability predictions.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {projects.map((p) => (
                <div 
                  className="card" 
                  key={p.id} 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '0.75rem',
                    borderLeft: '4px solid rgba(255,255,255,0.1)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderLeftColor = 'var(--color-accent)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderLeftColor = 'rgba(255,255,255,0.1)'}
                >
                  <div className="flex-between">
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{p.name}</h3>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        {p.description || 'No descriptive summary mapped for this target.'}
                      </p>
                    </div>
                    <Link to={`/projects/${p.id}`} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.55rem 1.15rem' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '0.25rem' }}>
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
                      </svg>
                      Open Terminal
                    </Link>
                  </div>
                  
                  <div style={{ 
                    borderTop: '1px solid var(--border-color)', 
                    paddingTop: '0.85rem', 
                    marginTop: '0.5rem', 
                    display: 'flex', 
                    gap: '2rem', 
                    fontSize: '0.75rem', 
                    color: 'var(--text-muted)',
                    fontFamily: 'JetBrains Mono, monospace'
                  }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ color: 'var(--color-accent)' }}>ID:</span> #{p.id}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ color: 'var(--color-swarm)' }}>REGISTERED:</span> {new Date(p.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
