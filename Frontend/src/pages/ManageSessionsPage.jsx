import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  ArrowRight,
  Plus,
  X,
  MoreHorizontal,
  Copy,
  Pencil,
  Lock,
  Unlock,
  MapPin,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EXPERIENCES } from '../data/mockData';
import { sessionApi, organizerApi } from '../server';
import { CustomSelect } from '../components/CustomSelect';
import { DatePickerField } from '../components/DatePickerField';
import { TimePickerField } from '../components/TimePickerField';
import {
  isUuid,
  mapSessionFromBackend,
  mapUiStatusToBackend,
  isNetworkOfflineError
} from '../lib/backendSync';

const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MAX_HORIZON_DAYS = 90;
const MIN_DURATION_MINUTES = 30;
const MAX_DURATION_MINUTES = 72 * 60;
const LONG_DURATION_WARNING_MINUTES = 12 * 60;

const pad2 = (n) => String(n).padStart(2, '0');
const toIsoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const fromIsoDate = (isoStr) => {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
};

const combineIsoDateAndTime = (isoDate, time24) => {
  if (!isoDate || !time24) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time24.split(':').map(Number);
  if ([y, m, d, hh, mm].some(Number.isNaN)) return null;
  return new Date(y, m - 1, d, hh, mm, 0);
};

const formatFullSessionDateFromIso = (isoStr) => {
  const d = fromIsoDate(isoStr);
  if (!d) return isoStr;
  return `${WEEKDAYS_FULL[d.getDay()]}, ${pad2(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatTime12h = (time24) => {
  if (!time24 || !time24.includes(':')) return time24;
  const [hhRaw, mm] = time24.split(':').map(Number);
  const period = hhRaw >= 12 ? 'PM' : 'AM';
  const hh12 = hhRaw % 12 === 0 ? 12 : hhRaw % 12;
  return `${pad2(hh12)}:${pad2(mm)} ${period}`;
};

const parseSessionDate = (dateStr) => {
  if (!dateStr) return null;
  const match = String(dateStr).match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const monthIdx = MONTHS.findIndex((m) => m.toLowerCase() === match[2].toLowerCase());
  const year = parseInt(match[3], 10);
  if (monthIdx === -1) return null;
  return new Date(year, monthIdx, day, 12, 0, 0);
};

const resolveSessionIsoDate = (sess) => {
  if (sess.startDateTime && /^\d{4}-\d{2}-\d{2}/.test(sess.startDateTime)) {
    return String(sess.startDateTime).slice(0, 10);
  }
  const parsed = parseSessionDate(sess.date);
  if (parsed) return toIsoDate(parsed);
  return toIsoDate(new Date());
};

const getCalendarBadgeParts = (dateStr, isoStr) => {
  const match = String(dateStr || '').match(/(\d{1,2})\s+([A-Za-z]{3})/);
  if (match) {
    return { day: match[1].padStart(2, '0'), month: match[2].toUpperCase() };
  }
  const d = fromIsoDate(isoStr);
  if (d) {
    return { day: pad2(d.getDate()), month: MONTHS[d.getMonth()].toUpperCase() };
  }
  return { day: '--', month: 'DAY' };
};

const addDays = (dateObj, days) => {
  const next = new Date(dateObj.getTime());
  next.setDate(next.getDate() + days);
  return next;
};

const addSevenDaysToString = (dateStr) => {
  const parsed = parseSessionDate(dateStr);
  if (!parsed) return `${dateStr} (Next Week)`;
  const next = addDays(parsed, 7);
  return `${WEEKDAYS_FULL[next.getDay()]}, ${pad2(next.getDate())} ${MONTHS[next.getMonth()]} ${next.getFullYear()}`;
};

const addDaysToIsoDate = (isoStr, days) => {
  const d = fromIsoDate(isoStr);
  return d ? toIsoDate(addDays(d, days)) : isoStr;
};

const addSevenDaysToIsoDate = (isoStr) => addDaysToIsoDate(isoStr, 7);

const diffIsoDays = (startIso, endIso) => {
  const s = fromIsoDate(startIso);
  const e = fromIsoDate(endIso);
  if (!s || !e) return 0;
  return Math.round((e.getTime() - s.getTime()) / (24 * 60 * 60 * 1000));
};

const evaluateSessionWindow = (startIso, startTime24, endIso, endTime24, todayIso) => {
  if (!startIso || !startTime24 || !endIso || !endTime24) {
    return { valid: false, error: 'Start and end date & time are mandatory.', minutes: 0, daySpan: 0 };
  }
  const startDt = combineIsoDateAndTime(startIso, startTime24);
  const endDt = combineIsoDateAndTime(endIso, endTime24);
  if (!startDt || !endDt) {
    return { valid: false, error: 'Select valid start and end dates and times.', minutes: 0, daySpan: 0 };
  }
  const minutes = Math.round((endDt.getTime() - startDt.getTime()) / 60000);
  const daySpan = Math.max(0, diffIsoDays(startIso, endIso));
  const maxHorizonIso = addDaysToIsoDate(todayIso, MAX_HORIZON_DAYS);

  if (startIso < todayIso || startDt.getTime() < Date.now() - 60000) {
    return { valid: false, error: 'Start date & time cannot be in the past.', minutes, daySpan };
  }
  if (startIso > maxHorizonIso) {
    return { valid: false, error: 'Sessions can only be scheduled up to 90 days ahead.', minutes, daySpan };
  }
  if (minutes <= 0) {
    return { valid: false, error: 'End time must be after start time.', minutes, daySpan };
  }
  if (minutes < MIN_DURATION_MINUTES) {
    return { valid: false, error: 'Minimum session duration is 30 minutes.', minutes, daySpan };
  }
  if (minutes > MAX_DURATION_MINUTES) {
    return { valid: false, error: 'Maximum session duration is 72 hours (3 days).', minutes, daySpan };
  }
  return { valid: true, error: '', minutes, daySpan };
};

const validateSeatsInput = (rawSeats, { minBooked = 0 } = {}) => {
  const str = String(rawSeats ?? '').trim();
  if (!str) return 'Seat capacity is mandatory.';
  if (!/^-?\d+$/.test(str)) return 'Enter a whole number for seat capacity.';
  const num = parseInt(str, 10);
  if (num <= 0) return 'Seats cannot be zero or less than zero.';
  if (minBooked > 0 && num < minBooked) {
    return `Seats cannot be less than ${minBooked} already booked.`;
  }
  if (num > 5000) return 'Seats cannot exceed 5,000.';
  return '';
};

const validatePriceInput = (rawPrice) => {
  const str = String(rawPrice ?? '').trim();
  if (!str) return 'Price per pass is mandatory.';
  if (!/^-?\d+(\.\d{1,2})?$/.test(str)) return 'Enter a valid numeric price.';
  const num = Number(str);
  if (num <= 0) return 'Price cannot be zero or less than zero.';
  if (num > 100000) return 'Price cannot exceed ₹1,00,000.';
  return '';
};

const formatDurationSummary = (minutes, daySpan) => {
  if (minutes <= 0) return 'End must be after start';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const parts = [];
  if (hrs > 0) parts.push(`${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`);
  if (mins > 0) parts.push(`${mins} ${mins === 1 ? 'min' : 'mins'}`);
  const durationText = parts.join(' ') || '0 mins';
  if (daySpan === 1) return `${durationText} · Overnight (+1 day)`;
  if (daySpan > 1) return `${durationText} · Multi-day (+${daySpan} days)`;
  return durationText;
};

const formatGroupHeader = (isoStr, todayIso) => {
  const d = fromIsoDate(isoStr);
  if (!d) return { label: isoStr, isLiveDay: false };
  const shortLabel = `${WEEKDAYS_SHORT[d.getDay()].toUpperCase()}, ${pad2(d.getDate())} ${MONTHS[d.getMonth()].toUpperCase()}`;
  const todayObj = fromIsoDate(todayIso);
  const tomorrowIso = todayObj ? toIsoDate(addDays(todayObj, 1)) : '';
  const diffDays = todayObj ? Math.round((d - todayObj) / (24 * 60 * 60 * 1000)) : 99;

  if (isoStr === todayIso) return { label: `TODAY · ${shortLabel}`, isLiveDay: true };
  if (isoStr === tomorrowIso) return { label: `TOMORROW · ${shortLabel}`, isLiveDay: false };
  if (diffDays > 1 && diffDays <= 10) return { label: `UPCOMING · ${shortLabel}`, isLiveDay: false };
  return { label: shortLabel, isLiveDay: false };
};

const getWeekendPresets = () => {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const dayOfWeek = todayMidnight.getDay();
  const daysUntilSat = dayOfWeek === 6 ? 0 : (6 - dayOfWeek + 7) % 7;
  const thisSat = addDays(todayMidnight, daysUntilSat);
  const thisSun = addDays(thisSat, 1);
  const nextSat = addDays(thisSat, 7);
  const nextSun = addDays(thisSun, 7);

  return [
    { id: 'this-sat', label: 'This Sat', isoStr: toIsoDate(thisSat) },
    { id: 'this-sun', label: 'This Sun', isoStr: toIsoDate(thisSun) },
    { id: 'next-sat', label: 'Next Sat', isoStr: toIsoDate(nextSat) },
    { id: 'next-sun', label: 'Next Sun', isoStr: toIsoDate(nextSun) }
  ];
};

export const ManageSessionsPage = ({
  experiences,
  initialExperienceId = 'all',
  currentUser,
  showToast,
  onFilterExperienceChange,
  onUpdateSessions,
  onOpenSessionCheckIn
}) => {
  const [hostOrganizerId, setHostOrganizerId] = useState(null);

  useEffect(() => {
    let active = true;
    if (isUuid(currentUser?.id)) {
      organizerApi
        .getByUserId(currentUser.id, currentUser?.token)
        .then((org) => {
          if (active && org?.organizerId) setHostOrganizerId(org.organizerId);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.token]);

  const experienceList = useMemo(() => {
    if (isUuid(currentUser?.id)) {
      if (!hostOrganizerId) return [];
      return (experiences || []).filter(
        (exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId
      );
    }
    return experiences && experiences.length > 0 ? experiences : EXPERIENCES;
  }, [experiences, hostOrganizerId, currentUser?.id]);

  const [filterExperienceId, setFilterExperienceId] = useState(initialExperienceId || 'all');
  const [statusFilter, setStatusFilter] = useState('upcoming'); // 'upcoming' | 'open' | 'closed' | 'past'
  const [openMenuId, setOpenMenuId] = useState(null);

  // Schedule Modal State
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerExpId, setComposerExpId] = useState(() =>
    initialExperienceId && initialExperienceId !== 'all'
      ? initialExperienceId
      : experienceList[0]?.id || ''
  );

  useEffect(() => {
    if (!composerExpId && experienceList[0]?.id) {
      setComposerExpId(experienceList[0].id);
    }
  }, [composerExpId, experienceList]);

  // Edit Time / Seats Modal State
  const [editingSession, setEditingSession] = useState(null);
  const [editSeats, setEditSeats] = useState('12');
  const [editPrice, setEditPrice] = useState('799');
  const [editStartDateIso, setEditStartDateIso] = useState('');
  const [editEndDateIso, setEditEndDateIso] = useState('');
  const [editStart24, setEditStart24] = useState('07:00');
  const [editEnd24, setEditEnd24] = useState('10:00');
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const todayDateObj = new Date();
  const todayIso = toIsoDate(todayDateObj);
  const maxHorizonIso = addDaysToIsoDate(todayIso, MAX_HORIZON_DAYS);
  const weekendPresets = getWeekendPresets();

  const [sessionDateIso, setSessionDateIso] = useState(weekendPresets[0].isoStr);
  const [endDateIso, setEndDateIso] = useState(weekendPresets[0].isoStr);
  const [startTime24, setStartTime24] = useState('07:00');
  const [endTime24, setEndTime24] = useState('10:00');
  const [maxAttendees, setMaxAttendees] = useState('12');
  const [priceOverride, setPriceOverride] = useState('');
  const [repeatNextWeekend, setRepeatNextWeekend] = useState(false);
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialExperienceId) {
      setFilterExperienceId(initialExperienceId);
      if (initialExperienceId !== 'all') {
        setComposerExpId(initialExperienceId);
      }
    }
  }, [initialExperienceId]);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  // Flatten all sessions across all experiences with parent experience metadata
  const allSessions = useMemo(() => {
    const rows = [];
    experienceList.forEach((exp) => {
      (exp.sessions || []).forEach((s) => {
        const isoDate = resolveSessionIsoDate(s);
        rows.push({
          ...s,
          id: s.sessionId || s.id,
          experienceId: exp.id,
          experienceTitle: exp.title,
          experienceImage: exp.images?.[0] || '/media/exp-boardgames.jpg',
          venueSummary: exp.location?.venueName
            ? `${exp.location.venueName}${exp.location.city ? `, ${exp.location.city}` : ''}`
            : 'Pune',
          price: s.price ?? exp.price ?? 799,
          isoDate
        });
      });
    });
    return rows.sort((a, b) => {
      const cmpDate = a.isoDate.localeCompare(b.isoDate);
      if (cmpDate !== 0) return cmpDate;
      return String(a.startTime || '').localeCompare(String(b.startTime || ''));
    });
  }, [experienceList]);

  const filteredSessions = useMemo(() => {
    return allSessions.filter((s) => {
      if (filterExperienceId !== 'all' && s.experienceId !== filterExperienceId) return false;
      const isPast = s.isoDate < todayIso;
      if (statusFilter === 'past') return isPast;
      if (statusFilter === 'open') return !isPast && s.status === 'OPEN';
      if (statusFilter === 'closed') return !isPast && (s.status === 'CLOSED' || s.status === 'SOLD_OUT');
      // 'upcoming' default shows today + future slots
      return !isPast;
    });
  }, [allSessions, filterExperienceId, statusFilter, todayIso]);

  // Group chronologically by date
  const groupedByDate = useMemo(() => {
    const map = new Map();
    filteredSessions.forEach((s) => {
      if (!map.has(s.isoDate)) map.set(s.isoDate, []);
      map.get(s.isoDate).push(s);
    });
    return Array.from(map.entries()).map(([isoDate, items]) => ({
      isoDate,
      ...formatGroupHeader(isoDate, todayIso),
      items
    }));
  }, [filteredSessions, todayIso]);

  const composerWindowEval = useMemo(
    () => evaluateSessionWindow(sessionDateIso, startTime24, endDateIso, endTime24, todayIso),
    [sessionDateIso, startTime24, endDateIso, endTime24, todayIso]
  );

  const editWindowEval = useMemo(
    () =>
      editingSession
        ? evaluateSessionWindow(editStartDateIso, editStart24, editEndDateIso, editEnd24, todayIso)
        : { valid: true, error: '', minutes: 0, daySpan: 0 },
    [editingSession, editStartDateIso, editStart24, editEndDateIso, editEnd24, todayIso]
  );

  const composerExpDefaults = useMemo(() => {
    const matched = experienceList.find((ex) => ex.id === composerExpId) || experienceList[0];
    const defaultCap = parseInt(String(matched?.groupSize || '').replace(/\D+/g, ''), 10) || 12;
    const defaultPrice = Number(matched?.price) || 799;
    return { defaultCap, defaultPrice };
  }, [experienceList, composerExpId]);

  const handleStartDateChange = (nextStartIso) => {
    const span = Math.min(3, Math.max(0, diffIsoDays(sessionDateIso, endDateIso)));
    setSessionDateIso(nextStartIso);
    setEndDateIso(addDaysToIsoDate(nextStartIso, span));
    setFormError('');
  };

  const handleStartTimeChange = (nextStartTime) => {
    setStartTime24(nextStartTime);
    if (endDateIso === sessionDateIso && nextStartTime >= endTime24) {
      setEndDateIso(addDaysToIsoDate(sessionDateIso, 1));
    }
    setFormError('');
  };

  const handleEndTimeChange = (nextEndTime) => {
    setEndTime24(nextEndTime);
    if (endDateIso === sessionDateIso && nextEndTime <= startTime24) {
      setEndDateIso(addDaysToIsoDate(sessionDateIso, 1));
    }
    setFormError('');
  };

  const handleEditStartDateChange = (nextStartIso) => {
    const span = Math.min(3, Math.max(0, diffIsoDays(editStartDateIso, editEndDateIso)));
    setEditStartDateIso(nextStartIso);
    setEditEndDateIso(addDaysToIsoDate(nextStartIso, span));
    setEditError('');
  };

  const handleEditStartTimeChange = (nextStartTime) => {
    setEditStart24(nextStartTime);
    if (editEndDateIso === editStartDateIso && nextStartTime >= editEnd24) {
      setEditEndDateIso(addDaysToIsoDate(editStartDateIso, 1));
    }
    setEditError('');
  };

  const handleEditEndTimeChange = (nextEndTime) => {
    setEditEnd24(nextEndTime);
    if (editEndDateIso === editStartDateIso && nextEndTime <= editStart24) {
      setEditEndDateIso(addDaysToIsoDate(editStartDateIso, 1));
    }
    setEditError('');
  };

  const handleFilterChange = (nextExpId) => {
    setFilterExperienceId(nextExpId);
    onFilterExperienceChange?.(nextExpId);
    if (nextExpId !== 'all') setComposerExpId(nextExpId);
  };

  const openScheduleModal = () => {
    const targetExp =
      experienceList.find((e) => e.id === (filterExperienceId !== 'all' ? filterExperienceId : composerExpId)) ||
      experienceList[0];
    if (targetExp) {
      setComposerExpId(targetExp.id);
      const cap = parseInt(String(targetExp.groupSize || '').replace(/\D+/g, ''), 10);
      setMaxAttendees(String(cap > 0 ? cap : 12));
      setPriceOverride(String(targetExp.price || 799));
    } else {
      setMaxAttendees('12');
      setPriceOverride('799');
    }
    setEndDateIso(sessionDateIso);
    setStartTime24('07:00');
    setEndTime24('10:00');
    setRepeatNextWeekend(false);
    setFieldErrors({});
    setFormError('');
    setIsComposerOpen(true);
  };

  const handleAddSession = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextFieldErrors = {};
    const targetExp = experienceList.find((ex) => ex.id === composerExpId);
    if (!targetExp) {
      nextFieldErrors.experience = 'Please select an experience.';
    }
    const seatsErr = validateSeatsInput(maxAttendees);
    if (seatsErr) nextFieldErrors.seats = seatsErr;
    const priceErr = validatePriceInput(priceOverride);
    if (priceErr) nextFieldErrors.price = priceErr;

    if (!composerWindowEval.valid) {
      setFormError(composerWindowEval.error);
    }

    const daySpan = diffIsoDays(sessionDateIso, endDateIso);
    const nextStartIso = addSevenDaysToIsoDate(sessionDateIso);
    const nextEndIso = addDaysToIsoDate(nextStartIso, daySpan);
    if (repeatNextWeekend && nextStartIso > maxHorizonIso) {
      setFormError('Repeated slot next week exceeds the 90-day booking horizon.');
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0 || !composerWindowEval.valid) {
      return;
    }

    const capNum = parseInt(String(maxAttendees).trim(), 10);
    const finalPrice = Number(String(priceOverride).trim());

    const baseId = Date.now();
    const overnightSuffix = daySpan === 1 ? ' (+1d)' : daySpan > 1 ? ` (+${daySpan}d)` : '';
    const primaryLocal = {
      id: `sess-${baseId}`,
      date: formatFullSessionDateFromIso(sessionDateIso),
      startTime: formatTime12h(startTime24),
      endTime: `${formatTime12h(endTime24)}${overnightSuffix}`,
      startDateTime: `${sessionDateIso}T${startTime24}:00`,
      endDateTime: `${endDateIso}T${endTime24}:00`,
      availableSpots: capNum,
      totalCapacity: capNum,
      registeredCount: 0,
      price: finalPrice,
      status: 'OPEN',
      waitlistEnabled
    };

    let created = [primaryLocal];
    if (repeatNextWeekend) {
      created.push({
        ...primaryLocal,
        id: `sess-${baseId + 1}`,
        date: formatFullSessionDateFromIso(nextStartIso),
        startDateTime: `${nextStartIso}T${startTime24}:00`,
        endDateTime: `${nextEndIso}T${endTime24}:00`
      });
    }

    if (isUuid(targetExp.id)) {
      try {
        const resp1 = await sessionApi.create({
          experienceId: targetExp.id,
          startDateTime: `${sessionDateIso}T${startTime24}:00`,
          endDateTime: `${endDateIso}T${endTime24}:00`,
          capacity: capNum,
          price: finalPrice
        });
        const list = [{ ...primaryLocal, ...mapSessionFromBackend(resp1), waitlistEnabled }];
        if (repeatNextWeekend) {
          const resp2 = await sessionApi.create({
            experienceId: targetExp.id,
            startDateTime: `${nextStartIso}T${startTime24}:00`,
            endDateTime: `${nextEndIso}T${endTime24}:00`,
            capacity: capNum,
            price: finalPrice
          });
          list.push({
            ...primaryLocal,
            ...mapSessionFromBackend(resp2),
            date: formatFullSessionDateFromIso(nextStartIso),
            waitlistEnabled
          });
        }
        created = list;
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          setFormError(err.message || 'Could not schedule session on backend.');
          return;
        }
      }
    }

    onUpdateSessions?.(targetExp.id, [...created, ...(targetExp.sessions || [])]);
    setIsComposerOpen(false);
    showToast?.(
      repeatNextWeekend
        ? `Scheduled 2 slots for ${targetExp.title}.`
        : `Scheduled ${created[0].date} (${created[0].startTime}) for ${targetExp.title}.`
    );
  };

  const toggleSessionWaitlist = (sess) => {
    const parent = experienceList.find((ex) => ex.id === sess.experienceId);
    if (!parent) return;
    const nextSessions = (parent.sessions || []).map((item) =>
      (item.sessionId || item.id) === sess.id
        ? { ...item, waitlistEnabled: !item.waitlistEnabled }
        : item
    );
    onUpdateSessions?.(parent.id, nextSessions);
  };

  const toggleSessionStatus = async (sess) => {
    const parent = experienceList.find((ex) => ex.id === sess.experienceId);
    if (!parent) return;
    const nextUiStatus = sess.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    if (isUuid(sess.id)) {
      try {
        await sessionApi.update(sess.id, { status: mapUiStatusToBackend(nextUiStatus) });
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          showToast?.(err.message || 'Failed to update session status.', 'error');
          return;
        }
      }
    }
    const nextSessions = (parent.sessions || []).map((item) =>
      (item.sessionId || item.id) === sess.id ? { ...item, status: nextUiStatus } : item
    );
    onUpdateSessions?.(parent.id, nextSessions);
    showToast?.(nextUiStatus === 'OPEN' ? 'Bookings reopened.' : 'Bookings closed.');
  };

  const handleDuplicateNextWeek = async (sess) => {
    const parent = experienceList.find((ex) => ex.id === sess.experienceId);
    if (!parent) return;
    const clonedDate = addSevenDaysToString(sess.date);
    const totalCap = sess.totalCapacity || 12;
    let cloned = {
      ...sess,
      id: `sess-${Date.now()}`,
      date: clonedDate,
      registeredCount: 0,
      availableSpots: totalCap,
      status: 'OPEN'
    };

    if (isUuid(parent.id)) {
      try {
        const nextIso = addSevenDaysToIsoDate(sess.isoDate);
        const startClock = sess.startDateTime ? String(sess.startDateTime).slice(11, 19) : '07:00:00';
        const endClock = sess.endDateTime ? String(sess.endDateTime).slice(11, 19) : '10:00:00';
        const resp = await sessionApi.create({
          experienceId: parent.id,
          startDateTime: `${nextIso}T${startClock}`,
          endDateTime: `${nextIso}T${endClock}`,
          capacity: Number(totalCap),
          price: Number(sess.price) || 799
        });
        cloned = { ...cloned, ...mapSessionFromBackend(resp) };
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          showToast?.(err.message || 'Could not duplicate session.', 'error');
          return;
        }
      }
    }

    onUpdateSessions?.(parent.id, [cloned, ...(parent.sessions || [])]);
    showToast?.(`Duplicated slot for ${clonedDate}.`);
  };

  const openEditModal = (sess) => {
    const startIso = sess.startDateTime
      ? String(sess.startDateTime).slice(0, 10)
      : sess.isoDate || todayIso;
    const endIso = sess.endDateTime
      ? String(sess.endDateTime).slice(0, 10)
      : startIso;
    setEditingSession(sess);
    setEditSeats(String(sess.totalCapacity || 12));
    setEditPrice(String(sess.price ?? 799));
    setEditStartDateIso(startIso);
    setEditEndDateIso(endIso >= startIso ? endIso : startIso);
    setEditStart24(sess.startDateTime ? String(sess.startDateTime).slice(11, 16) : '07:00');
    setEditEnd24(sess.endDateTime ? String(sess.endDateTime).slice(11, 16) : '10:00');
    setEditFieldErrors({});
    setEditError('');
  };

  const handleSaveSessionEdit = async (e) => {
    e.preventDefault();
    if (!editingSession) return;
    const nextErr = {};
    const seatsErr = validateSeatsInput(editSeats, { minBooked: editingSession.registeredCount || 0 });
    if (seatsErr) nextErr.seats = seatsErr;
    const priceErr = validatePriceInput(editPrice);
    if (priceErr) nextErr.price = priceErr;
    setEditFieldErrors(nextErr);

    if (!editWindowEval.valid) {
      setEditError(editWindowEval.error);
    }
    if (Object.keys(nextErr).length > 0 || !editWindowEval.valid) {
      return;
    }
    const capNum = parseInt(String(editSeats).trim(), 10);
    const nextPriceNum = Number(String(editPrice).trim());
    const parent = experienceList.find((ex) => ex.id === editingSession.experienceId);
    if (!parent) return;

    const span = diffIsoDays(editStartDateIso, editEndDateIso);
    const overnightSuffix = span === 1 ? ' (+1d)' : span > 1 ? ` (+${span}d)` : '';

    setSavingEdit(true);
    try {
      if (isUuid(editingSession.id)) {
        await sessionApi.update(editingSession.id, {
          startDateTime: `${editStartDateIso}T${editStart24}:00`,
          endDateTime: `${editEndDateIso}T${editEnd24}:00`,
          capacity: capNum,
          price: nextPriceNum
        });
      }
      const nextSessions = (parent.sessions || []).map((item) => {
        if ((item.sessionId || item.id) !== editingSession.id) return item;
        const booked = item.registeredCount || 0;
        return {
          ...item,
          date: formatFullSessionDateFromIso(editStartDateIso),
          totalCapacity: capNum,
          availableSpots: Math.max(0, capNum - booked),
          price: nextPriceNum,
          startTime: formatTime12h(editStart24),
          endTime: `${formatTime12h(editEnd24)}${overnightSuffix}`,
          startDateTime: `${editStartDateIso}T${editStart24}:00`,
          endDateTime: `${editEndDateIso}T${editEnd24}:00`
        };
      });
      onUpdateSessions?.(parent.id, nextSessions);
      setEditingSession(null);
      showToast?.('Session timing, seats & price updated.');
    } catch (err) {
      setEditError(err?.message || 'Could not update session.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="w-full">
      {/* Seamless Warm-Sand Header Band matching Host Studio & Polls */}
      <section className="bg-[#F7E7C8] border-b border-[#E5DDD0] py-4 sm:py-5">
        <div className="w-full px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
              WEEKEND SCHEDULE · CROSS-EXPERIENCE
            </span>
            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
              Sessions Manager<span className="text-[#00A8C6]">.</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5C564E]">
              All scheduled slots across your experiences grouped chronologically—catch overlapping timings at a glance.
            </p>
          </div>

          <button
            type="button"
            onClick={openScheduleModal}
            className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer self-start lg:self-center shrink-0"
          >
            <Plus className="w-4 h-4 text-[#F7E7C8]" />
            <span>Schedule Session</span>
          </button>
        </div>
      </section>

      <div className="bg-[#F9F9F7] py-8">
        <div className="w-full px-4 sm:px-6 space-y-6">

      {/* Top Filter Toolbar: All Experiences Dropdown + Status Pills */}
      <div className="bg-[#EFECE6] rounded-[24px] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-full self-start">
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'open', label: 'Open' },
            { id: 'closed', label: 'Closed' },
            { id: 'past', label: 'Past' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#1A1816] text-white'
                  : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full lg:w-auto flex items-center gap-2">
          <CustomSelect
            ariaLabel="Filter by Experience"
            value={filterExperienceId}
            onChange={handleFilterChange}
            variant="white"
            shape="pill"
            align="right"
            className="w-full sm:min-w-[460px] lg:w-[560px] xl:w-[620px]"
            triggerClassName="border border-[#1A1816]/12 font-bold text-xs sm:text-sm py-2.5"
            options={[
              {
                value: 'all',
                label: `All Experiences (${allSessions.length} slots)`
              },
              ...experienceList.map((exp) => ({
                value: exp.id,
                label: exp.title,
                subtitle: `${exp.location?.city || 'Pune'} · ${(exp.sessions || []).length} slots`,
                image: exp.images?.[0]
              }))
            ]}
          />
        </div>
      </div>

      {/* Chronologically Grouped Sessions */}
      {groupedByDate.length === 0 ? (
        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-12 text-center space-y-3">
          <Calendar className="w-8 h-8 text-[#5C564E]/60 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#1A1816]">No sessions match this filter</p>
            <p className="text-xs text-[#5C564E]">
              Schedule a new weekend slot or switch filters to see other cohorts.
            </p>
          </div>
          <button
            type="button"
            onClick={openScheduleModal}
            className="inline-flex items-center gap-1.5 bg-[#1A1816] text-white rounded-full px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
            <span>Schedule Session</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.isoDate} className="space-y-3">
              {/* Date Group Header */}
              <div className="flex items-center gap-2 px-2">
                {group.isLiveDay && <span className="w-2 h-2 rounded-full bg-[#00A8C6]" />}
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5C564E]">
                  {group.label}
                </h2>
                <span className="text-[11px] font-bold text-[#5C564E]/75">
                  ({group.items.length} {group.items.length === 1 ? 'session' : 'sessions'})
                </span>
              </div>

              <div className="rounded-[28px] bg-[#EFECE6]/70 p-3.5 space-y-3">
                {group.items.map((sess) => {
                  const totalCap = sess.totalCapacity || 12;
                  const booked = sess.registeredCount || 0;
                  const spotsLeft =
                    typeof sess.availableSpots === 'number'
                      ? sess.availableSpots
                      : Math.max(0, totalCap - booked);
                  const fillPercent = totalCap > 0 ? Math.min(100, Math.round((booked / totalCap) * 100)) : 0;
                  const isOpen = sess.status === 'OPEN';
                  const badge = getCalendarBadgeParts(sess.date, sess.isoDate);

                  return (
                    <div
                      key={sess.id}
                      className="bg-white rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative"
                    >
                      {/* Left: Thumbnail + Date Badge + Experience Title + Time + Venue */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <img
                          src={sess.experienceImage}
                          alt={sess.experienceTitle}
                          className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                        />

                        <div className="w-12 h-14 rounded-2xl bg-[#F7E7C8] flex flex-col items-center justify-center shrink-0">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[#5C564E] leading-none">
                            {badge.month}
                          </span>
                          <span className="font-hero-display text-lg font-extrabold text-[#1A1816] leading-tight">
                            {badge.day}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-extrabold text-sm sm:text-base text-[#1A1816] truncate">
                              {sess.experienceTitle}
                            </span>
                            {isOpen ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[10px] font-bold whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
                                Open
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#5C564E] text-[10px] font-bold whitespace-nowrap">
                                {sess.status === 'SOLD_OUT' ? 'Sold Out' : 'Closed'}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#5C564E]">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#1A1816] whitespace-nowrap">
                              <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
                              {sess.startTime} – {sess.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#5C564E] shrink-0" />
                              <span className="truncate">{sess.venueSummary}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Fixed-Width Seat Capacity Column (Aligned Across All Rows) */}
                      <div className="w-full lg:w-44 shrink-0 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                          Seat Capacity
                        </span>
                        <span className="text-xs font-extrabold text-[#1A1816] block whitespace-nowrap tabular-nums">
                          {booked} / {totalCap} seats ({spotsLeft} left)
                        </span>
                        <div className="h-2.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              fillPercent >= 100 ? 'bg-[#1A1816]' : 'bg-[#00A8C6]'
                            }`}
                            style={{ width: `${fillPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Right: Waitlist Toggle + Check-In CTA + Overflow Menu */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSessionWaitlist(sess)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                            sess.waitlistEnabled
                              ? 'bg-[#00A8C6]/12 text-[#007B91] hover:bg-[#00A8C6]/20'
                              : 'bg-[#EFECE6] text-[#5C564E] hover:bg-[#E5DDD0]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              sess.waitlistEnabled ? 'bg-[#00A8C6]' : 'bg-[#5C564E]/50'
                            }`}
                          />
                          Waitlist: {sess.waitlistEnabled ? 'On' : 'Off'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenSessionCheckIn?.(sess.id)}
                          className="inline-flex items-center gap-1.5 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <span>Check-In</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                        </button>

                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenMenuId((prev) => (prev === sess.id ? null : sess.id))}
                            aria-label="More session actions"
                            className="p-2 rounded-full border border-[#1A1816]/12 hover:border-[#1A1816] text-[#1A1816] transition-colors cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>

                          {openMenuId === sess.id && (
                            <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#1A1816]/12 rounded-2xl shadow-xl p-1.5 z-30 space-y-0.5 text-xs font-semibold">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleDuplicateNextWeek(sess);
                                }}
                                className="w-full px-3 py-2 rounded-xl text-left text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5 text-[#00A8C6]" />
                                <span>Duplicate (+1 Week)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openEditModal(sess);
                                }}
                                className="w-full px-3 py-2 rounded-xl text-left text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#00A8C6]" />
                                <span>Edit Time / Seats</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  toggleSessionStatus(sess);
                                }}
                                className="w-full px-3 py-2 rounded-xl text-left text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2 cursor-pointer"
                              >
                                {isOpen ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Close Bookings</span>
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Reopen Bookings</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* SCHEDULE SESSION MODAL */}
      <AnimatePresence>
        {isComposerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsComposerOpen(false)}
            className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-xl w-full p-6 sm:p-7 space-y-5 shadow-2xl overflow-visible"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] block">
                    New Weekend Slot
                  </span>
                  <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                    Schedule Session
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddSession} noValidate className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Experience *
                  </label>
                  <CustomSelect
                    ariaLabel="Select experience"
                    value={composerExpId}
                    onChange={(nextExpId) => {
                      setComposerExpId(nextExpId);
                      setFieldErrors((prev) => ({ ...prev, experience: '' }));
                      const matched = experienceList.find((ex) => ex.id === nextExpId);
                      if (matched) {
                        const cap = parseInt(String(matched.groupSize || '').replace(/\D+/g, ''), 10);
                        setMaxAttendees(String(cap > 0 ? cap : 12));
                        setPriceOverride(String(matched.price || 799));
                        setFieldErrors((prev) => ({ ...prev, seats: '', price: '' }));
                      }
                    }}
                    variant="white"
                    shape="field"
                    triggerClassName="border border-[#1A1816]/15 font-bold text-sm py-2.5"
                    options={experienceList.map((exp) => ({
                      value: exp.id,
                      label: exp.title,
                      subtitle: exp.location?.city || 'Pune',
                      image: exp.images?.[0]
                    }))}
                  />
                  {fieldErrors.experience && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                      {fieldErrors.experience}
                    </p>
                  )}
                </div>

                {/* QUICK START Presets */}
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                    Quick Start
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {weekendPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleStartDateChange(preset.isoStr)}
                        className={`py-2 px-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          sessionDateIso === preset.isoStr
                            ? 'bg-[#1A1816] text-white'
                            : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Luma / Google Calendar Compact Start & End Rows */}
                <div className="bg-white border border-[#1A1816]/10 rounded-2xl p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5">
                    <span className="sm:col-span-2 text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                      Start
                    </span>
                    <div className="sm:col-span-6">
                      <DatePickerField
                        ariaLabel="Start date"
                        value={sessionDateIso}
                        onChange={handleStartDateChange}
                        minIso={todayIso}
                        maxIso={maxHorizonIso}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <TimePickerField
                        ariaLabel="Start time"
                        value={startTime24}
                        onChange={handleStartTimeChange}
                        direction="auto"
                        align="right"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5">
                    <span className="sm:col-span-2 text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                      End
                    </span>
                    <div className="sm:col-span-6">
                      <DatePickerField
                        ariaLabel="End date"
                        value={endDateIso}
                        onChange={(nextEnd) => {
                          setEndDateIso(nextEnd);
                          setFormError('');
                        }}
                        minIso={sessionDateIso}
                        maxIso={addDaysToIsoDate(sessionDateIso, 3)}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <TimePickerField
                        ariaLabel="End time"
                        value={endTime24}
                        onChange={handleEndTimeChange}
                        direction="auto"
                        align="right"
                      />
                    </div>
                  </div>

                  {/* Live Duration Pill + Overnight / >12h Guardrail Note */}
                  <div className="sm:pl-[16.666%] pt-0.5 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                          !composerWindowEval.valid
                            ? 'bg-[#FDF2F2] text-[#C53030]'
                            : composerWindowEval.daySpan > 0
                              ? 'bg-[#E0F2FE] text-[#007B91]'
                              : 'bg-[#FAF9F6] text-[#1A1816] border border-[#1A1816]/10'
                        }`}
                      >
                        <span>↳ {formatDurationSummary(composerWindowEval.minutes, composerWindowEval.daySpan)}</span>
                      </span>
                    </div>

                    {composerWindowEval.valid &&
                      composerWindowEval.minutes > LONG_DURATION_WARNING_MINUTES && (
                        <p className="text-[11px] font-semibold text-[#9A5B13] bg-[#FFF7E6] border border-[#E5C88B] rounded-xl px-3 py-1.5">
                          {Math.round(composerWindowEval.minutes / 60)}-hour cohort — confirm this is an overnight or multi-day experience.
                        </p>
                      )}
                  </div>
                </div>

                {/* Seats & Price */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Seats * <span className="font-medium normal-case">(Default: {composerExpDefaults.defaultCap})</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={maxAttendees}
                      onChange={(e) => {
                        const v = e.target.value;
                        setMaxAttendees(v);
                        setFieldErrors((prev) => ({ ...prev, seats: validateSeatsInput(v) }));
                      }}
                      onBlur={() =>
                        setFieldErrors((prev) => ({ ...prev, seats: validateSeatsInput(maxAttendees) }))
                      }
                      className={`w-full bg-white border rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#1A1816] focus:outline-none ${
                        fieldErrors.seats
                          ? 'border-[#C53030] focus:border-[#C53030]'
                          : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                      }`}
                    />
                    {fieldErrors.seats && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {fieldErrors.seats}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Price ₹ * <span className="font-medium normal-case">(Default: {composerExpDefaults.defaultPrice})</span>
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={priceOverride}
                      onChange={(e) => {
                        const v = e.target.value;
                        setPriceOverride(v);
                        setFieldErrors((prev) => ({ ...prev, price: validatePriceInput(v) }));
                      }}
                      onBlur={() =>
                        setFieldErrors((prev) => ({ ...prev, price: validatePriceInput(priceOverride) }))
                      }
                      className={`w-full bg-white border rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#1A1816] focus:outline-none ${
                        fieldErrors.price
                          ? 'border-[#C53030] focus:border-[#C53030]'
                          : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                      }`}
                    />
                    {fieldErrors.price && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {fieldErrors.price}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-[#1A1816]">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={repeatNextWeekend}
                    onClick={() => setRepeatNextWeekend((v) => !v)}
                    className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        repeatNextWeekend
                          ? 'bg-[#1A1816] text-white'
                          : 'bg-[#EFECE6] text-transparent border border-[#1A1816]/20 group-hover:border-[#1A1816]/45'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Repeat next weekend (+7 days)</span>
                  </button>

                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={waitlistEnabled}
                    onClick={() => setWaitlistEnabled((v) => !v)}
                    className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        waitlistEnabled
                          ? 'bg-[#1A1816] text-white'
                          : 'bg-[#EFECE6] text-transparent border border-[#1A1816]/20 group-hover:border-[#1A1816]/45'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Enable waitlist when full</span>
                  </button>
                </div>

                {(formError || !composerWindowEval.valid) && (
                  <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError || composerWindowEval.error}</span>
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsComposerOpen(false)}
                    className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      !composerWindowEval.valid ||
                      Boolean(fieldErrors.experience || fieldErrors.seats || fieldErrors.price)
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] disabled:opacity-45 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
                    <span>{repeatNextWeekend ? 'Schedule 2 Slots' : 'Schedule Session'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT TIME / SEATS MODAL */}
      {editingSession && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-lg w-full p-6 space-y-4 shadow-2xl overflow-visible">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  Edit Time &amp; Seats
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  {editingSession.experienceTitle} · {editingSession.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSessionEdit} noValidate className="space-y-3.5">
              <div className="bg-white border border-[#1A1816]/10 rounded-2xl p-3.5 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                  <span className="sm:col-span-2 text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                    Start
                  </span>
                  <div className="sm:col-span-6">
                    <DatePickerField
                      ariaLabel="Edit start date"
                      value={editStartDateIso}
                      onChange={handleEditStartDateChange}
                      minIso={todayIso}
                      maxIso={maxHorizonIso}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <TimePickerField
                      ariaLabel="Edit start time"
                      value={editStart24}
                      onChange={handleEditStartTimeChange}
                      direction="auto"
                      align="right"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                  <span className="sm:col-span-2 text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                    End
                  </span>
                  <div className="sm:col-span-6">
                    <DatePickerField
                      ariaLabel="Edit end date"
                      value={editEndDateIso}
                      onChange={(nextEnd) => {
                        setEditEndDateIso(nextEnd);
                        setEditError('');
                      }}
                      minIso={editStartDateIso}
                      maxIso={addDaysToIsoDate(editStartDateIso, 3)}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <TimePickerField
                      ariaLabel="Edit end time"
                      value={editEnd24}
                      onChange={handleEditEndTimeChange}
                      direction="auto"
                      align="right"
                    />
                  </div>
                </div>

                <div className="sm:pl-[16.666%] pt-0.5 space-y-1">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold ${
                      !editWindowEval.valid
                        ? 'bg-[#FDF2F2] text-[#C53030]'
                        : editWindowEval.daySpan > 0
                          ? 'bg-[#E0F2FE] text-[#007B91]'
                          : 'bg-[#FAF9F6] text-[#1A1816] border border-[#1A1816]/10'
                    }`}
                  >
                    ↳ {formatDurationSummary(editWindowEval.minutes, editWindowEval.daySpan)}
                  </span>
                  {editWindowEval.valid &&
                    editWindowEval.minutes > LONG_DURATION_WARNING_MINUTES && (
                      <p className="text-[11px] font-semibold text-[#9A5B13] bg-[#FFF7E6] border border-[#E5C88B] rounded-xl px-3 py-1.5">
                        {Math.round(editWindowEval.minutes / 60)}-hour cohort — confirm this is an overnight or multi-day experience.
                      </p>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Seat Capacity *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editSeats}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditSeats(v);
                      setEditFieldErrors((prev) => ({
                        ...prev,
                        seats: validateSeatsInput(v, { minBooked: editingSession.registeredCount || 0 })
                      }));
                    }}
                    onBlur={() =>
                      setEditFieldErrors((prev) => ({
                        ...prev,
                        seats: validateSeatsInput(editSeats, { minBooked: editingSession.registeredCount || 0 })
                      }))
                    }
                    className={`w-full bg-white border rounded-2xl px-3.5 py-2.5 text-sm font-bold text-[#1A1816] focus:outline-none ${
                      editFieldErrors.seats
                        ? 'border-[#C53030] focus:border-[#C53030]'
                        : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                    }`}
                  />
                  {editFieldErrors.seats && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                      {editFieldErrors.seats}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Price ₹ *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={editPrice}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditPrice(v);
                      setEditFieldErrors((prev) => ({
                        ...prev,
                        price: validatePriceInput(v)
                      }));
                    }}
                    onBlur={() =>
                      setEditFieldErrors((prev) => ({
                        ...prev,
                        price: validatePriceInput(editPrice)
                      }))
                    }
                    className={`w-full bg-white border rounded-2xl px-3.5 py-2.5 text-sm font-bold text-[#1A1816] focus:outline-none ${
                      editFieldErrors.price
                        ? 'border-[#C53030] focus:border-[#C53030]'
                        : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                    }`}
                  />
                  {editFieldErrors.price && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                      {editFieldErrors.price}
                    </p>
                  )}
                </div>
              </div>

              {(editError || !editWindowEval.valid) && (
                <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{editError || editWindowEval.error}</span>
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    savingEdit ||
                    !editWindowEval.valid ||
                    Boolean(editFieldErrors.seats || editFieldErrors.price)
                  }
                  className="px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
