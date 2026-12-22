/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Real REST API Client
 * Uses HttpOnly cookie authentication (credentials: 'include').
 *
 * Security & Honesty Rules:
 * - NEVER stores passwords, JWT tokens, or private user data in localStorage.
 * - NEVER falls back to fake/mock database success responses.
 * - Surfaces real server/network errors cleanly so UI stays truthful.
 * ==========================================================================
 */

(function initApiBase() {
  // Automatically use same-origin /api when served by Express (http://localhost:5000).
  // When opened via Live Server (e.g., port 5500), point to http://localhost:5000/api.
  const isExpressOrigin =
    window.location.protocol.startsWith('http') &&
    (window.location.port === '5000' || window.location.hostname !== '127.0.0.1' && window.location.hostname !== 'localhost');

  window.API_BASE_URL = isExpressOrigin ? '/api' : 'http://localhost:5000/api';
})();

class ScholarTrackApiClient {
  constructor(baseUrl = window.API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Core fetch wrapper using HttpOnly cookies (credentials: 'include')
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 10000);

    try {
      const response = await fetch(url, {
        ...options,
        credentials: 'include', // Send & receive HttpOnly session cookie securely
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          success: false,
          status: response.status,
          message: data.message || `Request failed with HTTP ${response.status}.`,
          errors: data.errors || []
        };
      }
      return { ...data, status: response.status };
    } catch (err) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === 'AbortError';
      return {
        success: false,
        status: 0,
        offline: true,
        message: isTimeout
          ? 'Server request timed out. Please verify the backend is running.'
          : 'Unable to connect to the ScholarTrack backend server (http://localhost:5000). Please start the backend server.'
      };
    }
  }

  // --- HEALTH & META ---
  getHealth() {
    return this.request('/health');
  }

  getStatesList() {
    return this.request('/meta/states');
  }

  // --- AUTHENTICATION (HttpOnly Cookie Session) ---
  register(payload) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  }

  login(email, password) {
    return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  }

  logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  getMe() {
    return this.request('/auth/me');
  }

  // --- SCHOLARSHIPS ---
  getScholarships(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.append(k, String(v).trim());
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/scholarships${suffix}`);
  }

  getScholarshipStats() {
    return this.request('/scholarships/stats');
  }

  getScholarshipById(id) {
    return this.request(`/scholarships/${encodeURIComponent(id)}`);
  }

  createScholarship(payload) {
    return this.request('/scholarships', { method: 'POST', body: JSON.stringify(payload) });
  }

  updateScholarship(id, payload) {
    return this.request(`/scholarships/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  deleteScholarship(id) {
    return this.request(`/scholarships/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  // --- ELIGIBILITY ---
  checkEligibility(student, scholarshipId = null) {
    const body = scholarshipId ? { student, scholarshipId } : { student };
    return this.request('/eligibility/check', { method: 'POST', body: JSON.stringify(body) });
  }

  getEligibilityHistory() {
    return this.request('/eligibility/history');
  }

  // --- SAVED SCHOLARSHIPS ---
  getSavedScholarships() {
    return this.request('/saved-scholarships');
  }

  saveScholarship(scholarshipId, notes = '') {
    return this.request('/saved-scholarships', {
      method: 'POST',
      body: JSON.stringify({ scholarshipId, notes })
    });
  }

  removeSavedScholarship(id) {
    return this.request(`/saved-scholarships/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  // --- APPLICATIONS ---
  getApplications() {
    return this.request('/applications');
  }

  getApplicationById(id) {
    return this.request(`/applications/${encodeURIComponent(id)}`);
  }

  createApplication(payload) {
    return this.request('/applications', { method: 'POST', body: JSON.stringify(payload) });
  }

  updateApplication(id, payload) {
    return this.request(`/applications/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  deleteApplication(id) {
    return this.request(`/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  // --- USER PROFILE & DASHBOARD ---
  getProfile() {
    return this.request('/users/profile');
  }

  updateProfile(payload) {
    return this.request('/users/profile', { method: 'PUT', body: JSON.stringify(payload) });
  }

  getDashboardSummary() {
    return this.request('/users/dashboard');
  }

  // --- DOCUMENTS ---
  getDocuments() {
    return this.request('/documents');
  }

  getMyDocumentChecklist() {
    return this.request('/documents/checklist');
  }

  updateDocumentChecklist(payload) {
    return this.request('/documents/checklist', { method: 'PUT', body: JSON.stringify(payload) });
  }

  // --- NOTIFICATIONS ---
  getNotifications() {
    return this.request('/notifications');
  }

  markNotificationRead(id) {
    return this.request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' });
  }

  markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PUT' });
  }

  // --- OFFICIAL DATA SOURCES ---
  getSources(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/sources${qs ? '?' + qs : ''}`);
  }

  updateSource(id, payload) {
    return this.request(`/sources/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  triggerSourceReview() {
    return this.request('/sources/review', { method: 'POST' });
  }

  // --- CONTACT ---
  submitContact(payload) {
    return this.request('/contact', { method: 'POST', body: JSON.stringify(payload) });
  }

  // --- ADMIN ---
  getAdminOverview() {
    return this.request('/admin/overview');
  }

  getAdminUsers() {
    return this.request('/admin/users');
  }

  updateAdminUser(id, payload) {
    return this.request(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  getAdminMessages() {
    return this.request('/admin/messages');
  }

  updateAdminMessageStatus(id, status) {
    return this.request(`/admin/messages/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }
}

window.apiClient = new ScholarTrackApiClient();
