import {
  experienceApi,
  categoryApi,
  sessionApi,
  bookingApi,
} from '../server';
import { EXPERIENCES, CATEGORIES } from '../data/mockData';

const EXP_META_STORAGE_KEY = 'weekend_experience_meta_v1';
const USER_UUID_STORAGE_KEY = 'weekend_user_uuid_map_v1';

const DEFAULT_HOST_UUID = '11111111-1111-4111-8111-111111111111';
const DEFAULT_GUEST_UUID = '22222222-2222-4222-8222-222222222222';
const DEFAULT_VENUE_UUID = '33333333-3333-4333-8333-333333333333';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Maps local string IDs (e.g. 'user-101', 'host-1') to stable valid UUIDs
 * so Spring Boot endpoints requiring UUIDs never reject them.
 */
export function toBackendUuid(rawId, role = 'USER') {
  if (isUuid(rawId)) return rawId.trim();

  const key = String(rawId || (role === 'HOST' ? 'host-1' : 'user-101'));
  if (key === 'host-1') return DEFAULT_HOST_UUID;
  if (key === 'user-101') return DEFAULT_GUEST_UUID;

  if (typeof window !== 'undefined') {
    try {
      const rawMap = window.localStorage.getItem(USER_UUID_STORAGE_KEY);
      const map = rawMap ? JSON.parse(rawMap) : {};
      if (map[key] && isUuid(map[key])) return map[key];
      const nextUuid = generateUuid();
      map[key] = nextUuid;
      window.localStorage.setItem(USER_UUID_STORAGE_KEY, JSON.stringify(map));
      return nextUuid;
    } catch {
      // ignore storage errors
    }
  }

  return role === 'HOST' ? DEFAULT_HOST_UUID : DEFAULT_GUEST_UUID;
}

export function isNetworkOfflineError(err) {
  if (!err) return false;
  if (err.name === 'TypeError') return true;
  const msg = String(err.message || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('network request failed')
  );
}

export function getExperienceMetaMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(EXP_META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveExperienceMeta(experienceId, meta) {
  if (typeof window === 'undefined' || !experienceId) return;
  try {
    const map = getExperienceMetaMap();
    map[experienceId] = { ...(map[experienceId] || {}), ...meta };
    window.localStorage.setItem(EXP_META_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseLocalDateTime(dtValue) {
  if (!dtValue) return null;
  if (Array.isArray(dtValue)) {
    const [y, m, d, hh = 0, mm = 0] = dtValue;
    return new Date(y, (m || 1) - 1, d || 1, hh, mm, 0);
  }
  const parsed = new Date(dtValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateHeading(dateObj) {
  if (!dateObj) return 'Upcoming Weekend';
  return `${WEEKDAYS_FULL[dateObj.getDay()]}, ${pad2(dateObj.getDate())} ${MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

function formatTime12hFromDate(dateObj) {
  if (!dateObj) return '06:00 PM';
  const hhRaw = dateObj.getHours();
  const mm = dateObj.getMinutes();
  const period = hhRaw >= 12 ? 'PM' : 'AM';
  const hh12 = hhRaw % 12 === 0 ? 12 : hhRaw % 12;
  return `${pad2(hh12)}:${pad2(mm)} ${period}`;
}

export function mapSessionStatusToUi(backendStatus, availableSeats) {
  if (backendStatus === 'CANCELLED' || backendStatus === 'COMPLETED') {
    return 'CLOSED';
  }
  if (backendStatus === 'FULL' || (typeof availableSeats === 'number' && availableSeats <= 0)) {
    return 'SOLD_OUT';
  }
  return 'OPEN';
}

export function mapUiStatusToBackend(uiStatus) {
  if (uiStatus === 'CLOSED') return 'CANCELLED';
  if (uiStatus === 'SOLD_OUT') return 'FULL';
  return 'OPEN';
}

export function mapSessionFromBackend(sess) {
  if (!sess) return null;
  const startDt = parseLocalDateTime(sess.startDateTime);
  const endDt = parseLocalDateTime(sess.endDateTime);
  const totalCapacity = Number(sess.capacity) || 12;
  const availableSpots =
    typeof sess.availableSeats === 'number' ? sess.availableSeats : totalCapacity;
  const registeredCount = Math.max(0, totalCapacity - availableSpots);

  return {
    id: sess.sessionId || sess.id,
    experienceId: sess.experienceId,
    date: formatDateHeading(startDt),
    startTime: formatTime12hFromDate(startDt),
    endTime: formatTime12hFromDate(endDt),
    startDateTime: sess.startDateTime,
    endDateTime: sess.endDateTime,
    availableSpots,
    totalCapacity,
    registeredCount,
    price: sess.price !== undefined && sess.price !== null ? Number(sess.price) : undefined,
    status: mapSessionStatusToUi(sess.status, availableSpots),
    waitlistEnabled: true,
    isBackend: true,
  };
}

function guessCategorySlug(categoryName = '') {
  const lower = String(categoryName).toLowerCase();
  const matched = CATEGORIES.find(
    (c) =>
      c.id !== 'all' &&
      (c.name.toLowerCase() === lower || lower.includes(c.id))
  );
  return matched ? matched.id : 'outdoors';
}

export function mapExperienceFromBackend(expResp, sessions = [], savedMeta = {}) {
  const id = expResp.experienceId || expResp.id;
  const categoryName = expResp.categoryName || savedMeta.categoryLabel || 'Weekend Experience';
  const categorySlug = savedMeta.category || guessCategorySlug(categoryName);
  const firstSessionPrice = sessions.find((s) => typeof s.price === 'number')?.price;

  return {
    id,
    organizerId: expResp.organizerId,
    categoryId: expResp.categoryId,
    venueId: expResp.venueId,
    title: expResp.title || 'Untitled Weekend Experience',
    tagline: savedMeta.tagline || expResp.description || expResp.title || '',
    category: categorySlug,
    categoryLabel: categoryName,
    rating: savedMeta.rating || 4.9,
    reviewCount: savedMeta.reviewCount || 1,
    price: savedMeta.price || firstSessionPrice || 799,
    duration: savedMeta.duration || '3.0 Hours',
    groupSize: savedMeta.groupSize || `Max ${sessions[0]?.totalCapacity || 12} people`,
    difficulty: savedMeta.difficulty || 'All Levels',
    visibility: expResp.visibility || savedMeta.visibility || 'PUBLIC',
    approvalStatus: expResp.approvalStatus || 'APPROVED',
    status: expResp.status || 'PUBLISHED',
    urgencyBadge: savedMeta.urgencyBadge || 'Pull up solo',
    vibeTags: savedMeta.vibeTags || ['Solo-friendly', 'Zero gatekeeping', 'Small circle'],
    location: savedMeta.location || {
      venueName: 'Weekend Partner Venue',
      address: 'Pune',
      city: 'Pune',
      coordinates: { lat: 18.5284, lng: 73.8188 },
      amenities: ['Verified Host', 'Small Cohort (8–14)', 'All Materials Included'],
    },
    host: savedMeta.host || {
      id: expResp.organizerId || DEFAULT_HOST_UUID,
      name: 'Verified Local Host',
      title: 'Weekend Founding Host',
      avatar: '/media/host-community.jpg',
      bio: 'Local creator hosting curated small-group weekend experiences.',
      isVerified: true,
      badge: 'Verified Host',
    },
    images:
      savedMeta.images && savedMeta.images.length > 0
        ? expResp.coverImage && !savedMeta.images.includes(expResp.coverImage)
          ? [expResp.coverImage, ...savedMeta.images]
          : savedMeta.images
        : expResp.coverImage
          ? [expResp.coverImage]
          : ['/media/exp-trek.jpg'],
    sessions: sessions.length > 0 ? sessions : savedMeta.sessions || [],
    description: expResp.description || savedMeta.description || '',
    itinerary: savedMeta.itinerary || [],
    requirements: savedMeta.requirements || [
      'Comfortable attire',
      'Arrive 10 minutes before session start',
    ],
    reviews: savedMeta.reviews || [],
    isBackend: true,
  };
}

export async function resolveBackendCategoryId(categorySlug, categoryLabel) {
  const existing = await categoryApi.getAll();
  const list = Array.isArray(existing) ? existing : [];

  const targetName = (categoryLabel || categorySlug || 'Weekend Experience').trim();
  const match = list.find(
    (cat) =>
      String(cat.name || '').toLowerCase() === targetName.toLowerCase() ||
      String(cat.icon || '').toLowerCase() === String(categorySlug || '').toLowerCase()
  );

  if (match?.categoryId) {
    return match.categoryId;
  }

  const created = await categoryApi.create({
    name: targetName,
    icon: categorySlug || 'sparkles',
  });
  return created.categoryId;
}

export function getDefaultVenueUuid() {
  return DEFAULT_VENUE_UUID;
}

export async function loadLiveExperiences() {
  const [expListRaw, sessListRaw] = await Promise.all([
    experienceApi.getAll(),
    sessionApi.getAll().catch(() => []),
  ]);

  const expList = Array.isArray(expListRaw) ? expListRaw : [];
  const sessList = Array.isArray(sessListRaw) ? sessListRaw : [];
  const metaMap = getExperienceMetaMap();

  const mockByTitle = new Map(
    EXPERIENCES.map((m) => [String(m.title || '').trim().toLowerCase(), m])
  );

  const sessionsByExpId = new Map();
  sessList.forEach((rawSess) => {
    const mapped = mapSessionFromBackend(rawSess);
    if (!mapped?.experienceId) return;
    const prev = sessionsByExpId.get(mapped.experienceId) || [];
    prev.push(mapped);
    sessionsByExpId.set(mapped.experienceId, prev);
  });

  const backendExperiences = expList.map((rawExp) => {
    const id = rawExp.experienceId || rawExp.id;
    const titleKey = String(rawExp.title || '').trim().toLowerCase();
    const mockTemplate = mockByTitle.get(titleKey) || {};
    const mergedMeta = {
      ...mockTemplate,
      ...(metaMap[id] || {}),
    };
    const sessions = sessionsByExpId.get(id) || [];
    return mapExperienceFromBackend(rawExp, sessions, mergedMeta);
  });

  const seenIds = new Set(backendExperiences.map((e) => e.id));
  const seenTitles = new Set(
    backendExperiences.map((e) => String(e.title || '').trim().toLowerCase())
  );

  const merged = [
    ...backendExperiences,
    ...EXPERIENCES.filter(
      (mockExp) =>
        !seenIds.has(mockExp.id) &&
        !seenTitles.has(String(mockExp.title || '').trim().toLowerCase())
    ),
  ];

  return merged;
}

export function mapBookingToPass(
  bookingResp,
  experiences = [],
  userName = 'Guest'
) {
  const matchingExp = experiences.find((exp) =>
    (exp.sessions || []).some((s) => s.id === bookingResp.sessionId)
  );
  const matchingSess = matchingExp?.sessions?.find(
    (s) => s.id === bookingResp.sessionId
  );

  const seatMatch = String(bookingResp.seatNumber || '').match(/(\d+)/);
  const guestCount =
    typeof bookingResp.guestCount === 'number' && bookingResp.guestCount > 0
      ? bookingResp.guestCount
      : seatMatch
        ? Math.max(1, parseInt(seatMatch[1], 10))
        : 1;
  const shortId = String(bookingResp.bookingId || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();

  const status = String(bookingResp.bookingStatus || 'CONFIRMED').toUpperCase();
  const isArchived = status === 'CANCELLED' || status === 'EXPIRED';

  return {
    bookingId: bookingResp.bookingId,
    sessionId: bookingResp.sessionId,
    userId: bookingResp.userId,
    paymentId: bookingResp.paymentId,
    bookingStatus: status,
    code: `WKD-${shortId || 'PASS'}`,
    experienceId: matchingExp?.id || null,
    experienceTitle: matchingExp?.title || 'Weekend Cohort Pass',
    coverImage: matchingExp?.images?.[0] || '/media/exp-boardgames.jpg',
    date: matchingSess?.date || 'Scheduled Weekend',
    time: matchingSess
      ? `${matchingSess.startTime} – ${matchingSess.endTime}`
      : 'Check booking details',
    venue: matchingExp?.location
      ? `${matchingExp.location.venueName}, ${matchingExp.location.city}`
      : 'Pune Weekend Venue',
    guestCount,
    coGuests: Array.isArray(bookingResp.coGuests) ? bookingResp.coGuests : [],
    attendeeName: userName,
    totalPaid:
      bookingResp.amount !== undefined && bookingResp.amount !== null
        ? Number(bookingResp.amount)
        : undefined,
    bookedAt: bookingResp.bookedAt || bookingResp.createdAt,
    expireAt: bookingResp.expireAt || null,
    cancelAt: bookingResp.cancelAt || null,
    isPast: isArchived,
    isBackend: true,
  };
}

export async function fetchUserPassesFromBackend(userId, experiences = [], userName = 'Guest') {
  const backendUserId = toBackendUuid(userId, 'USER');
  const bookings = await bookingApi.getByUserId(backendUserId);
  const list = Array.isArray(bookings) ? bookings : [];
  return list.map((b) => mapBookingToPass(b, experiences, userName));
}
