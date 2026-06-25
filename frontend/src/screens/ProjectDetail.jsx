import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [scans, setScans] = useState([]);
  const [selectedScan, setSelectedScan] = useState(null);
  const [scanDetails, setScanDetails] = useState([]);
  
  // Loading & status states
  const [loading, setLoading] = useState(true);
  const [trainingFile, setTrainingFile] = useState(null);
  const [trainStatus, setTrainStatus] = useState('');
  const [scanStatus, setScanStatus] = useState('');
  const [error, setError] = useState('');

  // Sample data for testing
  const sampleModulesToScan = [
    { file_name: 'AuthGateway.java', loc: 140.0, v_g: 22.0, ev_g: 10.0, iv_g: 15.0, n: 380.0, v: 2200.0, l: 0.02, d: 38.0, e: 83600.0, b: 0.73, t: 4644.0, lOComment: 12.0, lOBlank: 14.0, locCodeAndComment: 3.0, uniq_Op: 28.0, uniq_Opnd: 22.0, total_Op: 220.0, total_Opnd: 160.0, branchCount: 43.0 },
    { file_name: 'SessionManager.java', loc: 85.0, v_g: 16.0, ev_g: 9.0, iv_g: 11.0, n: 210.0, v: 1200.0, l: 0.035, d: 28.0, e: 33600.0, b: 0.4, t: 1866.67, lOComment: 20.0, lOBlank: 13.0, locCodeAndComment: 4.0, uniq_Op: 30.0, uniq_Opnd: 25.0, total_Op: 120.0, total_Opnd: 90.0, branchCount: 33.0 },
    { file_name: 'PaymentController.java', loc: 115.0, v_g: 24.0, ev_g: 12.0, iv_g: 15.0, n: 350.0, v: 2100.5, l: 0.02, d: 40.5, e: 85070.25, b: 0.7, t: 4726.12, lOComment: 30.0, lOBlank: 15.0, locCodeAndComment: 5.0, uniq_Op: 45.0, uniq_Opnd: 35.0, total_Op: 200.0, total_Opnd: 150.0, branchCount: 47.0 },
    { file_name: 'SQLDatabaseService.java', loc: 42.0, v_g: 5.0, ev_g: 3.0, iv_g: 4.0, n: 85.0, v: 410.0, l: 0.09, d: 12.0, e: 4920.0, b: 0.14, t: 273.33, lOComment: 8.0, lOBlank: 6.0, locCodeAndComment: 1.0, uniq_Op: 16.0, uniq_Opnd: 18.0, total_Op: 48.0, total_Opnd: 37.0, branchCount: 11.0 },
    { file_name: 'UserController.java', loc: 25.0, v_g: 3.0, ev_g: 2.0, iv_g: 2.0, n: 60.0, v: 250.0, l: 0.12, d: 8.0, e: 2000.0, b: 0.08, t: 111.11, lOComment: 5.0, lOBlank: 4.0, locCodeAndComment: 0.0, uniq_Op: 12.0, uniq_Opnd: 15.0, total_Op: 32.0, total_Opnd: 28.0, branchCount: 7.0 },
    { file_name: 'EncryptionUtils.java', loc: 18.0, v_g: 2.0, ev_g: 1.0, iv_g: 2.0, n: 42.0, v: 168.0, l: 0.13, d: 7.5, e: 1260.0, b: 0.06, t: 70.0, lOComment: 4.0, lOBlank: 3.0, locCodeAndComment: 0.0, uniq_Op: 11.0, uniq_Opnd: 13.0, total_Op: 22.0, total_Opnd: 20.0, branchCount: 5.0 },
    { file_name: 'EmailNotificationSender.java', loc: 10.0, v_g: 1.0, ev_g: 1.0, iv_g: 1.0, n: 25.0, v: 95.0, l: 0.18, d: 5.5, e: 522.5, b: 0.03, t: 29.03, lOComment: 1.0, lOBlank: 2.0, locCodeAndComment: 0.0, uniq_Op: 11.0, uniq_Opnd: 11.0, total_Op: 14.0, total_Opnd: 11.0, branchCount: 3.0 }
  ];

  const loadProjectAndScans = async () => {
    try {
      setLoading(true);
      const projData = await api.getProject(id);
      setProject(projData);

      const scansData = await api.getScans(id);
      setScans(scansData);
      
      // Auto-select latest scan
      if (scansData.length > 0) {
        handleSelectScan(scansData[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjectAndScans();
  }, [id]);

  const handleSelectScan = async (scan) => {
    setSelectedScan(scan);
    try {
      const details = await api.getScanDetails(scan.id);
      
      // Sort details by pentesting priority score descending
      details.sort((a, b) => b.priorityScore - a.priorityScore);
      setScanDetails(details);
    } catch (err) {
      console.error("Failed to load details for scan", scan.id);
    }
  };

  const handleRetrainSubmit = async (e) => {
    e.preventDefault();
    if (!trainingFile) return;

    setTrainStatus('Uploading dataset & running Swarm optimization...');
    setError('');

    try {
      const result = await api.trainModel(id, trainingFile);
      setTrainStatus(`Swarm optimization complete! Model accuracy: ${Math.round(result.metrics.accuracy * 1000)/10}%. Features selected: ${result.selected_features.length}`);
      setTrainingFile(null);
      
      // Reload scans
      loadProjectAndScans();
    } catch (err) {
      setError(err.message || 'Retraining failed.');
      setTrainStatus('');
    }
  };

  const handleRunScanClick = async () => {
    setScanStatus('Running defect prediction scan...');
    setError('');

    try {
      const result = await api.runScan(id, sampleModulesToScan);
      setScanStatus(`Scan complete! Found ${result.defectCount} vulnerable modules.`);
      
      // Reload scans
      const scansData = await api.getScans(id);
      setScans(scansData);
      
      // Select the new scan
      if (scansData.length > 0) {
        // Find the one we just ran
        const newScan = scansData.find(s => s.id === result.scanId) || scansData[0];
        handleSelectScan(newScan);
      }
    } catch (err) {
      setError(err.message || 'Scan execution failed. Make sure the ML engine is trained and active.');
      setScanStatus('');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
        <div className="scan-pulse-circle">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <div style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Loading project workspace...</div>
      </div>
    );
  }

  // Pre-calculate risk pie chart data
  const pieData = selectedScan ? [
    { name: 'High Risk', value: selectedScan.defectCount, color: 'var(--risk-high)' },
    { name: 'Medium Risk', value: Math.floor(selectedScan.cleanCount * 0.15), color: 'var(--risk-medium)' },
    { name: 'Low Risk', value: Math.max(0, selectedScan.cleanCount - Math.floor(selectedScan.cleanCount * 0.15)), color: 'var(--risk-low)' }
  ] : [];

  return (
    <div>
      <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: 'var(--color-accent)', textShadow: '0 0 10px rgba(0, 240, 255, 0.2)' }}>Target Pool:</span> {project?.name}
          </h1>
          <p style={{ marginTop: '0.25rem' }}>{project?.description || 'No description mapping exists for this target.'}</p>
        </div>
        <Link to="/projects" className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.55rem 1.15rem' }}>
          Back to Projects
        </Link>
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
        {/* ML Swarm Optimization Settings & Run Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          
          {/* Swarm Tuner */}
          <div className="card swarm-highlight" style={{ borderTop: '3px solid var(--color-swarm)' }}>
            <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-swarm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
              Optimize Swarm
            </h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
              Train the Binary Particle Swarm Optimization (BPSO) engine with a complexity metrics CSV file.
            </p>
            
            {trainStatus && trainStatus.includes('Uploading') ? (
              <div className="scanning-container" style={{ borderStyle: 'dashed', borderColor: 'var(--color-swarm)', boxShadow: 'inset 0 0 15px rgba(191,70,255,0.05)', padding: '1.5rem', marginBottom: '1rem' }}>
                <div className="scan-pulse-circle" style={{ width: '44px', height: '44px', borderColor: 'var(--color-swarm)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                    <polyline points="17 6 23 6 23 12"/>
                  </svg>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>Calibrating Particles...</div>
              </div>
            ) : (
              <form onSubmit={handleRetrainSubmit}>
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <div className="uploader-box" style={{ padding: '1.5rem 1rem' }}>
                    <div className="uploader-icon" style={{ width: '28px', height: '28px', color: 'var(--color-swarm)' }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                      </svg>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {trainingFile ? trainingFile.name : 'Select Dataset CSV'}
                    </span>
                    <input
                      type="file"
                      required
                      accept=".csv"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 0,
                        cursor: 'pointer'
                      }}
                      onChange={(e) => setTrainingFile(e.target.files[0])}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-swarm" style={{ width: '100%', fontSize: '0.825rem', padding: '0.65rem' }}>
                  Execute swarm search
                </button>
              </form>
            )}

            {trainStatus && !trainStatus.includes('Uploading') && (
              <div style={{ marginTop: '1.25rem', fontSize: '0.8rem', color: 'var(--text-primary)', backgroundColor: 'var(--color-swarm-dim)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(191, 70, 255, 0.2)' }}>
                {trainStatus}
              </div>
            )}
          </div>

          {/* Trigger Scan */}
          <div className="card" style={{ borderTop: '3px solid var(--color-accent)' }}>
            <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/>
              </svg>
              Scanner Terminal
            </h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
              Scan local modules using complexity patterns and active swarm metrics.
            </p>

            {scanStatus && scanStatus.includes('Running') ? (
              <div className="scanning-container" style={{ padding: '2rem 1rem' }}>
                <div className="scan-pulse-circle" style={{ width: '48px', height: '48px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: 600 }}>Laser Scanning Files...</div>
              </div>
            ) : (
              <button onClick={handleRunScanClick} className="btn btn-primary" style={{ width: '100%', fontSize: '0.825rem', padding: '0.65rem' }}>
                Audit software modules
              </button>
            )}

            {scanStatus && !scanStatus.includes('Running') && (
              <div style={{ marginTop: '1.25rem', fontSize: '0.8rem', color: 'var(--text-primary)', backgroundColor: 'var(--color-accent-dim)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(0, 240, 255, 0.2)' }}>
                {scanStatus}
              </div>
            )}
          </div>

          {/* Scans list */}
          <div className="card" style={{ flex: 1 }}>
            <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              Scan Audits
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '350px', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {scans.length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 1rem' }}>
                  No target runs completed.
                </div>
              ) : (
                scans.map((s) => {
                  const isSelected = selectedScan?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => handleSelectScan(s)}
                      className="card"
                      style={{
                        padding: '1rem',
                        marginBottom: 0,
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(0, 240, 255, 0.05)' : 'rgba(255, 255, 255, 0.01)',
                        borderColor: isSelected ? 'var(--color-accent)' : 'var(--border-color)',
                        boxShadow: isSelected ? 'var(--shadow-neon)' : 'none',
                        transition: 'var(--transition-smooth)'
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.01)';
                          e.currentTarget.style.borderColor = 'var(--border-color)';
                        }
                      }}
                    >
                      <div className="flex-between" style={{ marginBottom: '0.35rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: isSelected ? '#ffffff' : 'var(--text-primary)' }}>Scan #{s.id}</span>
                        <span className="badge badge-high" style={{ fontSize: '0.65rem', padding: '0.15rem 0.45rem' }}>
                          Vuln: {s.defectCount}
                        </span>
                      </div>
                      <div className="flex-between" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                        <span>Acc: {Math.round(s.accuracy * 1000)/10}%</span>
                        <span>{new Date(s.scanDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Scan Details & Resource Optimizer Panel */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {selectedScan ? (
            <>
              {/* Scan Summary Banner */}
              <div className="card" style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                gap: '2rem', 
                padding: '1.5rem 2rem', 
                background: 'linear-gradient(90deg, rgba(8, 12, 26, 0.9) 0%, rgba(13, 20, 38, 0.7) 100%)',
                borderLeft: '4px solid var(--color-accent)'
              }}>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-accent)', letterSpacing: '0.08em', marginBottom: '0.25rem' }}>Operational Audit</div>
                  <h3 style={{ fontSize: '1.65rem', fontFamily: 'Outfit, sans-serif' }}>Scan Record #{selectedScan.id}</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Audited by: <strong style={{ color: 'var(--text-secondary)' }}>{selectedScan.scannedBy}</strong> on {new Date(selectedScan.scanDate).toLocaleString()}
                  </div>
                </div>
                
                {/* Stats block with circular Pie Chart inline */}
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                  {/* Small Pie Chart */}
                  <div style={{ width: '60px', height: '60px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={16}
                          outerRadius={28}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={{ display: 'flex', gap: '1.5rem', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>SWARM MASK</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-swarm)', fontFamily: 'Outfit' }}>
                        {selectedScan.selectedFeatures.split(', ').length} Feats
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>CLASSIFIER</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-accent)', fontFamily: 'Outfit' }}>
                        {Math.round(selectedScan.accuracy * 1000)/10}%
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>VULNERABILITIES</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--risk-high)', fontFamily: 'Outfit' }}>
                        {selectedScan.defectCount} / {selectedScan.totalCount}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Swarm Features Selected banner */}
              <div className="card swarm-highlight" style={{ padding: '1.25rem 1.75rem', position: 'relative' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-swarm)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
                  Particle Swarm Optimization Filters
                </span>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontStyle: 'italic', fontFamily: 'JetBrains Mono, monospace', background: 'rgba(0,0,0,0.15)', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                  {selectedScan.selectedFeatures}
                </p>
              </div>

              {/* Testing Resource Optimizer Banner */}
              {scanDetails.length > 0 && scanDetails[0].priorityScore > 5.0 && (
                <div className="priority-banner">
                  <div className="priority-banner-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Resource Optimization Alert</h4>
                    <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Module <strong>{scanDetails[0].fileName}</strong> reports extreme complexity (Cyclomatic Complexity v(g): {scanDetails[0].v_g}, risk probability: {Math.round(scanDetails[0].defectProbability * 100)}%). Prioritize this asset for immediate pen-testing reviews.
                    </p>
                  </div>
                </div>
              )}

              {/* Pie and Details List */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.4))' }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  Vulnerability Parameter Telemetry
                </h3>
                
                <div className="audit-table-container">
                  <table className="audit-table">
                    <thead>
                      <tr>
                        <th>File / Module</th>
                        <th>LOC</th>
                        <th>v(g)</th>
                        <th>d (Diff)</th>
                        <th>Defect Prob</th>
                        <th>Risk Level</th>
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scanDetails.map((d) => {
                        const isHighPriority = d.priorityScore > 8.0;
                        return (
                          <tr key={d.id} style={{ borderLeft: isHighPriority ? '3px solid var(--risk-high)' : 'none' }}>
                            <td style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85rem' }}>{d.fileName}</td>
                            <td>{d.loc}</td>
                            <td>{d.v_g}</td>
                            <td>{Math.round(d.halsteadDifficulty * 10)/10}</td>
                            <td style={{ fontWeight: 600 }}>{Math.round(d.defectProbability * 100)}%</td>
                            <td>
                              <span className={`badge ${
                                d.riskLevel === 'HIGH' ? 'badge-high' : 
                                d.riskLevel === 'MEDIUM' ? 'badge-medium' : 'badge-low'
                              }`}>
                                {d.riskLevel}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontWeight: 800, color: isHighPriority ? 'var(--risk-high)' : 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'JetBrains Mono, monospace' }}>
                                  {d.priorityScore.toFixed(1)}
                                </span>
                                <div className="progress-bar-container" style={{ width: '50px' }}>
                                  <div
                                    className="progress-bar-fill"
                                    style={{
                                      width: `${Math.min(100, d.priorityScore * 10)}%`,
                                      backgroundColor: d.riskLevel === 'HIGH' ? 'var(--risk-high)' :
                                                      d.riskLevel === 'MEDIUM' ? 'var(--risk-medium)' : 'var(--risk-low)',
                                      boxShadow: `0 0 6px ${d.riskLevel === 'HIGH' ? 'var(--risk-high)' : d.riskLevel === 'MEDIUM' ? 'var(--risk-medium)' : 'var(--risk-low)'}`
                                    }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', color: 'var(--text-muted)', borderStyle: 'dashed', borderColor: 'var(--border-color)', gap: '1rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.01)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="8" y1="12" x2="16" y2="12"/>
                </svg>
              </div>
              <span style={{ fontSize: '0.9rem' }}>Select a completed scan run or execute a new prediction audit.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
