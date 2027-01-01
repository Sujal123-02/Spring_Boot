import {
  experienceApi,
  sessionApi,
  bookingApi,
  venueApi,
  organizerApi,
} from '../server';
import { CATEGORIES } from '../constants/categories';

const EXP_META_STORAGE_KEY = 'weekend_experience_meta_v1';
const USER_UUID_STORAGE_KEY = 'weekend_user_uuid_map_v1';
const LIVE_EXP_CACHE_KEY = 'weekend_live_experiences_cache_v2';
const LIVE_EXP_CACHE_TTL_MS = 5 * 60 * 1000;

export function getCachedLiveExperiences() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(LIVE_EXP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.data) || parsed.data.length === 0) return null;
    if (Date.now() - (parsed.savedAt || 0) > LIVE_EXP_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function saveCachedLiveExperiences(list) {
  if (typeof window === 'undefined' || !Array.isArray(list)) return;
  if (!list.some((item) => item?.isBackend && isUuid(item?.id))) return;
  try {
    window.sessionStorage.setItem(
      LIVE_EXP_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data: list })
    );
  } catch {
    // ignore storage quota errors
  }
}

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
 * Returns a valid trimmed backend UUID only.
 * Never fabricates fake placeholder UUIDs (like 22222222-...) that cause 404 upstream errors.
 */
export function toBackendUuid(rawId) {
  if (isUuid(rawId)) return rawId.trim();
  return null;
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

export const VIBE_TAG_OPTIONS = [
  { enumValue: 'PULL_UP_SOLO', label: 'Pull up solo' },
  { enumValue: 'ZERO_GATEKEEPING', label: 'Zero gatekeeping' },
  { enumValue: 'BEGINNER_SAFE', label: 'Beginner safe' },
  { enumValue: 'SMALL_CIRCLE', label: 'Small intimate circle' },
  { enumValue: 'CHAI_AND_YAP', label: 'Chai & yap' },
  { enumValue: 'PHONE_DOWN_VIBE', label: 'Phone-down vibe' },
  { enumValue: 'GOLDEN_HOUR', label: 'Golden hour' },
  { enumValue: 'LOW_KEY_CHILL', label: 'Low-key & chill' },
  { enumValue: 'HIGH_ENERGY_SOCIAL', label: 'High-energy social' },
  { enumValue: 'HANDS_ON_MAKING', label: 'Hands-on making' },
  { enumValue: 'SLOW_MORNING', label: 'Slow morning' },
  { enumValue: 'NIGHT_OWL', label: 'Evening / Night owl' },
  { enumValue: 'SWEAT_AND_RESET', label: 'Sweat & reset' },
  { enumValue: 'DEEP_FOCUS', label: 'Deep focus & flow' },
  { enumValue: 'PET_FRIENDLY', label: 'Pet friendly' }
];

export function toBackendVibeTagEnum(tag) {
  const clean = String(tag || '').trim();
  return clean || null;
}

export function toUiVibeTagLabel(tag) {
  const clean = String(tag || '').trim();
  const byEnum = VIBE_TAG_OPTIONS.find((o) => o.enumValue === clean.toUpperCase());
  if (byEnum) return byEnum.label;
  return clean;
}

export function mapItineraryFromBackend(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  return [...items]
    .sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0))
    .map((item, idx) => ({
      time: item.timeLabel || item.time || `Step ${idx + 1}`,
      timeLabel: item.timeLabel || item.time || `Step ${idx + 1}`,
      title: item.title || '',
      desc: item.description || item.desc || '',
      description: item.description || item.desc || '',
      sortOrder: item.sortOrder ?? idx + 1,
    }));
}

export function mapItineraryToBackend(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => String(item?.timeLabel || item?.time || '').trim() && String(item?.title || '').trim())
    .map((item, idx) => ({
      timeLabel: String(item.timeLabel || item.time || '').trim(),
      title: String(item.title || '').trim(),
      description: String(item.description || item.desc || '').trim(),
      sortOrder: idx + 1,
    }));
}

const EXPERIENCE_CATEGORY_MAP = {
  boardgames: 'BOARD_GAMES',
  sports: 'SPORTS',
  fitness: 'FITNESS',
  wellness: 'WELLNESS',
  crafts: 'CRAFTS',
  food: 'FOOD',
  coffee: 'COFFEE',
  music: 'MUSIC_STAGE',
  books: 'BOOKS_FILM',
  photography: 'PHOTOGRAPHY',
  nature: 'NATURE_ASTRO',
  tech: 'TECH_BUILD',
  community: 'VOLUNTEER',
  outdoors: 'OUTDOORS',
  other: 'OTHER',
};

const BACKEND_TO_UI_CATEGORY = Object.fromEntries(
  Object.entries(EXPERIENCE_CATEGORY_MAP).map(([slug, enumVal]) => [enumVal, slug])
);

export function toBackendCategoryEnum(categorySlug) {
  const key = String(categorySlug || '').trim().toLowerCase();
  return EXPERIENCE_CATEGORY_MAP[key] || 'OTHER';
}

export function toUiCategorySlug(categoryEnum) {
  const key = String(categoryEnum || '').trim().toUpperCase();
  return BACKEND_TO_UI_CATEGORY[key] || null;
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

export function mapExperienceFromBackend(expResp, sessions = [], savedMeta = {}, venue = null, organizer = null) {
  const id = expResp.experienceId || expResp.id;
  const backendCategorySlug = toUiCategorySlug(expResp.category);
  const categorySlug = backendCategorySlug || savedMeta.category || guessCategorySlug(expResp.categoryLabel || expResp.categoryName || '');
  const customCategory = expResp.customCategory || savedMeta.customCategory || '';
  const categoryName =
    (categorySlug === 'other' && customCategory.trim()) ||
    expResp.categoryLabel ||
    expResp.categoryName ||
    savedMeta.categoryLabel ||
    CATEGORIES.find((c) => c.id === categorySlug)?.name ||
    'Weekend Experience';
  const firstSessionPrice = sessions.find((s) => typeof s.price === 'number')?.price;

  const backendVibeTags = Array.isArray(expResp.vibeTags) && expResp.vibeTags.length > 0
    ? expResp.vibeTags.map(toUiVibeTagLabel)
    : null;
  const backendIncluded = Array.isArray(expResp.included) && expResp.included.length > 0
    ? expResp.included
    : null;
  const backendRequirements = Array.isArray(expResp.requirements) && expResp.requirements.length > 0
    ? expResp.requirements
    : null;
  const backendGallery = Array.isArray(expResp.galleryImages)
    ? expResp.galleryImages.filter(Boolean)
    : [];
  const backendItinerary = Array.isArray(expResp.itinerary) && expResp.itinerary.length > 0
    ? mapItineraryFromBackend(expResp.itinerary)
    : null;

  const mergedImages = [];
  if (expResp.coverImage) mergedImages.push(expResp.coverImage);
  backendGallery.forEach((url) => {
    if (url && !mergedImages.includes(url)) mergedImages.push(url);
  });
  if (mergedImages.length === 0 && Array.isArray(savedMeta.images)) {
    savedMeta.images.forEach((url) => {
      if (url && !mergedImages.includes(url)) mergedImages.push(url);
    });
  }
  if (mergedImages.length === 0) {
    mergedImages.push('/media/exp-trek.jpg');
  }

  const venueLat = venue?.latitude != null ? Number(venue.latitude) : null;
  const venueLng = venue?.longitude != null ? Number(venue.longitude) : null;
  const realLocation = venue
    ? {
        venueId: venue.venueId,
        venueName: venue.venueName || 'Partner Venue',
        address: venue.address || venue.city || '',
        city: venue.city || 'Pune',
        venueType: venue.venueType || null,
        totalCapacity: venue.totalCapacity || null,
        coordinates:
          Number.isFinite(venueLat) && Number.isFinite(venueLng)
            ? { lat: venueLat, lng: venueLng }
            : { lat: venue.city?.toLowerCase() === 'mumbai' ? 19.076 : 18.5204, lng: venue.city?.toLowerCase() === 'mumbai' ? 72.8777 : 73.8567 },
        amenities: Array.isArray(venue.amenities) ? venue.amenities : [],
      }
    : savedMeta.location || {
        venueName: 'Venue pending',
        address: '',
        city: 'Pune',
        coordinates: { lat: 18.5204, lng: 73.8567 },
        amenities: [],
      };

  const isOrgVerified = String(organizer?.verificationStatus || '').toUpperCase() === 'VERIFIED';
  const realHost = organizer
    ? {
        id: organizer.organizerId || expResp.organizerId,
        userId: organizer.userId || null,
        name: organizer.organizerName || 'Weekend Host',
        title: organizer.city ? `Host in ${organizer.city}` : 'Weekend Host',
        avatar: organizer.logoUrl && /^\/media\//.test(organizer.logoUrl)
          ? organizer.logoUrl
          : '/media/host-community.jpg',
        bio: organizer.description || '',
        isVerified: isOrgVerified,
        badge: isOrgVerified ? 'Verified Host' : 'Local Host',
        city: organizer.city || realLocation.city,
      }
    : savedMeta.host || {
        id: expResp.organizerId || DEFAULT_HOST_UUID,
        name: 'Weekend Host',
        title: 'Local Host',
        avatar: '/media/host-community.jpg',
        bio: '',
        isVerified: false,
        badge: 'Local Host',
      };

  const maxCap = venue?.totalCapacity || sessions[0]?.totalCapacity || 12;

  return {
    id,
    organizerId: expResp.organizerId,
    venueId: expResp.venueId,
    title: expResp.title || 'Untitled Weekend Experience',
    tagline: savedMeta.tagline || expResp.description || expResp.title || '',
    category: categorySlug,
    customCategory,
    categoryLabel: categoryName,
    rating: savedMeta.rating ?? null,
    reviewCount: savedMeta.reviewCount ?? 0,
    price: firstSessionPrice ?? savedMeta.price ?? 0,
    duration: savedMeta.duration || (sessions[0]?.startDateTime && sessions[0]?.endDateTime
      ? `${Math.max(1, Math.round(((parseLocalDateTime(sessions[0].endDateTime) - parseLocalDateTime(sessions[0].startDateTime)) / 3600000) * 10) / 10)} Hours`
      : '3.0 Hours'),
    groupSize: `Max ${maxCap} people`,
    difficulty: savedMeta.difficulty || 'All Levels',
    visibility: expResp.visibility || savedMeta.visibility || 'PUBLIC',
    approvalStatus: expResp.approvalStatus || 'APPROVED',
    status: expResp.status || 'PUBLISHED',
    urgencyBadge: (backendVibeTags && backendVibeTags[0]) || savedMeta.urgencyBadge || 'Pull up solo',
    vibeTags: backendVibeTags || [],
    included: backendIncluded || [],
    location: realLocation,
    host: realHost,
    coverImage: expResp.coverImage || mergedImages[0],
    galleryImages: backendGallery.length > 0 ? backendGallery : mergedImages.slice(1),
    images: mergedImages,
    sessions,
    description: expResp.description || '',
    itinerary: backendItinerary || [],
    requirements: backendRequirements || [],
    reviews: savedMeta.reviews || [],
    isBackend: true,
  };
}

export function getDefaultVenueUuid() {
  return DEFAULT_VENUE_UUID;
}

export async function loadLiveExperiences() {
  const [expListRaw, sessListRaw, venueListRaw, orgListRaw] = await Promise.all([
    experienceApi.getAll(),
    sessionApi.getAll().catch(() => []),
    venueApi.getAll().catch(() => []),
    organizerApi.getAll().catch(() => []),
  ]);

  const expList = Array.isArray(expListRaw) ? expListRaw : [];
  const sessList = Array.isArray(sessListRaw) ? sessListRaw : [];
  const venueList = Array.isArray(venueListRaw) ? venueListRaw : [];
  const orgList = Array.isArray(orgListRaw) ? orgListRaw : [];
  const metaMap = getExperienceMetaMap();

  const venueById = new Map(
    venueList.filter((v) => v?.venueId).map((v) => [String(v.venueId).toLowerCase(), v])
  );
  const orgById = new Map(
    orgList.filter((o) => o?.organizerId).map((o) => [String(o.organizerId).toLowerCase(), o])
  );

  const sessionsByExpId = new Map();
  sessList.forEach((rawSess) => {
    const mapped = mapSessionFromBackend(rawSess);
    if (!mapped?.experienceId) return;
    const key = String(mapped.experienceId).toLowerCase();
    const prev = sessionsByExpId.get(key) || [];
    prev.push(mapped);
    sessionsByExpId.set(key, prev);
  });

  return expList.map((rawExp) => {
    const id = rawExp.experienceId || rawExp.id;
    const idKey = String(id || '').toLowerCase();
    const venue = rawExp.venueId ? venueById.get(String(rawExp.venueId).toLowerCase()) || null : null;
    const organizer = rawExp.organizerId ? orgById.get(String(rawExp.organizerId).toLowerCase()) || null : null;
    const sessions = sessionsByExpId.get(idKey) || [];
    return mapExperienceFromBackend(rawExp, sessions, metaMap[id] || {}, venue, organizer);
  });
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
