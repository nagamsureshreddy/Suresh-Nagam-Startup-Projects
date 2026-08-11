const API_BASE = '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('access_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

export const api = {
  async signup(payload) {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async login(payload) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async logout() {
    const res = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  async getMyProfile() {
    const res = await fetch(`${API_BASE}/profiles/me`, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  async createProfile(payload) {
    const res = await fetch(`${API_BASE}/profiles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async updateProfile(payload) {
    const res = await fetch(`${API_BASE}/profiles/me`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async browseProfiles(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    const res = await fetch(`${API_BASE}/profiles/browse?${params}`);
    return handleResponse(res);
  },

  async getProfile(id) {
    const res = await fetch(`${API_BASE}/profiles/${id}`);
    return handleResponse(res);
  },

  async uploadPhoto(file) {
    const formData = new FormData();
    formData.append('photo', file);
    const token = localStorage.getItem('access_token');
    const res = await fetch(`${API_BASE}/profiles/photos`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    return handleResponse(res);
  },

  async deletePhoto(photoId) {
    const res = await fetch(`${API_BASE}/profiles/photos/${photoId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async setPrimaryPhoto(photoId) {
    const res = await fetch(`${API_BASE}/profiles/photos/${photoId}/primary`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  async seedProfiles() {
    const res = await fetch(`${API_BASE}/profiles/seed`, { method: 'POST' });
    return handleResponse(res);
  },

  async healthCheck() {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse(res);
  },

  async adminSearchProfiles(search = '') {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await fetch(`${API_BASE}/admin/profiles${params}`, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  async adminGetProfile(id) {
    const res = await fetch(`${API_BASE}/admin/profiles/${id}`, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  async adminCreateProfile(payload) {
    const res = await fetch(`${API_BASE}/admin/profiles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },
};

export function saveSession(session) {
  if (session?.access_token) {
    localStorage.setItem('access_token', session.access_token);
    localStorage.setItem('refresh_token', session.refresh_token || '');
  }
}

export function clearSession() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
}

export function getFirstName(fullName) {
  if (!fullName) return '';
  return fullName.trim().split(/\s+/)[0];
}

export function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age;
}
