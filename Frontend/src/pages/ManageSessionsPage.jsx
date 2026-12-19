import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, Clock, AlertTriangle,
  ChevronLeft, ChevronRight, ArrowRight, Plus, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EXPERIENCES } from '../data/mockData';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { CustomSelect } from '../components/CustomSelect';
import { sessionApi } from '../server';
import {
  isUuid,
  mapSessionFromBackend,
  mapUiStatusToBackend,
  isNetworkOfflineError
} from '../lib/backendSync';

const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CALENDAR_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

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

const formatShortReadableDateFromDate = (d) =>
  `${WEEKDAYS_SHORT[d.getDay()]}, ${pad2(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

const formatTime12h = (time24) => {
  if (!time24 || !time24.includes(':')) return time24;
  const [hhRaw, mm] = time24.split(':').map(Number);
  const period = hhRaw >= 12 ? 'PM' : 'AM';
  const hh12 = hhRaw % 12 === 0 ? 12 : hhRaw % 12;
  return `${pad2(hh12)}:${pad2(mm)} ${period}`;
};

const parseSessionDate = (dateStr) => {
  if (!dateStr) return null;
  const match = dateStr.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const monthIdx = MONTHS.findIndex((m) => m.toLowerCase() === match[2].toLowerCase());
  const year = parseInt(match[3], 10);
  if (monthIdx === -1) return null;
  return new Date(year, monthIdx, day, 12, 0, 0);
};

const getCalendarBadgeParts = (dateStr) => {
  const match = String(dateStr || '').match(/(\d{1,2})\s+([A-Za-z]{3})/);
  if (match) {
    return {
      day: match[1].padStart(2, '0'),
      month: match[2].toUpperCase()
    };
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

const addSevenDaysToIsoDate = (isoStr) => {
  const d = fromIsoDate(isoStr);
  return d ? toIsoDate(addDays(d, 7)) : isoStr;
};

const computeCutoffReadable = (isoDate, startTime24, hoursBefore) => {
  const dt = combineIsoDateAndTime(isoDate, startTime24);
  if (!dt) return '';
  const cutoff = new Date(dt.getTime() - hoursBefore * 60 * 60 * 1000);
  const cutoffTime24 = `${pad2(cutoff.getHours())}:${pad2(cutoff.getMinutes())}`;
  return `${formatShortReadableDateFromDate(cutoff)}, ${formatTime12h(cutoffTime24)}`;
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

// Generate 30-min interval time slots from 06:00 AM to 11:00 PM
const TIME_SLOTS_30M = (() => {
  const slots = [];
  for (let hour = 6; hour <= 23; hour += 1) {
    for (let min = 0; min < 60; min += 30) {
      if (hour === 23 && min > 0) break;
      const value = `${pad2(hour)}:${pad2(min)}`;
      slots.push({ value, label: formatTime12h(value) });
    }
  }
  return slots;
})();

const TIME_OF_DAY_PRESETS = [
  { id: 'morning', label: 'Morning 7 AM', start: '07:00', end: '10:00' },
  { id: 'afternoon', label: 'Afternoon 2 PM', start: '14:00', end: '17:00' },
  { id: 'evening', label: 'Evening 6 PM', start: '18:00', end: '21:00' }
];

const CUTOFF_PRESETS = [
  { id: '24h', label: '24h before', hours: 24 },
  { id: '6h', label: '6h before', hours: 6 },
  { id: '2h', label: '2h before', hours: 2 },
  { id: 'custom', label: 'Custom', hours: null }
];

export const ManageSessionsPage = ({
  experiences,
  selectedExperience,
  currentUser,
  showToast,
  onSelectExperience,
  onUpdateSessions,
  onViewChange,
  onOpenCheckIn
}) => {
  const experienceList = experiences && experiences.length > 0 ? experiences : EXPERIENCES;
  const [currentExp, setCurrentExp] = useState(selectedExperience || experienceList[0]);
  const [sessions, setSessions] = useState(currentExp?.sessions || []);
  const [sessionFilter, setSessionFilter] = useState('all');
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  const todayDateObj = new Date();
  const todayIso = toIsoDate(todayDateObj);
  const weekendPresets = getWeekendPresets();
  const initialDateObj = fromIsoDate(weekendPresets[0].isoStr) || todayDateObj;

  const [sessionDateIso, setSessionDateIso] = useState(weekendPresets[0].isoStr);
  const [calendarMonth, setCalendarMonth] = useState({
    year: initialDateObj.getFullYear(),
    month: initialDateObj.getMonth()
  });
  const [startTime24, setStartTime24] = useState('18:00');
  const [endTime24, setEndTime24] = useState('21:00');
  const [cutoffRule, setCutoffRule] = useState('24h');
  const [customCutoffText, setCustomCutoffText] = useState(() =>
    computeCutoffReadable(weekendPresets[0].isoStr, '18:00', 24)
  );
  const [minAttendees, setMinAttendees] = useState(4);
  const [maxAttendees, setMaxAttendees] = useState(() => {
    const parsedCap = parseInt(String(currentExp?.groupSize || '').replace(/\D+/g, ''), 10);
    return parsedCap > 0 ? parsedCap : 12;
  });
  const [repeatNextWeekend, setRepeatNextWeekend] = useState(false);
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [formError, setFormError] = useState('');

  // Sync if selectedExperience prop changes externally
  useEffect(() => {
    if (!selectedExperience) return;
    setCurrentExp(selectedExperience);
    setSessions(selectedExperience.sessions || []);
  }, [selectedExperience]);

  // Fetch live sessions from Experience microservice (9005) when currentExp is a backend UUID
  useEffect(() => {
    if (!currentExp?.id || !isUuid(currentExp.id)) return undefined;
    let active = true;
    sessionApi
      .getByExperienceId(currentExp.id)
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const mapped = list.map(mapSessionFromBackend).filter(Boolean);
        setSessions(mapped);
        onUpdateSessions?.(currentExp.id, mapped);
      })
      .catch(() => {
        // Keep existing state if backend is offline
      });
    return () => {
      active = false;
    };
  }, [currentExp?.id]);

  // Build set of ISO dates that already have a session scheduled
  const scheduledDateIsoSet = useMemo(() => {
    const set = new Set();
    sessions.forEach((sess) => {
      const parsed = parseSessionDate(sess.date);
      if (parsed) set.add(toIsoDate(parsed));
    });
    return set;
  }, [sessions]);

  // Build calendar cells for current calendarMonth
  const calendarDays = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(year, month, day, 12, 0, 0);
      const isoStr = toIsoDate(d);
      const weekday = d.getDay();
      cells.push({
        day,
        isoStr,
        isPast: isoStr < todayIso,
        isWeekend: weekday === 0 || weekday === 6
      });
    }
    return cells;
  }, [calendarMonth, todayIso]);

  const activeCutoffDisplay = useMemo(() => {
    const matched = CUTOFF_PRESETS.find((r) => r.id === cutoffRule);
    if (matched && matched.hours !== null) {
      return computeCutoffReadable(sessionDateIso, startTime24, matched.hours);
    }
    return customCutoffText;
  }, [cutoffRule, sessionDateIso, startTime24, customCutoffText]);

  const commitSessions = (nextSessions) => {
    setSessions(nextSessions);
    setCurrentExp((prev) => ({ ...prev, sessions: nextSessions }));
    if (onUpdateSessions && currentExp?.id) {
      onUpdateSessions(currentExp.id, nextSessions);
    }
  };

  const handleSwitchExperience = (expId) => {
    const nextExp = experienceList.find((item) => item.id === expId);
    if (!nextExp) return;
    setCurrentExp(nextExp);
    setSessions(nextExp.sessions || []);
    const parsedCap = parseInt(String(nextExp.groupSize || '').replace(/\D+/g, ''), 10);
    if (parsedCap > 0) setMaxAttendees(parsedCap);
    if (onSelectExperience) onSelectExperience(nextExp);
  };

  const handleSelectDateIso = (isoStr) => {
    setSessionDateIso(isoStr);
    const parsed = fromIsoDate(isoStr);
    if (parsed) {
      setCalendarMonth({ year: parsed.getFullYear(), month: parsed.getMonth() });
    }
  };

  const handleShiftMonth = (delta) => {
    setCalendarMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1, 12, 0, 0);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handleAddSession = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!sessionDateIso || !startTime24 || !endTime24) {
      setFormError('Please pick a session date and start/end times.');
      return;
    }

    const startDt = combineIsoDateAndTime(sessionDateIso, startTime24);
    const endDt = combineIsoDateAndTime(sessionDateIso, endTime24);
    if (!startDt || !endDt || endDt <= startDt) {
      setFormError('End time must be after the start time.');
      return;
    }

    const finalCutoff = activeCutoffDisplay.trim();
    if (!finalCutoff) {
      setFormError('Please enter a registration cutoff.');
      return;
    }

    if (minAttendees < 1 || maxAttendees < 1) {
      setFormError('Minimum and maximum attendees must be at least 1.');
      return;
    }
    if (minAttendees > maxAttendees) {
      setFormError('Minimum attendees cannot be greater than maximum capacity.');
      return;
    }

    const baseId = Date.now();
    const primaryLocal = {
      id: `sess-${baseId}`,
      date: formatFullSessionDateFromIso(sessionDateIso),
      startTime: formatTime12h(startTime24),
      endTime: formatTime12h(endTime24),
      startDateTime: `${sessionDateIso}T${startTime24}:00`,
      endDateTime: `${sessionDateIso}T${endTime24}:00`,
      regDeadline: finalCutoff,
      minAttendees,
      availableSpots: maxAttendees,
      totalCapacity: maxAttendees,
      registeredCount: 0,
      status: 'OPEN',
      waitlistEnabled
    };

    const nextWeekIso = addSevenDaysToIsoDate(sessionDateIso);
    const matchedRule = CUTOFF_PRESETS.find((r) => r.id === cutoffRule);
    const nextWeekCutoff =
      matchedRule && matchedRule.hours !== null
        ? computeCutoffReadable(nextWeekIso, startTime24, matchedRule.hours)
        : finalCutoff;

    let created = [primaryLocal];
    if (repeatNextWeekend) {
      created.push({
        ...primaryLocal,
        id: `sess-${baseId + 1}`,
        date: formatFullSessionDateFromIso(nextWeekIso),
        startDateTime: `${nextWeekIso}T${startTime24}:00`,
        endDateTime: `${nextWeekIso}T${endTime24}:00`,
        regDeadline: nextWeekCutoff
      });
    }

    if (isUuid(currentExp?.id)) {
      try {
        const sessionPrice = Number(currentExp.price) || 799;
        const createdPrimaryResp = await sessionApi.create({
          experienceId: currentExp.id,
          startDateTime: `${sessionDateIso}T${startTime24}:00`,
          endDateTime: `${sessionDateIso}T${endTime24}:00`,
          capacity: Number(maxAttendees),
          price: sessionPrice
        });

        const mappedPrimary = {
          ...primaryLocal,
          ...mapSessionFromBackend(createdPrimaryResp),
          regDeadline: finalCutoff,
          minAttendees,
          waitlistEnabled
        };

        const backendCreated = [mappedPrimary];

        if (repeatNextWeekend) {
          const createdNextResp = await sessionApi.create({
            experienceId: currentExp.id,
            startDateTime: `${nextWeekIso}T${startTime24}:00`,
            endDateTime: `${nextWeekIso}T${endTime24}:00`,
            capacity: Number(maxAttendees),
            price: sessionPrice
          });
          backendCreated.push({
            ...primaryLocal,
            ...mapSessionFromBackend(createdNextResp),
            date: formatFullSessionDateFromIso(nextWeekIso),
            regDeadline: nextWeekCutoff,
            minAttendees,
            waitlistEnabled
          });
        }

        created = backendCreated;
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          setFormError(err.message || 'Could not schedule session on backend.');
          return;
        }
      }
    }

    commitSessions([...created, ...sessions]);
    setIsComposerOpen(false);
    if (showToast) {
      showToast(
        repeatNextWeekend
          ? `Added 2 weekend slots starting ${created[0].date}.`
          : `Added session slot for ${created[0].date} (${created[0].startTime}).`
      );
    }
  };

  const toggleSessionStatus = async (id) => {
    const target = sessions.find((s) => s.id === id);
    if (!target) return;
    const nextUiStatus = target.status === 'OPEN' ? 'CLOSED' : 'OPEN';

    if (isUuid(id)) {
      try {
        await sessionApi.update(id, {
          status: mapUiStatusToBackend(nextUiStatus)
        });
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          showToast?.(err.message || 'Failed to update session status.');
          return;
        }
      }
    }

    const nextSessions = sessions.map((s) =>
      s.id === id ? { ...s, status: nextUiStatus } : s
    );
    commitSessions(nextSessions);
  };

  const toggleSessionWaitlist = (id) => {
    const nextSessions = sessions.map((s) =>
      s.id === id ? { ...s, waitlistEnabled: !s.waitlistEnabled } : s
    );
    commitSessions(nextSessions);
  };

  const handleDuplicateNextWeek = async (sess) => {
    const clonedDate = addSevenDaysToString(sess.date);
    const totalCap = sess.totalCapacity || 12;
    let clonedSession = {
      ...sess,
      id: `sess-${Date.now()}`,
      date: clonedDate,
      registeredCount: 0,
      availableSpots: totalCap,
      status: 'OPEN'
    };

    if (isUuid(currentExp?.id)) {
      try {
        const parsedBase = parseSessionDate(sess.date);
        const baseIso = sess.startDateTime
          ? String(sess.startDateTime).slice(0, 10)
          : parsedBase
            ? toIsoDate(parsedBase)
            : sessionDateIso;
        const nextIso = addSevenDaysToIsoDate(baseIso);
        const startClock = sess.startDateTime
          ? String(sess.startDateTime).slice(11, 19)
          : `${startTime24}:00`;
        const endClock = sess.endDateTime
          ? String(sess.endDateTime).slice(11, 19)
          : `${endTime24}:00`;

        const resp = await sessionApi.create({
          experienceId: currentExp.id,
          startDateTime: `${nextIso}T${startClock}`,
          endDateTime: `${nextIso}T${endClock}`,
          capacity: Number(totalCap),
          price: Number(sess.price ?? currentExp.price) || 799
        });
        clonedSession = {
          ...clonedSession,
          ...mapSessionFromBackend(resp)
        };
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          showToast?.(err.message || 'Could not duplicate session on backend.');
          return;
        }
      }
    }

    commitSessions([clonedSession, ...sessions]);
    if (showToast) {
      showToast(`Duplicated slot for ${clonedDate}.`);
    }
  };

  const hostNavTabs = [
    { id: 'dashboard', label: 'Command Center' },
    { id: 'create-experience', label: 'Create Experience' },
    { id: 'manage-sessions', label: 'Manage Sessions' }
  ];

  const hostDisplayName = currentUser?.name || 'Parth Deshmukh';
  const cityDisplay = currentExp?.location?.city || 'Pune';

  const openSlotsCount = sessions.filter((s) => s.status === 'OPEN').length;
  const totalBooked = sessions.reduce((acc, s) => acc + (s.registeredCount || 0), 0);
  const totalCapacity = sessions.reduce((acc, s) => acc + (s.totalCapacity || 0), 0);
  const avgFill = totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

  const filteredSessions = sessions.filter((s) => {
    if (sessionFilter === 'open') return s.status === 'OPEN';
    if (sessionFilter === 'closed') return s.status === 'CLOSED' || s.status === 'SOLD_OUT';
    return true;
  });

  const experienceOptions = useMemo(
    () =>
      experienceList.map((exp) => ({
        value: exp.id,
        label: exp.title,
        image: exp.images?.[0] || '/media/exp-boardgames.jpg',
        subtitle: `${exp.location?.city || 'Pune'} · ${exp.categoryLabel || exp.category || 'Experience'}`
      })),
    [experienceList]
  );

  const inputClass =
    'w-full px-4 py-3 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-xs sm:text-sm text-[#1A1816] font-medium transition-colors';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-4 pb-6 space-y-6">
      {/* Host Sub-Navigation Pill */}
      {onViewChange && (
        <div className="flex justify-start">
          <ContinuousTabs
            tabs={hostNavTabs}
            activeId="manage-sessions"
            onChange={(id) => onViewChange(id)}
            layoutId="host-workspace-tabs"
          />
        </div>
      )}

      {/* Comfortable Breathable Warm Sand Studio Header */}
      <div className="bg-[#F7E7C8] rounded-[28px] px-7 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="min-w-0 flex-1 flex items-center gap-4">
          <img
            src={currentExp?.images?.[0] || '/media/exp-boardgames.jpg'}
            alt={currentExp?.title || 'Experience'}
            className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
          />

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] truncate">
              Session Studio · {cityDisplay} · {hostDisplayName}
            </div>

            <div className="max-w-xl w-full min-w-0">
              <CustomSelect
                ariaLabel="Switch Experience"
                options={experienceOptions}
                value={currentExp?.id || ''}
                onChange={handleSwitchExperience}
                variant="white"
                shape="pill"
                size="lg"
                triggerClassName="px-4 py-3"
                menuClassName="w-full min-w-[280px] sm:min-w-[420px]"
              />
            </div>
          </div>
        </div>

        <div className="shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-4">
          <span className="text-xs sm:text-sm font-bold text-[#5C564E] whitespace-nowrap">
            {openSlotsCount} Open · {totalBooked}/{totalCapacity} Seats · {avgFill}% Fill
          </span>

          <button
            type="button"
            onClick={() => {
              setFormError('');
              setIsComposerOpen((v) => !v);
            }}
            className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-6 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            {isComposerOpen ? (
              <>
                <X className="w-4 h-4 text-[#F7E7C8]" />
                <span>Close Studio</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-[#F7E7C8]" />
                <span>Schedule Session</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* INLINE EXPANDABLE "SCHEDULE NEW SESSION" STUDIO */}
      <AnimatePresence initial={false}>
        {isComposerOpen && (
          <motion.div
            key="inline-session-composer"
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{
              opacity: 1,
              height: 'auto',
              transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
              transitionEnd: { overflow: 'visible' }
            }}
            exit={{
              opacity: 0,
              height: 0,
              overflow: 'hidden',
              transition: { duration: 0.2, ease: 'easeIn' }
            }}
            className="mb-6"
          >
            <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-6">
            {/* Composer Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFECE6]">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A8C6] block">
                  New Session Slot · {cityDisplay}
                </span>
                <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                  Schedule New Session
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
              >
                <span>Cancel</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleAddSession} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN (lg:col-span-5): QUICK WEEKEND PICKS + CUSTOM REACT MINI-CALENDAR */}
              <div className="lg:col-span-5 space-y-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {weekendPresets.map((preset) => {
                    const isActive = sessionDateIso === preset.isoStr;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectDateIso(preset.isoStr)}
                        className={`py-2 px-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1A1816] text-white'
                            : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Built-in Interactive Month Calendar */}
                <div className="bg-[#EFECE6]/60 rounded-[22px] p-4 space-y-3">
                  {/* Month Navigation Header */}
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-sm sm:text-base font-extrabold text-[#1A1816]">
                      {MONTHS_FULL[calendarMonth.month]} {calendarMonth.year}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleShiftMonth(-1)}
                        aria-label="Previous month"
                        className="w-8 h-8 rounded-full bg-white hover:bg-[#F7E7C8] text-[#1A1816] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShiftMonth(1)}
                        aria-label="Next month"
                        className="w-8 h-8 rounded-full bg-white hover:bg-[#F7E7C8] text-[#1A1816] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Weekday Row */}
                  <div className="grid grid-cols-7 gap-1">
                    {CALENDAR_HEADERS.map((wd) => (
                      <div
                        key={wd}
                        className="text-center text-[11px] font-bold text-[#5C564E] py-1"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty-${idx}`} className="h-10" />;
                      }

                      const isSelected = cell.isoStr === sessionDateIso;
                      const hasScheduled = scheduledDateIsoSet.has(cell.isoStr);

                      return (
                        <button
                          key={cell.isoStr}
                          type="button"
                          disabled={cell.isPast}
                          onClick={() => handleSelectDateIso(cell.isoStr)}
                          className={`relative h-10 w-full flex flex-col items-center justify-center rounded-full text-xs transition-all duration-150 ${
                            cell.isPast
                              ? 'opacity-30 pointer-events-none text-[#5C564E]'
                              : isSelected
                                ? 'bg-[#1A1816] text-white font-extrabold cursor-pointer'
                                : cell.isWeekend
                                  ? 'bg-[#F7E7C8]/70 hover:bg-[#F7E7C8] text-[#1A1816] font-semibold cursor-pointer'
                                  : 'hover:bg-white text-[#1A1816] font-medium cursor-pointer'
                          }`}
                        >
                          <span className="leading-none">{cell.day}</span>
                          {hasScheduled && (
                            <span
                              className="w-1 h-1 rounded-full bg-[#00A8C6] mt-0.5"
                              title="Session already scheduled on this date"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-1 px-1 text-[10px] font-semibold text-[#5C564E]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F7E7C8]" />
                      Weekends highlighted
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
                      Existing slot
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN (lg:col-span-7): SELECTED DATE, 30M TIME PICKERS, CUTOFF, CAPACITY & TOGGLES */}
              <div className="lg:col-span-7 space-y-5">
                {/* Selected Date Summary */}
                <div className="bg-[#FAF9F6] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#00A8C6] shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block leading-none">
                        Selected Date
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-[#1A1816]">
                        {formatFullSessionDateFromIso(sessionDateIso)}
                      </span>
                    </div>
                  </div>
                  {scheduledDateIsoSet.has(sessionDateIso) && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[11px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
                      Has existing slot
                    </span>
                  )}
                </div>

                {/* Time-of-Day Presets + Clean 30-Min Time Dropdowns */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`${labelClass} mb-0`}>Session Time *</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TIME_OF_DAY_PRESETS.map((slot) => {
                        const isMatched = startTime24 === slot.start && endTime24 === slot.end;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => {
                              setStartTime24(slot.start);
                              setEndTime24(slot.end);
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                              isMatched
                                ? 'bg-[#00A8C6] text-white'
                                : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                        Start Time
                      </span>
                      <CustomSelect
                        ariaLabel="Start Time"
                        icon={Clock}
                        options={TIME_SLOTS_30M}
                        value={startTime24}
                        onChange={setStartTime24}
                        variant="field"
                        shape="field"
                        size="md"
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                        End Time
                      </span>
                      <CustomSelect
                        ariaLabel="End Time"
                        icon={Clock}
                        options={TIME_SLOTS_30M}
                        value={endTime24}
                        onChange={setEndTime24}
                        variant="field"
                        shape="field"
                        size="md"
                      />
                    </div>
                  </div>
                </div>

                {/* Registration Cutoff Pills (Reveal custom input only when Custom is active) */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={`${labelClass} mb-0`}>Registration Cutoff *</label>
                    {cutoffRule !== 'custom' && (
                      <span className="text-[11px] font-semibold text-[#5C564E]">
                        Closes: {activeCutoffDisplay}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CUTOFF_PRESETS.map((rule) => {
                      const isActive = cutoffRule === rule.id;
                      return (
                        <button
                          key={rule.id}
                          type="button"
                          onClick={() => {
                            if (rule.id === 'custom' && cutoffRule !== 'custom') {
                              setCustomCutoffText(activeCutoffDisplay);
                            }
                            setCutoffRule(rule.id);
                          }}
                          className={`py-2 px-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#1A1816] text-white'
                              : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                          }`}
                        >
                          {rule.label}
                        </button>
                      );
                    })}
                  </div>

                  {cutoffRule === 'custom' && (
                    <input
                      type="text"
                      required
                      placeholder="e.g. Fri, 18 Dec 2026, 04:00 PM"
                      value={customCutoffText}
                      onChange={(e) => setCustomCutoffText(e.target.value)}
                      className={inputClass}
                    />
                  )}
                </div>

                {/* Min Attendees & Max Capacity */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Min Attendees</label>
                    <input
                      type="number"
                      min="1"
                      value={minAttendees}
                      onChange={(e) => setMinAttendees(parseInt(e.target.value, 10) || 1)}
                      className={`${inputClass} font-bold`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Max Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={maxAttendees}
                      onChange={(e) => setMaxAttendees(parseInt(e.target.value, 10) || 1)}
                      className={`${inputClass} font-bold`}
                    />
                  </div>
                </div>

                {formError && (
                  <div className="p-3 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Bottom Row: Inline Toggles + Primary Submit Pill */}
                <div className="pt-2 border-t border-[#EFECE6] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={repeatNextWeekend}
                      onClick={() => setRepeatNextWeekend((v) => !v)}
                      className="inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                          repeatNextWeekend ? 'bg-[#00A8C6]' : 'bg-[#E5DDD0]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-200 ${
                            repeatNextWeekend ? 'translate-x-[18px]' : 'translate-x-[2px]'
                          }`}
                        />
                      </span>
                      <span className="text-xs font-bold text-[#1A1816]">
                        Repeat next weekend (+7 days)
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={waitlistEnabled}
                      onClick={() => setWaitlistEnabled((v) => !v)}
                      className="inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                          waitlistEnabled ? 'bg-[#00A8C6]' : 'bg-[#E5DDD0]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-200 ${
                            waitlistEnabled ? 'translate-x-[18px]' : 'translate-x-[2px]'
                          }`}
                        />
                      </span>
                      <span className="text-xs font-bold text-[#1A1816]">
                        Enable Waitlist when full
                      </span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4 text-[#F7E7C8]" />
                    <span>{repeatNextWeekend ? 'Add 2 Session Slots' : 'Add Session Slot'}</span>
                  </button>
                </div>
              </div>
            </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL-WIDTH SCHEDULED SESSIONS LIST */}
      <div className="w-full space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816]">
              Scheduled Sessions ({filteredSessions.length})
            </h1>
            <span className="text-xs text-[#5C564E]">
              Manage active weekend slots, toggle waitlists, or launch guest check-in
            </span>
          </div>

          <ContinuousTabs
            tabs={[
              { id: 'all', label: 'All Slots' },
              { id: 'open', label: 'Open' },
              { id: 'closed', label: 'Closed' }
            ]}
            activeId={sessionFilter}
            onChange={setSessionFilter}
            layoutId="sessions-filter-pill"
            className="h-10 shrink-0"
          />
        </div>

        <AnimatePresence mode="popLayout">
          {filteredSessions.length === 0 ? (
            <motion.div
              key="empty-sessions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-[#EFECE6]/70 rounded-[28px] p-12 text-center space-y-3"
            >
              <Calendar className="w-8 h-8 text-[#5C564E]/60 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#1A1816]">No sessions match this filter</p>
                <p className="text-xs text-[#5C564E]">
                  Add a new weekend slot to make this experience bookable on Discover.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setIsComposerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
                <span>Schedule Session</span>
              </button>
            </motion.div>
          ) : (
            <div className="rounded-[28px] bg-[#EFECE6]/70 p-3.5 space-y-3">
              {filteredSessions.map((sess) => {
                const totalCap = sess.totalCapacity || 12;
                const booked = sess.registeredCount || 0;
                const spotsLeft =
                  typeof sess.availableSpots === 'number'
                    ? sess.availableSpots
                    : Math.max(0, totalCap - booked);
                const fillPercent = totalCap > 0 ? Math.min(100, Math.round((booked / totalCap) * 100)) : 0;
                const isOpen = sess.status === 'OPEN';
                const badge = getCalendarBadgeParts(sess.date);

                return (
                  <motion.div
                    key={sess.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="bg-white rounded-[22px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    {/* Left: Warm Sand Calendar Badge + Date / Time / Status */}
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-2xl bg-[#F7E7C8] flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] leading-none">
                          {badge.month}
                        </span>
                        <span className="font-hero-display text-xl font-extrabold text-[#1A1816] leading-tight mt-0.5">
                          {badge.day}
                        </span>
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm sm:text-base text-[#1A1816]">
                            {sess.date}
                          </span>
                          {isOpen ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[11px] font-bold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
                              Open
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#5C564E] text-[11px] font-bold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#5C564E]/60" />
                              {sess.status === 'SOLD_OUT' ? 'Sold Out' : 'Closed'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#5C564E]">
                          {sess.startTime} – {sess.endTime}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Seat Capacity Bar */}
                    <div className="flex-1 lg:max-w-sm w-full space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                          Seat Capacity
                        </span>
                        <span className="font-extrabold text-[#1A1816] whitespace-nowrap">
                          {booked} / {totalCap} seats ({spotsLeft} left)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            fillPercent >= 100 ? 'bg-[#1A1816]' : 'bg-[#00A8C6]'
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Right: Clean Row Actions */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSessionWaitlist(sess.id)}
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

                      {onOpenCheckIn && (
                        <button
                          type="button"
                          onClick={onOpenCheckIn}
                          className="inline-flex items-center gap-1.5 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <span>Check-In</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDuplicateNextWeek(sess)}
                        className="px-3.5 py-2 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        +1 Week
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSessionStatus(sess.id)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          isOpen
                            ? 'bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816]'
                            : 'bg-[#F7E7C8] hover:bg-[#EFECE6] text-[#1A1816]'
                        }`}
                      >
                        {isOpen ? 'Close' : 'Reopen'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
