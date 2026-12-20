/**
 * Shared API client and Spring Boot microservice base URLs for the Weekend frontend.
 * All pages/services should import from this file instead of creating separate API clients.
 */

export const API_URLS = {
  identity: (import.meta.env.VITE_IDENTITY_URL || 'http://localhost:9001').replace(/\/+$/, ''),
  organizer: (import.meta.env.VITE_ORGANIZER_URL || 'http://localhost:9002').replace(/\/+$/, ''),
  venue: (import.meta.env.VITE_VENUE_URL || 'http://localhost:9003').replace(/\/+$/, ''),
  booking: (import.meta.env.VITE_BOOKING_URL || 'http://localhost:9004').replace(/\/+$/, ''),
  experience: (import.meta.env.VITE_EXPERIENCE_URL || 'http://localhost:9005').replace(/\/+$/, ''),
  payment: (import.meta.env.VITE_PAYMENT_URL || 'http://localhost:9006').replace(/\/+$/, ''),
  notification: (import.meta.env.VITE_NOTIFICATION_URL || 'http://localhost:9007').replace(/\/+$/, ''),
  search: (import.meta.env.VITE_SEARCH_URL || 'http://localhost:9008').replace(/\/+$/, ''),
  analytics: (import.meta.env.VITE_ANALYTICS_URL || 'http://localhost:9009').replace(/\/+$/, ''),
};

function getAuthToken() {
  const direct = localStorage.getItem('weekend_token') || localStorage.getItem('token');
  if (direct) return direct;
  try {
    const rawUser = localStorage.getItem('weekend_auth_user');
    if (rawUser && rawUser !== 'null') {
      return JSON.parse(rawUser)?.token || null;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export async function request(baseUrl, endpoint, options = {}) {
  const token = options.token ?? getAuthToken();
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(options.offlineMessage || 'Unable to reach backend service.');
    }
    throw err;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    let message = options.fallbackError || `Request failed with status ${response.status}`;
    if (typeof data === 'string' && data.trim()) {
      message = data.trim();
    } else if (data && typeof data === 'object') {
      if (data.message) {
        message = data.message;
      } else if (data.error) {
        message = data.error;
      } else if (data.errors && typeof data.errors === 'object') {
        const firstErr = Object.values(data.errors)[0];
        if (firstErr) message = String(firstErr);
      }
    }
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  get: (baseUrl, endpoint, options = {}) =>
    request(baseUrl, endpoint, { ...options, method: 'GET' }),

  post: (baseUrl, endpoint, body, options = {}) =>
    request(baseUrl, endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: (baseUrl, endpoint, body, options = {}) =>
    request(baseUrl, endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  patch: (baseUrl, endpoint, body, options = {}) =>
    request(baseUrl, endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: (baseUrl, endpoint, options = {}) =>
    request(baseUrl, endpoint, { ...options, method: 'DELETE' }),
};

export const authApi = {
  sendOtp: (payload) =>
    api.post(API_URLS.identity, '/auth/otp/send', payload, {
      fallbackError: 'Failed to send verification code.',
      offlineMessage: 'Unable to reach identity-service. Please make sure it is running on port 9001.',
    }),
  registerOtp: (payload) =>
    api.post(API_URLS.identity, '/auth/register/otp', payload, {
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach identity-service. Please make sure it is running on port 9001.',
    }),
  loginOtp: (payload) =>
    api.post(API_URLS.identity, '/auth/login/otp', payload, {
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach identity-service. Please make sure it is running on port 9001.',
    }),
  googleOAuth: (payload) =>
    api.post(API_URLS.identity, '/auth/oauth/google', payload, {
      fallbackError: 'Google authentication failed.',
      offlineMessage: 'Unable to reach identity-service. Please make sure it is running on port 9001.',
    }),
  verifyContact: (payload, token) =>
    api.post(API_URLS.identity, '/auth/contact/verify', payload, {
      token,
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
};

export const userApi = {
  update: (userId, payload, token) =>
    api.put(API_URLS.identity, `/user/${userId}`, payload, {
      token,
      fallbackError: 'Failed to update profile.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
  deactivate: (userId, token) =>
    api.delete(API_URLS.identity, `/user/${userId}`, {
      token,
      fallbackError: 'Failed to deactivate account.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
};

export const savedGuestApi = {
  listByUser: (userId, token) =>
    api.get(API_URLS.identity, `/user/${userId}/guests`, {
      token,
      fallbackError: 'Failed to load saved guests.',
    }),
  create: (userId, payload, token) =>
    api.post(API_URLS.identity, `/user/${userId}/guests`, payload, {
      token,
      fallbackError: 'Failed to save guest.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
  update: (userId, savedGuestId, payload, token) =>
    api.put(API_URLS.identity, `/user/${userId}/guests/${savedGuestId}`, payload, {
      token,
      fallbackError: 'Failed to update guest.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
  remove: (userId, savedGuestId, token) =>
    api.delete(API_URLS.identity, `/user/${userId}/guests/${savedGuestId}`, {
      token,
      fallbackError: 'Failed to remove guest.',
      offlineMessage: 'Unable to reach identity-service on port 9001.',
    }),
};

export const organizerApi = {
  create: (payload, token) =>
    api.post(API_URLS.organizer, '/organizer', payload, {
      token,
      fallbackError: 'Failed to create organizer profile.',
      offlineMessage: 'Unable to reach organizer-service. Please make sure it is running on port 9002.',
    }),
  addBankAccount: (payload, token) =>
    api.post(API_URLS.organizer, '/bankaccount', payload, {
      token,
      fallbackError: 'Organizer created, but bank account setup failed.',
      offlineMessage: 'Unable to reach organizer-service on port 9002.',
    }),
  addDocument: (payload, token) =>
    api.post(API_URLS.organizer, '/document', payload, {
      token,
      fallbackError: 'Organizer created, but KYC document submission failed.',
      offlineMessage: 'Unable to reach organizer-service on port 9002.',
    }),
};

export const experienceApi = {
  getAll: () => api.get(API_URLS.experience, '/api/experiences'),
  getById: (experienceId) => api.get(API_URLS.experience, `/api/experiences/${experienceId}`),
  create: (payload) => api.post(API_URLS.experience, '/api/experiences', payload),
  update: (experienceId, payload) =>
    api.put(API_URLS.experience, `/api/experiences/${experienceId}`, payload),
  delete: (experienceId) => api.delete(API_URLS.experience, `/api/experiences/${experienceId}`),
};

export const categoryApi = {
  getAll: () => api.get(API_URLS.experience, '/api/categories'),
  getById: (categoryId) => api.get(API_URLS.experience, `/api/categories/${categoryId}`),
  create: (payload) => api.post(API_URLS.experience, '/api/categories', payload),
  update: (categoryId, payload) =>
    api.put(API_URLS.experience, `/api/categories/${categoryId}`, payload),
  delete: (categoryId) => api.delete(API_URLS.experience, `/api/categories/${categoryId}`),
};

export const sessionApi = {
  getAll: () => api.get(API_URLS.experience, '/api/sessions'),
  getById: (sessionId) => api.get(API_URLS.experience, `/api/sessions/${sessionId}`),
  getByExperienceId: (experienceId) =>
    api.get(API_URLS.experience, `/api/sessions/experience/${experienceId}`),
  create: (payload) => api.post(API_URLS.experience, '/api/sessions', payload),
  update: (sessionId, payload) =>
    api.put(API_URLS.experience, `/api/sessions/${sessionId}`, payload),
  delete: (sessionId) => api.delete(API_URLS.experience, `/api/sessions/${sessionId}`),
};

export const bookingApi = {
  getAll: () => api.get(API_URLS.booking, '/api/bookings'),
  getById: (bookingId) => api.get(API_URLS.booking, `/api/bookings/${bookingId}`),
  getByUserId: (userId) => api.get(API_URLS.booking, `/api/bookings/user/${userId}`),
  create: (payload) => api.post(API_URLS.booking, '/api/bookings', payload),
  update: (bookingId, payload) =>
    api.put(API_URLS.booking, `/api/bookings/${bookingId}`, payload),
  cancel: (bookingId) => api.delete(API_URLS.booking, `/api/bookings/${bookingId}`),
};

export const checkInApi = {
  getAll: () => api.get(API_URLS.booking, '/api/check-ins'),
  getByBookingId: (bookingId) =>
    api.get(API_URLS.booking, `/api/check-ins/booking/${bookingId}`),
  markCheckIn: (payload) => api.post(API_URLS.booking, '/api/check-ins', payload),
};

export const waitlistApi = {
  getBySession: (sessionId) =>
    api.get(API_URLS.booking, `/api/waitlist/session/${sessionId}`),
  join: (payload) => api.post(API_URLS.booking, '/api/waitlist', payload),
  remove: (waitlistId) => api.delete(API_URLS.booking, `/api/waitlist/${waitlistId}`),
};

export default api;
