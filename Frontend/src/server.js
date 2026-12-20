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
  experience: import.meta.env.VITE_EXPERIENCE_URL || 'http://localhost:9005',
  booking: import.meta.env.VITE_BOOKING_URL || 'http://localhost:9004',
  community: import.meta.env.VITE_COMMUNITY_URL || 'http://localhost:9010',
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

export const communityApi = {
  getHub: ({ city, userId } = {}) => {
    const params = new URLSearchParams();
    if (city && city !== 'All') params.set('city', city);
    if (userId) params.set('userId', userId);
    const qs = params.toString();
    return api.get(API_URLS.community, `/api/community/hub${qs ? `?${qs}` : ''}`);
  },
  getClubWorkspace: (slugOrId, userId) => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return api.get(
      API_URLS.community,
      `/api/community/clubs/${encodeURIComponent(slugOrId)}/workspace${qs}`
    );
  },
  getClubs: ({ city, search, userId } = {}) => {
    const params = new URLSearchParams();
    if (city && city !== 'All') params.set('city', city);
    if (search) params.set('search', search);
    if (userId) params.set('userId', userId);
    const qs = params.toString();
    return api.get(API_URLS.community, `/api/community/clubs${qs ? `?${qs}` : ''}`);
  },
  getClubBySlug: (slugOrId, userId) => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return api.get(
      API_URLS.community,
      `/api/community/clubs/slug/${encodeURIComponent(slugOrId)}${qs}`
    );
  },
  checkMembership: (experienceRef, userId) => {
    const params = new URLSearchParams();
    if (experienceRef) params.set('experienceRef', experienceRef);
    if (userId) params.set('userId', userId);
    return api.get(API_URLS.community, `/api/community/clubs/membership-check?${params.toString()}`);
  },
  createClub: (payload, creatorId) => {
    const qs = creatorId ? `?creatorId=${encodeURIComponent(creatorId)}` : '';
    return api.post(API_URLS.community, `/api/community/clubs${qs}`, payload);
  },
  joinClub: (clubId, payload) =>
    api.post(API_URLS.community, `/api/community/clubs/${clubId}/join`, payload),
  leaveClub: (clubId, userId) =>
    api.delete(
      API_URLS.community,
      `/api/community/clubs/${clubId}/leave?userId=${encodeURIComponent(userId)}`
    ),
  toggleFollow: (clubId, userId, userName = '') =>
    api.post(
      API_URLS.community,
      `/api/community/clubs/${clubId}/toggle-follow?userId=${encodeURIComponent(userId)}&userName=${encodeURIComponent(userName)}`
    ),
  getClubMembers: (clubId, status = 'APPROVED') =>
    api.get(
      API_URLS.community,
      `/api/community/clubs/${clubId}/members?status=${encodeURIComponent(status)}`
    ),
  getPendingJoinRequests: () =>
    api.get(API_URLS.community, '/api/community/requests/pending'),
  decideJoinRequest: (membershipId, payload) =>
    api.patch(API_URLS.community, `/api/community/memberships/${membershipId}/decision`, payload),
  updateHostNote: (clubId, hostNote) =>
    api.patch(API_URLS.community, `/api/community/clubs/${clubId}/host-note`, { hostNote }),
  getClubPosts: (clubId, { tag, userId } = {}) => {
    const params = new URLSearchParams();
    if (tag && tag !== 'All') params.set('tag', tag);
    if (userId) params.set('userId', userId);
    const qs = params.toString();
    return api.get(API_URLS.community, `/api/community/clubs/${clubId}/posts${qs ? `?${qs}` : ''}`);
  },
  createPost: (clubId, payload) =>
    api.post(API_URLS.community, `/api/community/clubs/${clubId}/posts`, payload),
  deletePost: (postId, userId) => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return api.delete(API_URLS.community, `/api/community/posts/${postId}${qs}`);
  },
  togglePostLike: (postId, userId) =>
    api.post(
      API_URLS.community,
      `/api/community/posts/${postId}/toggle-like?userId=${encodeURIComponent(userId)}`
    ),
  addReply: (postId, payload) =>
    api.post(API_URLS.community, `/api/community/posts/${postId}/replies`, payload),
  getWeekendRsvps: (clubId, userId) => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return api.get(API_URLS.community, `/api/community/clubs/${clubId}/rsvps${qs}`);
  },
  toggleWeekendRsvp: (clubId, payload) =>
    api.post(API_URLS.community, `/api/community/clubs/${clubId}/rsvp`, payload),
  getPolls: ({ city, clubId, userId } = {}) => {
    const params = new URLSearchParams();
    if (city && city !== 'All') params.set('city', city);
    if (clubId) params.set('clubId', clubId);
    if (userId) params.set('userId', userId);
    const qs = params.toString();
    return api.get(API_URLS.community, `/api/community/polls${qs ? `?${qs}` : ''}`);
  },
  createPoll: (payload) =>
    api.post(API_URLS.community, '/api/community/polls', payload),
  votePoll: (pollId, payload) =>
    api.post(API_URLS.community, `/api/community/polls/${pollId}/vote`, payload),
  deletePoll: (pollId) =>
    api.delete(API_URLS.community, `/api/community/polls/${pollId}`),
};

export default api;