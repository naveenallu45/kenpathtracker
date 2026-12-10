const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('sweety_token');
}

export async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  signup: (body) => api('/api/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => api('/api/auth/me'),
};

export const readingsApi = {
  list: (page = 1, limit = 20) => api(`/api/readings?page=${page}&limit=${limit}`),
  create: (body) => api('/api/readings', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) =>
    api(`/api/readings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => api(`/api/readings/${id}`, { method: 'DELETE' }),
};

export const reportsApi = {
  get: (date) => api(`/api/reports?date=${date}`),
};

export const dashboardApi = {
  get: () => api('/api/dashboard'),
};

export const insightsApi = {
  get: () => api('/api/insights'),
};

export const notificationsApi = {
  list: () => api('/api/notifications'),
  markAllRead: () => api('/api/notifications/read-all', { method: 'POST' }),
};

export const profileApi = {
  get: () => api('/api/profile'),
  update: (body) => api('/api/profile', { method: 'PUT', body: JSON.stringify(body) }),
};

export const carePlanApi = {
  get: () => api('/api/care-plan'),
};

export const analyticsApi = {
  get: () => api('/api/analytics'),
};

export const coachApi = {
  messages: () => api('/api/coach/messages'),
  ask: (message) => api('/api/coach/ask', { method: 'POST', body: JSON.stringify({ message }) }),
  clear: () => api('/api/coach/messages', { method: 'DELETE' }),
};

export const medicationsApi = {
  list: () => api('/api/medications'),
  checkIn: (body) =>
    api('/api/medications/check-in', { method: 'POST', body: JSON.stringify(body) }),
};

export const doctorApi = {
  listPatients: () => api('/api/doctor/patients'),
  assignPatient: (email) =>
    api('/api/doctor/patients', { method: 'POST', body: JSON.stringify({ email }) }),
  patientReports: (patientId, date) =>
    api(`/api/doctor/patients/${patientId}/reports?date=${date}`),
  patientAnalytics: (patientId) => api(`/api/doctor/patients/${patientId}/analytics`),
  getCarePlan: (patientId) => api(`/api/doctor/patients/${patientId}/care-plan`),
  saveCarePlan: (patientId, body) =>
    api(`/api/doctor/patients/${patientId}/care-plan`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};

export const jobsApi = {
  runReminder: (date) =>
    api('/api/jobs/reminders/run', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),
};

export const TIME_SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];
