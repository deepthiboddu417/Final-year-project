import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Statistics
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalScans: 0,
    avgAccuracy: 0,
    totalDefects: 0,
  });

  // Aggregated data for charts
  const [trendData, setTrendData] = useState([]);
  const [riskData, setRiskData] = useState([]);
  const [featuresData, setFeaturesData] = useState([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const projectsList = await api.getProjects();
        setProjects(projectsList);

        let allScans = [];
        for (const proj of projectsList) {
          try {
            const projScans = await api.getScans(proj.id);
            allScans = [...allScans, ...projScans];
          } catch (e) {
            console.error(`Error loading scans for project ${proj.id}`, e);
          }
        }

        // Sort scans chronologically
        allScans.sort((a, b) => new Date(a.scanDate) - new Date(b.scanDate));
        setScans(allScans);

        // Aggregate statistics
        const totalProjects = projectsList.length;
        const totalScans = allScans.length;
        let sumAccuracy = 0;
        let totalDefects = 0;

        allScans.forEach(scan => {
          sumAccuracy += scan.accuracy || 0;
          totalDefects += scan.defectCount || 0;
        });

        const avgAccuracy = totalScans > 0 ? (sumAccuracy / totalScans) * 100 : 0;

        setStats({
          totalProjects,
          totalScans,
          avgAccuracy: Math.round(avgAccuracy * 10) / 10,
          totalDefects,
        });

        // 1. Chart: Defect Scans Trend Data
        const trend = allScans.map((scan, idx) => ({
          name: `Scan #${scan.id}`,
          defects: scan.defectCount,
          clean: scan.cleanCount,
          date: new Date(scan.scanDate).toLocaleDateString(),
        }));
        setTrendData(trend);

        // 2. Chart: Risk Distribution (Aggregate last scan or general scans)
        let highCount = 0;
        let medCount = 0;
        let lowCount = 0;
        allScans.forEach(scan => {
          highCount += scan.defectCount || 0;
          lowCount += scan.cleanCount || 0;
          // approximate medium count (e.g. 15% of clean modules are medium risk in dynamic logic)
          medCount += Math.floor((scan.cleanCount || 0) * 0.15);
        });

        setRiskData([
          { name: 'High Risk (Vulnerable)', value: highCount, color: 'var(--risk-high)' },
          { name: 'Medium Risk (Warning)', value: medCount, color: 'var(--risk-medium)' },
          { name: 'Low Risk (Secure)', value: Math.max(0, lowCount - medCount), color: 'var(--risk-low)' }
        ]);

        // 3. Chart: Feature selection frequency by Swarm Optimization
        const featureCounts = {};
        allScans.forEach(scan => {
          if (scan.selectedFeatures) {
            const features = scan.selectedFeatures.split(', ');
            features.forEach(f => {
              if (f && f !== 'None') {
                featureCounts[f] = (featureCounts[f] || 0) + 1;
              }
            });
          }
        });

        const sortedFeatures = Object.keys(featureCounts).map(key => ({
          name: key,
          frequency: featureCounts[key]
        })).sort((a, b) => b.frequency - a.frequency).slice(0, 5);
        
        // Fallback default features display if no scans run
        if (sortedFeatures.length === 0) {
          setFeaturesData([
            { name: 'v(g) (Cyclomatic)', frequency: 5 },
            { name: 'loc (Lines of Code)', frequency: 4 },
            { name: 'd (Difficulty)', frequency: 3 },
            { name: 'v (Volume)', frequency: 2 },
            { name: 'ev(g) (Essential)', frequency: 2 }
          ]);
        } else {
          setFeaturesData(sortedFeatures);
        }

      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
        <div className="scan-pulse-circle">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <div style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.05em' }}>
          Querying Neural Security Posture...
        </div>
      </div>
    );
  }

  return (
    <div>
      <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <div>
          <h1>Security Control Center</h1>
          <p style={{ marginTop: '0.25rem' }}>Swarm-Optimized Vulnerability Predictor & Neural Code Auditor</p>
        </div>
        <div className="badge badge-low" style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', padding: '0.4rem 0.85rem', fontSize: '0.75rem', borderRadius: '20px' }}>
          <span className="pulse-dot"></span>
          <span>Shield Active</span>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="dashboard-grid">
        <div className="card stat-card" style={{ borderTop: '3px solid var(--color-accent)' }}>
          <div className="stat-label">Monitored Projects</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span className="stat-val accent">{stats.totalProjects}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-dim)" strokeWidth="2" style={{ stroke: 'var(--color-accent)' }}>
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
        </div>
        
        <div className="card stat-card" style={{ borderTop: '3px solid #6366f1' }}>
          <div className="stat-label">Security Audits Completed</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span className="stat-val" style={{ color: '#818cf8', textShadow: '0 0 10px rgba(99, 102, 241, 0.2)' }}>{stats.totalScans}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
          </div>
        </div>
        
        <div className="card stat-card swarm-highlight" style={{ borderTop: '3px solid var(--color-swarm)' }}>
          <div className="stat-label">Swarm Optimization Accuracy</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span className="stat-val swarm">{stats.avgAccuracy}%</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-swarm)" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
        </div>
        
        <div className="card stat-card" style={{ borderTop: '3px solid var(--risk-high)' }}>
          <div className="stat-label">Predicted Vulnerabilities</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span className="stat-val high">{stats.totalDefects}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--risk-high)" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="card" style={{ padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="scan-pulse-circle" style={{ marginBottom: '1.5rem', borderColor: 'var(--text-muted)', color: 'var(--text-muted)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <h3 style={{ marginBottom: '0.75rem', fontSize: '1.4rem' }}>No Monitored Repositories Map</h3>
          <p style={{ marginBottom: '2rem', maxWidth: '500px' }}>Create a project and scan your software complexity indicators to populate defensive visual indices.</p>
          <Link to="/projects" className="btn btn-primary">Create Your First Project</Link>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid-2col">
            {/* Scans Trend Chart */}
            <div className="card">
              <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--risk-high)', boxShadow: '0 0 8px var(--risk-high)' }}></span>
                Security Scan Trends
              </h3>
              <div style={{ width: '100%', height: '280px' }}>
                {trendData.length === 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No audit records registered. Run a scan to build trends.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                      <defs>
                        {/* Glow Filter for Lines */}
                        <filter id="cyanGlow" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="3" result="blur" />
                          <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                        <filter id="redGlow" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="3" result="blur" />
                          <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                      <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(8, 12, 26, 0.95)', 
                          borderColor: 'var(--border-glow)',
                          borderRadius: '10px',
                          color: 'var(--text-primary)',
                          boxShadow: 'var(--shadow-neon)'
                        }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="defects" 
                        stroke="var(--risk-high)" 
                        strokeWidth={3} 
                        dot={{ fill: 'var(--risk-high)', strokeWidth: 1, r: 4 }}
                        activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--risk-high)' }}
                        name="Vulnerabilities" 
                        style={{ filter: 'url(#redGlow)' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="clean" 
                        stroke="var(--color-accent)" 
                        strokeWidth={2} 
                        dot={{ fill: 'var(--color-accent)', strokeWidth: 1, r: 3 }}
                        activeDot={{ r: 5 }}
                        name="Clean Modules" 
                        style={{ filter: 'url(#cyanGlow)' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Risk Distribution Chart */}
            <div className="card">
              <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', boxShadow: '0 0 8px var(--color-accent)' }}></span>
                Vulnerability Risk Profiling
              </h3>
              <div className="grid-2col" style={{ gap: '0.5rem', alignItems: 'center', height: '280px' }}>
                <div style={{ width: '100%', height: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskData}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {riskData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.color} 
                            style={{ filter: `drop-shadow(0 0 6px ${entry.color}40)` }}
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(8, 12, 26, 0.95)', 
                          borderColor: 'var(--border-color)',
                          borderRadius: '10px'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingLeft: '1rem' }}>
                  {riskData.map((r, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ 
                        width: '12px', 
                        height: '12px', 
                        borderRadius: '4px', 
                        backgroundColor: r.color,
                        boxShadow: `0 0 8px ${r.color}`
                      }}></span>
                      <div>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.85rem' }}>{r.name}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.1rem' }}>Count: {r.value} modules</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Swarm Section and Project Links */}
          <div className="grid-2col" style={{ marginTop: '1.75rem' }}>
            {/* Swarm Features Card */}
            <div className="card swarm-highlight">
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-swarm)" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 6px rgba(191,70,255,0.4))' }}>
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
                Swarm Feature Selection Frequencies
              </h3>
              <p style={{ fontSize: '0.875rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                The Binary Particle Swarm Optimization (BPSO) engine screens feature indices to isolate parameters correlating to defect records.
              </p>
              <div style={{ width: '100%', height: '220px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featuresData} layout="vertical" margin={{ top: 5, right: 10, left: 25, bottom: 5 }}>
                    <defs>
                      <linearGradient id="swarmGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="rgba(191, 70, 255, 0.4)" />
                        <stop offset="100%" stopColor="var(--color-swarm)" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" horizontal={false} />
                    <XAxis type="number" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                    <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={10} width={90} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(8, 12, 26, 0.95)', 
                        borderColor: 'var(--color-swarm)', 
                        borderRadius: '8px'
                      }} 
                    />
                    <Bar dataKey="frequency" fill="url(#swarmGrad)" radius={[0, 4, 4, 0]} name="Selections" barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Active Projects List */}
            <div className="card">
              <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.4))' }}>
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
                Active Monitor Pools
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {projects.slice(0, 4).map(p => (
                  <Link to={`/projects/${p.id}`} key={p.id} style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    transition: 'var(--transition-smooth)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(0, 240, 255, 0.2)';
                    e.currentTarget.style.background = 'rgba(0, 240, 255, 0.03)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                    e.currentTarget.style.transform = 'none';
                  }}
                  >
                    <div>
                      <h4 style={{ fontSize: '0.975rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{p.name}</h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.description || 'No description catalogued'}</p>
                    </div>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: 'rgba(255, 255, 255, 0.04)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-secondary)'
                    }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
