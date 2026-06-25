import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { api } from './services/api';

// Components & Screens
import Sidebar from './components/Sidebar';
import Login from './screens/Login';
import Dashboard from './screens/Dashboard';
import Projects from './screens/Projects';
import ProjectDetail from './screens/ProjectDetail';
import AuditLogs from './screens/AuditLogs';

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const currentUser = api.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
    setCheckingAuth(false);
  }, []);

  const handleLoginSuccess = (loginData) => {
    setUser({
      username: loginData.username,
      role: loginData.role
    });
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (checkingAuth) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#0a0d16', color: '#fff' }}>Loading framework session...</div>;
  }

  // Router wrapper
  return (
    <Router>
      {!user ? (
        <Routes>
          <Route path="/login" element={<Login onLoginSuccess={handleLoginSuccess} />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      ) : (
        <div className="app-container">
          <Sidebar user={user} onLogout={handleLogout} />
          
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              {/* Specialized check: only Auditors or Admins can view the logs page */}
              {(user.role === 'ROLE_AUDITOR' || user.role === 'ROLE_ADMIN') ? (
                <Route path="/audit-logs" element={<AuditLogs />} />
              ) : (
                <Route path="/audit-logs" element={<Navigate to="/" />} />
              )}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      )}
    </Router>
  );
}

export default App;
