/**
 * Shared API client and Spring Boot microservice base URLs for the Weekend frontend.
 * All pages/services should import from this file instead of creating separate API clients.
 */

export const API_URLS = {
  identity: import.meta.env.VITE_IDENTITY_URL || 'http://localhost:9001',
  organizer: import.meta.env.VITE_ORGANIZER_URL || 'http://localhost:9002',
  venue: import.meta.env.VITE_VENUE_URL || 'http://localhost:9003',
  payment: import.meta.env.VITE_PAYMENT_URL || 'http://localhost:9006',
  notification: import.meta.env.VITE_NOTIFICATION_URL || 'http://localhost:9007',
  search: import.meta.env.VITE_SEARCH_URL || 'http://localhost:9008',
  analytics: import.meta.env.VITE_ANALYTICS_URL || 'http://localhost:9009',
  experience: import.meta.env.VITE_EXPERIENCE_URL || 'http://localhost:9081',
  booking: import.meta.env.VITE_BOOKING_URL || 'http://localhost:9082',
};

function getAuthToken() {
  return localStorage.getItem('weekend_token') || localStorage.getItem('token');
}

export async function request(baseUrl, endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
  });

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
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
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

export default api;
