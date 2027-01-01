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
  community: (import.meta.env.VITE_COMMUNITY_URL || 'http://localhost:9010').replace(/\/+$/, ''),
};

export const paymentApi = {
  createOrder: ({ amount, receipt }) =>
    api.post(API_URLS.payment, '/api/razorpay/create-order', { amount, receipt }, {
      fallbackError: 'Failed to create Razorpay order.',
      offlineMessage: 'Unable to reach payments right now. Please try again.',
    }),

  verifyPayment: (payload) =>
    api.post(API_URLS.payment, '/api/razorpay/verify-payment', payload, {
      fallbackError: 'Payment verification failed.',
      offlineMessage: 'Unable to reach payments right now. Please try again.',
    }),

  requestRefund: (paymentId, payload) =>
    api.post(API_URLS.payment, `/refund/${paymentId}`, payload, {
      fallbackError: 'Failed to request refund.',
      offlineMessage: 'Unable to reach payments right now. Please try again.',
    }),

  getRefundByPaymentId: (paymentId) =>
    api.get(API_URLS.payment, `/refund/payment/${paymentId}`, {
      fallbackError: 'Failed to load refund status.',
      offlineMessage: 'Unable to reach payments right now. Please try again.',
    }),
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
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  registerOtp: (payload) =>
    api.post(API_URLS.identity, '/auth/register/otp', payload, {
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  loginOtp: (payload) =>
    api.post(API_URLS.identity, '/auth/login/otp', payload, {
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  googleOAuth: (payload) =>
    api.post(API_URLS.identity, '/auth/oauth/google', payload, {
      fallbackError: 'Google authentication failed.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  verifyContact: (payload, token) =>
    api.post(API_URLS.identity, '/auth/contact/verify', payload, {
      token,
      fallbackError: 'Verification failed.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
};

export const userApi = {
  update: (userId, payload, token) =>
    api.put(API_URLS.identity, `/user/${userId}`, payload, {
      token,
      fallbackError: 'Failed to update profile.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  deactivate: (userId, token) =>
    api.delete(API_URLS.identity, `/user/${userId}`, {
      token,
      fallbackError: 'Failed to deactivate account.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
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
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  update: (userId, savedGuestId, payload, token) =>
    api.put(API_URLS.identity, `/user/${userId}/guests/${savedGuestId}`, payload, {
      token,
      fallbackError: 'Failed to update guest.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
  remove: (userId, savedGuestId, token) =>
    api.delete(API_URLS.identity, `/user/${userId}/guests/${savedGuestId}`, {
      token,
      fallbackError: 'Failed to remove guest.',
      offlineMessage: 'Unable to reach our sign-in service right now. Please try again.',
    }),
};

export const organizerApi = {
  getAll: (token) =>
    api.get(API_URLS.organizer, '/organizer', {
      token,
      fallbackError: 'Failed to load organizers.',
    }),
  getByUserId: (userId, token) =>
    api.get(API_URLS.organizer, `/organizer/user/${userId}`, {
      token,
      fallbackError: 'Failed to load host profile.',
    }),
  create: (payload, token) =>
    api.post(API_URLS.organizer, '/organizer', payload, {
      token,
      fallbackError: 'Failed to create host profile.',
      offlineMessage: 'Unable to reach host services right now. Please try again.',
    }),
  update: (organizerId, payload, token) =>
    api.put(API_URLS.organizer, `/organizer/${organizerId}`, payload, {
      token,
      fallbackError: 'Failed to update host profile.',
      offlineMessage: 'Unable to reach host services right now. Please try again.',
    }),
  getBankAccounts: (organizerId, token) =>
    api.get(API_URLS.organizer, `/bankaccount/organizer/${organizerId}`, {
      token,
      fallbackError: 'Failed to load bank accounts.',
    }),
  addBankAccount: (payload, token) =>
    api.post(API_URLS.organizer, '/bankaccount', payload, {
      token,
      fallbackError: 'Host profile created, but bank account setup failed.',
      offlineMessage: 'Unable to reach host services right now. Please try again.',
    }),
  makePrimaryBankAccount: (bankAccountId, token) =>
    api.patch(API_URLS.organizer, `/bankaccount/${bankAccountId}/primary`, undefined, {
      token,
      fallbackError: 'Failed to update primary bank account.',
    }),
  deleteBankAccount: (bankAccountId, token) =>
    api.delete(API_URLS.organizer, `/bankaccount/${bankAccountId}`, {
      token,
      fallbackError: 'Failed to remove bank account.',
    }),
  getDocuments: (organizerId, token) =>
    api.get(API_URLS.organizer, `/document/organizer/${organizerId}`, {
      token,
      fallbackError: 'Failed to load verification documents.',
    }),
  addDocument: (payload, token) =>
    api.post(API_URLS.organizer, '/document', payload, {
      token,
      fallbackError: 'Host profile created, but KYC document submission failed.',
      offlineMessage: 'Unable to reach host services right now. Please try again.',
    }),
  reUploadDocument: (documentId, payload, token) =>
    api.put(API_URLS.organizer, `/document/${documentId}`, payload, {
      token,
      fallbackError: 'Failed to re-upload document.',
      offlineMessage: 'Unable to reach host services right now. Please try again.',
    }),
};

export const venueApi = {
  getById: (venueId, token) =>
    api.get(API_URLS.venue, `/venue/${venueId}`, {
      token,
      fallbackError: 'Failed to load venue.',
    }),
  getAll: (token) =>
    api.get(API_URLS.venue, '/venue', {
      token,
      fallbackError: 'Failed to load venues.',
    }),
  getByOrganizerId: (organizerId, token) =>
    api.get(API_URLS.venue, `/venue/organizer/${organizerId}`, {
      token,
      fallbackError: 'Failed to load host venues.',
      offlineMessage: 'Unable to reach venue services right now. Please try again.',
    }),
  create: (payload, token) =>
    api.post(API_URLS.venue, '/venue', payload, {
      token,
      fallbackError: 'Failed to create venue.',
      offlineMessage: 'Unable to reach venue services right now. Please try again.',
    }),
  update: (venueId, payload, token) =>
    api.put(API_URLS.venue, `/venue/${venueId}`, payload, {
      token,
      fallbackError: 'Failed to update venue.',
      offlineMessage: 'Unable to reach venue services right now. Please try again.',
    }),
  changeStatus: (venueId, venueStatus, token) =>
    api.patch(API_URLS.venue, `/venue/${venueId}/status`, { venueStatus }, {
      token,
      fallbackError: 'Failed to update venue status.',
      offlineMessage: 'Unable to reach venue services right now. Please try again.',
    }),
  delete: (venueId, token) =>
    api.delete(API_URLS.venue, `/venue/${venueId}`, {
      token,
      fallbackError: 'Failed to delete venue.',
      offlineMessage: 'Unable to reach venue services right now. Please try again.',
    }),
};

export const venueImageApi = {
  getByVenueId: (venueId, token) =>
    api.get(API_URLS.venue, `/venue-image/venue/${venueId}`, {
      token,
      fallbackError: 'Failed to load venue photos.',
    }),
  create: (payload, token) =>
    api.post(API_URLS.venue, '/venue-image', payload, {
      token,
      fallbackError: 'Failed to save venue photo.',
    }),
  makePrimary: (imageId, token) =>
    api.patch(API_URLS.venue, `/venue-image/${imageId}/primary`, undefined, {
      token,
      fallbackError: 'Failed to update primary venue photo.',
    }),
  delete: (imageId, token) =>
    api.delete(API_URLS.venue, `/venue-image/${imageId}`, {
      token,
      fallbackError: 'Failed to remove venue photo.',
    }),
};

export const experienceApi = {
  getAll: () => api.get(API_URLS.experience, '/api/experiences'),
  getByOrganizerId: (organizerId) =>
    api.get(API_URLS.experience, `/api/experiences/organizer/${organizerId}`),
  getById: (experienceId) => api.get(API_URLS.experience, `/api/experiences/${experienceId}`),
  create: (payload) => api.post(API_URLS.experience, '/api/experiences', payload),
  update: (experienceId, payload) =>
    api.put(API_URLS.experience, `/api/experiences/${experienceId}`, payload),
  delete: (experienceId) => api.delete(API_URLS.experience, `/api/experiences/${experienceId}`),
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
  getBySessionId: (sessionId) =>
    api.get(API_URLS.booking, `/api/bookings/session/${sessionId}`),
  getSessionInsights: (sessionId) =>
    api.get(API_URLS.booking, `/api/bookings/session/${sessionId}/insights`),
  create: (payload) => api.post(API_URLS.booking, '/api/bookings', payload),
  update: (bookingId, payload) =>
    api.put(API_URLS.booking, `/api/bookings/${bookingId}`, payload),
  cancel: (bookingId) => api.delete(API_URLS.booking, `/api/bookings/${bookingId}`),
  cancelPartial: (bookingId, cancelCount) =>
    api.post(API_URLS.booking, `/api/bookings/${bookingId}/cancel?cancelCount=${cancelCount}`),
};

export const checkInApi = {
  getAll: () => api.get(API_URLS.booking, '/api/check-ins'),
  getByBookingId: (bookingId) =>
    api.get(API_URLS.booking, `/api/check-ins/booking/${bookingId}`),
  markCheckIn: (payload) => api.post(API_URLS.booking, '/api/check-ins', payload),
  scan: (payload) => api.post(API_URLS.booking, '/api/check-ins/scan', payload),
  createShareLink: (payload) =>
    api.post(API_URLS.booking, '/api/check-ins/share', payload),
  verifyShareLink: (shareToken, pin) =>
    api.post(API_URLS.booking, `/api/check-ins/share/${shareToken}/verify`, { pin }),
  scanWithShareLink: (shareToken, payload) =>
    api.post(API_URLS.booking, `/api/check-ins/share/${shareToken}/scan`, payload),
};

export const ticketApi = {
  getByBookingId: (bookingId) =>
    api.get(API_URLS.booking, `/api/tickets/${bookingId}`),
  getQrUrl: (bookingId) =>
    `${API_URLS.booking}/api/tickets/${bookingId}/qr`,
  verify: (payload) =>
    api.post(API_URLS.booking, '/api/tickets/verify', payload),
  checkIn: (payload) =>
    api.post(API_URLS.booking, '/api/tickets/check-in', payload),
};

export const waitlistApi = {
  getMyWaitlist: (sessionId, userId) =>
    api.get(API_URLS.booking, `/api/waitlist/session/${sessionId}/user/${userId}`),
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
