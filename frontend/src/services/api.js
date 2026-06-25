const API_BASE_URL = 'http://localhost:8082/api';

// Helper to get headers
const getHeaders = () => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Authentication
  login: async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(err || 'Failed to login');
    }
    const data = await response.json();
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('role', data.role);
    localStorage.setItem('username', data.username);
    return data;
  },

  register: async (username, email, password, role) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, role }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(err || 'Registration failed');
    }
    return response.text();
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('username');
  },

  getCurrentUser: () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    return {
      username: localStorage.getItem('username'),
      role: localStorage.getItem('role'),
    };
  },

  // Projects
  getProjects: async () => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch projects');
    return response.json();
  },

  getProject: async (id) => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch project details');
    return response.json();
  },

  createProject: async (name, description) => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name, description }),
    });
    if (!response.ok) throw new Error('Failed to create project');
    return response.json();
  },

  // Scans
  getScans: async (projectId) => {
    const response = await fetch(`${API_BASE_URL}/scans/project/${projectId}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch scans');
    return response.json();
  },

  getScanDetails: async (scanId) => {
    const response = await fetch(`${API_BASE_URL}/scans/detail/${scanId}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch scan details');
    return response.json();
  },

  runScan: async (projectId, modules) => {
    const response = await fetch(`${API_BASE_URL}/scans/run/${projectId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(modules),
    });
    if (!response.ok) throw new Error('Failed to run defect scan');
    return response.json();
  },

  // Retrain Swarm ML Engine
  trainModel: async (projectId, file) => {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('token');
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/scans/train/${projectId}`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(err || 'Failed to retrain ML model');
    }
    return response.json();
  },

  // Audit logs (Requires Auditor/Admin role)
  getAuditLogs: async () => {
    const response = await fetch(`${API_BASE_URL}/audit/logs`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Forbidden or failed to fetch audit logs');
    return response.json();
  },
};
