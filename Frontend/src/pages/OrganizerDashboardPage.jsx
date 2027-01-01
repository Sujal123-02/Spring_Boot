import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  ArrowRight,
  Trash2,
  QrCode,
  Plus,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Users,
  Bell,
  FileEdit,
  ShieldCheck,
  Landmark
} from 'lucide-react';
import { motion } from 'framer-motion';
import { MOCK_ORGANIZER_DATA, EXPERIENCES } from '../data/mockData';
import { bookingApi, checkInApi, communityApi, organizerApi } from '../server';
import { isUuid, toBackendUuid } from '../lib/backendSync';
import { CustomSelect } from '../components/CustomSelect';

const PLATFORM_FEE_RATE = 0.05; // Matches Payouts & KYC: 5% platform fee per confirmed paid seat

const BANK_PREFIX_MAP = {
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  SBIN: 'State Bank of India',
  AXIS: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
  UTIB: 'Axis Bank',
  PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda',
  CNRB: 'Canara Bank',
  IDFB: 'IDFC FIRST Bank',
  YESB: 'Yes Bank',
  INDB: 'IndusInd Bank'
};

const getBankShortName = (ifsc = '') => {
  const prefix = String(ifsc).toUpperCase().slice(0, 4);
  return BANK_PREFIX_MAP[prefix] || (prefix ? `${prefix} Bank` : 'Bank');
};

const parseSessionDates = (sess, index, isMockFallback) => {
  const now = new Date();
  if (sess.startDateTime) {
    const start = new Date(sess.startDateTime);
    const end = sess.endDateTime
      ? new Date(sess.endDateTime)
      : new Date(start.getTime() + 3 * 3600 * 1000);
    if (!Number.isNaN(start.getTime())) {
      const isLive = now >= start && now <= end;
      const isToday = start.toDateString() === now.toDateString();
      const diffDays = (start.getTime() - now.getTime()) / (24 * 3600 * 1000);
      const dayOfWeek = start.getDay();
      const isThisWeekend =
        isLive ||
        isToday ||
        (diffDays >= -0.5 && diffDays <= 6.5 && (dayOfWeek === 0 || dayOfWeek === 6 || diffDays <= 3));
      const isUpcoming = end.getTime() >= now.getTime() && sess.status !== 'CLOSED' && sess.status !== 'CANCELLED';
      return { isLive, isToday, isThisWeekend, isUpcoming, sortTs: start.getTime() };
    }
  }
  if (isMockFallback) {
    return {
      isLive: index === 0,
      isToday: index === 0,
      isThisWeekend: index <= 1,
      isUpcoming: true,
      sortTs: now.getTime() + index * 86400000
    };
  }
  return {
    isLive: false,
    isToday: false,
    isThisWeekend: true,
    isUpcoming: sess.status !== 'CLOSED' && sess.status !== 'CANCELLED',
    sortTs: now.getTime() + index * 86400000
  };
};

const formatNextMondayLabel = () => {
  const d = new Date();
  const daysUntilMon = (8 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + daysUntilMon);
  return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
};

export const OrganizerDashboardPage = ({
  currentUser,
  experiences = [],
  showToast,
  mode = 'overview', // 'overview' (/host/studio) | 'polls' (/host/polls)
  onViewChange,
  onOpenSessionCheckIn,
  onOpenHostProfile
}) => {
  const [hostProfile, setHostProfile] = useState(null);
  const [hostOrganizerId, setHostOrganizerId] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [kycDocuments, setKycDocuments] = useState([]);
  const [checkedCountBySession, setCheckedCountBySession] = useState({});
  const [recentActivity, setRecentActivity] = useState([]);
  const [cohortTab, setCohortTab] = useState(null); // 'live' | 'weekend' | 'upcoming'

  // Organizer Community Polls State
  const [hostPolls, setHostPolls] = useState([]);
  const [hostClubs, setHostClubs] = useState([]);
  const [pollForm, setPollForm] = useState({
    city: 'Pune',
    clubId: '',
    question: '',
    opt1: '',
    opt2: '',
    opt3: ''
  });
  const [creatingPoll, setCreatingPoll] = useState(false);

  const hostUuid = toBackendUuid(currentUser?.id, 'HOST');

  useEffect(() => {
    let active = true;
    if (!isUuid(currentUser?.id)) return undefined;
    organizerApi
      .getByUserId(currentUser.id, currentUser?.token)
      .then(async (org) => {
        if (!active || !org) return;
        setHostProfile(org);
        if (org.organizerId) {
          setHostOrganizerId(org.organizerId);
          const [banks, docs] = await Promise.all([
            organizerApi.getBankAccounts(org.organizerId, currentUser?.token).catch(() => []),
            organizerApi.getDocuments(org.organizerId, currentUser?.token).catch(() => [])
          ]);
          if (!active) return;
          if (Array.isArray(banks)) setBankAccounts(banks);
          if (Array.isArray(docs)) setKycDocuments(docs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.token]);

  const ownedExperiences = useMemo(() => {
    if (isUuid(currentUser?.id)) {
      if (!hostOrganizerId) return [];
      return (experiences || []).filter(
        (exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId
      );
    }
    const source = experiences && experiences.length > 0 ? experiences : EXPERIENCES;
    if (!hostOrganizerId) return source;
    const owned = source.filter(
      (exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId
    );
    return owned.length > 0 ? owned : source;
  }, [experiences, hostOrganizerId, currentUser?.id]);

  const { sessionsList, isUsingMockFallback } = useMemo(() => {
    const liveHostSessions = [];
    ownedExperiences.forEach((exp) => {
      if (Array.isArray(exp.sessions)) {
        exp.sessions.forEach((s) => {
          const cap = s.capacity || s.totalCapacity || 12;
          const booked =
            s.registeredCount ??
            Math.max(0, cap - (s.availableSeats ?? s.availableSpots ?? cap));
          liveHostSessions.push({
            id: s.sessionId || s.id,
            experienceId: exp.id,
            title: exp.title,
            image: exp.images?.[0] || '/media/exp-trek.jpg',
            date: s.date || 'Weekend Cohort',
            time:
              s.time ||
              (s.startTime && s.endTime
                ? `${s.startTime} – ${s.endTime}`
                : s.startTime || '06:30 AM'),
            startDateTime: s.startDateTime,
            endDateTime: s.endDateTime,
            venue: exp.location?.venueName
              ? `${exp.location.venueName}${exp.location.city ? `, ${exp.location.city}` : ''}`
              : 'Pune & Mumbai',
            city: exp.location?.city || 'Pune',
            registeredCount: booked,
            capacity: cap,
            price: s.price ?? exp.price ?? 799,
            status: s.status || 'OPEN'
          });
        });
      }
    });

    const usingMock = !isUuid(currentUser?.id) && liveHostSessions.length === 0;
    const base = usingMock
      ? MOCK_ORGANIZER_DATA.activeSessions.map((s) => ({
          ...s,
          experienceId: 'exp-mock-1',
          image: '/media/exp-trek.jpg',
          city: 'Pune'
        }))
      : liveHostSessions;

    const enriched = base
      .map((s, idx) => ({
        ...s,
        ...parseSessionDates(s, idx, usingMock)
      }))
      .sort((a, b) => a.sortTs - b.sortTs);

    return { sessionsList: enriched, isUsingMockFallback: usingMock };
  }, [ownedExperiences, currentUser?.id]);

  const liveCohorts = useMemo(
    () => sessionsList.filter((s) => s.isLive),
    [sessionsList]
  );
  const weekendCohorts = useMemo(
    () => sessionsList.filter((s) => s.isThisWeekend),
    [sessionsList]
  );
  const upcomingCohorts = useMemo(
    () => sessionsList.filter((s) => s.isUpcoming),
    [sessionsList]
  );
  const liveOrTodayCohorts = useMemo(
    () => sessionsList.filter((s) => s.isLive || s.isToday),
    [sessionsList]
  );

  // Default filter pill: Live Now if any live session exists, else This Weekend
  const resolvedCohortTab = useMemo(() => {
    if (cohortTab === 'live' && liveCohorts.length === 0) {
      return weekendCohorts.length > 0 ? 'weekend' : 'upcoming';
    }
    if (cohortTab) return cohortTab;
    if (liveCohorts.length > 0) return 'live';
    if (weekendCohorts.length > 0) return 'weekend';
    return 'upcoming';
  }, [cohortTab, liveCohorts.length, weekendCohorts.length]);

  const visibleCohorts = useMemo(() => {
    const bucket =
      resolvedCohortTab === 'live'
        ? liveCohorts
        : resolvedCohortTab === 'weekend'
          ? weekendCohorts
          : upcomingCohorts;
    return bucket.slice(0, 4);
  }, [resolvedCohortTab, liveCohorts, weekendCohorts, upcomingCohorts]);

  // Fetch live check-in counts & recent booking activity across top sessions
  useEffect(() => {
    if (mode !== 'overview') return undefined;
    let active = true;

    const uuidSessions = sessionsList.filter((s) => isUuid(s.id)).slice(0, 4);
    if (uuidSessions.length === 0) {
      if (isUuid(currentUser?.id)) {
        setCheckedCountBySession({});
        setRecentActivity([]);
        return undefined;
      }
      setCheckedCountBySession({
        'sess-1': MOCK_ORGANIZER_DATA.attendeesList.filter((a) => a.checkedIn).length
      });
      setRecentActivity([
        {
          id: 'act-1',
          initials: 'RM',
          text: 'Rohan Mehta booked 2 passes · Sunrise Bouldering & Chemex Lab',
          timeAgo: '14m ago'
        },
        {
          id: 'act-2',
          initials: 'PS',
          text: 'Priya Sharma checked in at ARAI Hills Trailhead',
          timeAgo: '32m ago'
        },
        {
          id: 'act-3',
          initials: 'SJ',
          text: 'Sneha Joshi joined waitlist · Sunrise Bouldering',
          timeAgo: '1h ago'
        },
        {
          id: 'act-4',
          initials: 'PD',
          text: 'Parth Deshmukh booked 1 pass · Sunrise Bouldering',
          timeAgo: '3h ago'
        }
      ]);
      return undefined;
    }

    Promise.all([
      checkInApi.getAll().catch(() => []),
      ...uuidSessions.map((s) =>
        bookingApi
          .getBySessionId(s.id)
          .then((list) => ({ session: s, bookings: Array.isArray(list) ? list : [] }))
          .catch(() => ({ session: s, bookings: [] }))
      )
    ]).then(([checkInsRaw, ...sessionResults]) => {
      if (!active) return;
      const checkInSet = new Set(
        (Array.isArray(checkInsRaw) ? checkInsRaw : [])
          .filter((c) => c?.attendanceStatus === 'CHECKED_IN' && c?.bookingId)
          .map((c) => c.bookingId)
      );

      const nextCounts = {};
      const feed = [];

      sessionResults.forEach(({ session, bookings }) => {
        const valid = bookings.filter((b) => b.bookingStatus !== 'CANCELLED');
        nextCounts[session.id] = valid.filter((b) => checkInSet.has(b.bookingId)).length;

        valid.forEach((b, idx) => {
          const ts = b.createdAt ? new Date(b.createdAt).getTime() : Date.now() - (idx + 1) * 1800000;
          const minsAgo = Math.max(1, Math.round((Date.now() - ts) / 60000));
          const timeLabel =
            minsAgo < 60
              ? `${minsAgo}m ago`
              : minsAgo < 1440
                ? `${Math.round(minsAgo / 60)}h ago`
                : `${Math.round(minsAgo / 1440)}d ago`;
          const seatCount = b.numberOfSeats || b.quantity || 1;
          feed.push({
            id: b.bookingId || `${session.id}-${idx}`,
            ts,
            initials: `G${idx + 1}`,
            text: `Weekend Guest #${idx + 1} booked ${seatCount} ${seatCount === 1 ? 'pass' : 'passes'} · ${session.title}`,
            timeAgo: timeLabel
          });
        });
      });

      setCheckedCountBySession(nextCounts);
      if (feed.length > 0) {
        setRecentActivity(feed.sort((a, b) => b.ts - a.ts).slice(0, 5));
      } else {
        setRecentActivity([
          {
            id: 'act-empty-1',
            initials: 'WK',
            text: 'No new ticket bookings in the last 24 hours',
            timeAgo: 'Just now'
          }
        ]);
      }
    });

    return () => {
      active = false;
    };
  }, [mode, sessionsList, currentUser?.id]);

  useEffect(() => {
    let active = true;
    Promise.all([
      communityApi.getPolls({ userId: hostUuid }).catch(() => []),
      communityApi.getClubs({ userId: hostUuid }).catch(() => [])
    ]).then(([pollsRaw, clubsRaw]) => {
      if (!active) return;
      if (Array.isArray(pollsRaw)) setHostPolls(pollsRaw);
      if (Array.isArray(clubsRaw)) setHostClubs(clubsRaw);
    });
    return () => {
      active = false;
    };
  }, [hostUuid]);

  const hostDisplayName = currentUser?.name || MOCK_ORGANIZER_DATA.hostName;
  const hostFirstName = hostDisplayName.split(' ')[0];
  const studioName = hostProfile?.organizerName || hostDisplayName;

  // Verification & Bank Snapshot
  const verificationStatus = hostProfile?.verificationStatus || 'PENDING';
  const rejectedDocsCount = kycDocuments.filter(
    (d) => d.verificationStatus === 'REJECTED'
  ).length;
  const isKycVerified = verificationStatus === 'VERIFIED' && rejectedDocsCount === 0;
  const isKycRejected = verificationStatus === 'REJECTED' || rejectedDocsCount > 0;

  const primaryBank =
    bankAccounts.find((b) => b.isPrimary || b.primary) || bankAccounts[0] || null;
  const primaryBankLast4 = primaryBank?.accountNumber
    ? String(primaryBank.accountNumber).replace(/\s+/g, '').slice(-4)
    : '';
  const bankLabel = primaryBank
    ? `${getBankShortName(primaryBank.ifsc || primaryBank.ifscCode)} •••• ${primaryBankLast4}`
    : 'Not added yet';

  const kycShortStatus = isKycVerified
    ? 'Verified'
    : isKycRejected
      ? 'Action needed'
      : 'Pending review';

  // Zone 2: Single Highest-Priority Alert Banner
  const alertBanner = useMemo(() => {
    if (isKycRejected) {
      return {
        tone: 'rose',
        message: 'Verification needs attention — resubmit your rejected KYC document to unlock payouts.',
        cta: 'Review KYC',
        onClick: () => onOpenHostProfile?.('payouts')
      };
    }
    if (!isKycVerified) {
      return {
        tone: 'amber',
        message: 'KYC under review — payouts are paused until verification clears.',
        cta: 'View KYC',
        onClick: () => onOpenHostProfile?.('payouts')
      };
    }
    if (bankAccounts.length === 0) {
      return {
        tone: 'teal',
        message: 'Add a payout bank account to enable automatic 48h post-cohort settlements.',
        cta: 'Add Bank',
        onClick: () => onOpenHostProfile?.('payouts')
      };
    }
    return null;
  }, [isKycRejected, isKycVerified, bankAccounts.length, onOpenHostProfile]);

  // Zone 3: KPI Metrics (using exact 5% fee rule so it matches Payouts & KYC)
  const weekendBooked = weekendCohorts.reduce((acc, s) => acc + (s.registeredCount || 0), 0);
  const weekendCapacity = weekendCohorts.reduce((acc, s) => acc + (s.capacity || 0), 0);
  const weekendFillPct =
    weekendCapacity > 0 ? Math.round((weekendBooked / weekendCapacity) * 100) : 0;

  const totalBookedGuests = sessionsList.reduce((acc, s) => acc + (s.registeredCount || 0), 0);
  const grossEarnings = sessionsList.reduce(
    (acc, s) => acc + (s.registeredCount || 0) * (s.price || 0),
    0
  );
  const netEarnings = Math.round(grossEarnings * (1 - PLATFORM_FEE_RATE));

  const nextCohort =
    sessionsList[0] || (!isUuid(currentUser?.id) ? MOCK_ORGANIZER_DATA.activeSessions[0] : null);
  const nextCohortGross = (nextCohort?.registeredCount || 0) * (nextCohort?.price || 0);
  const nextCohortNet = Math.round(nextCohortGross * (1 - PLATFORM_FEE_RATE));

  const waitlistList = isUsingMockFallback ? MOCK_ORGANIZER_DATA.waitlist : [];
  const waitlistCount = waitlistList.length;

  // Needs Attention nudges (max 3 compact rows)
  const attentionItems = useMemo(() => {
    const items = [];
    if (waitlistCount > 0 && nextCohort) {
      items.push({
        id: 'att-waitlist',
        icon: Bell,
        text: `${waitlistCount} waitlisted ${waitlistCount === 1 ? 'guest' : 'guests'} for ${nextCohort.title}`,
        cta: 'Notify',
        onClick: () => {
          showToast?.('Waitlist notification check opened in Sessions Manager.');
          onViewChange?.('manage-sessions');
        }
      });
    }

    const expWithoutSlots = ownedExperiences.find((exp) => {
      const openSlots = (exp.sessions || []).filter((s) => s.status === 'OPEN').length;
      return exp.status !== 'DRAFT' && openSlots === 0;
    });
    if (expWithoutSlots) {
      items.push({
        id: 'att-noslots',
        icon: Calendar,
        text: `${expWithoutSlots.title} has 0 upcoming slots`,
        cta: 'Schedule',
        onClick: () => onViewChange?.('manage-sessions', expWithoutSlots.id)
      });
    }

    const draftCount = ownedExperiences.filter(
      (exp) => exp.status === 'DRAFT' || (exp.sessions || []).length === 0
    ).length;
    if (draftCount > 0) {
      items.push({
        id: 'att-drafts',
        icon: FileEdit,
        text: `${draftCount} draft ${draftCount === 1 ? 'experience' : 'experiences'} unfinished`,
        cta: 'Resume',
        onClick: () => onViewChange?.('host-experiences')
      });
    }

    return items.slice(0, 3);
  }, [waitlistCount, nextCohort?.title, ownedExperiences, onViewChange, showToast]);

  const handleCreateHostPoll = async (e) => {
    e.preventDefault();
    const options = [pollForm.opt1, pollForm.opt2, pollForm.opt3].map((s) => s.trim()).filter(Boolean);
    if (!pollForm.question.trim() || options.length < 2) {
      showToast?.('Enter a poll question and at least 2 options.');
      return;
    }
    setCreatingPoll(true);
    try {
      const created = await communityApi.createPoll({
        city: pollForm.city,
        clubId: pollForm.clubId || null,
        question: pollForm.question.trim(),
        options,
        createdByUserId: hostUuid,
        createdByName: studioName,
        creatorRole: 'HOST'
      });
      setHostPolls((prev) => [created, ...prev]);
      setPollForm({ city: 'Pune', clubId: '', question: '', opt1: '', opt2: '', opt3: '' });
      showToast?.('Poll published! Users can vote now.');
    } catch (err) {
      showToast?.(err.message || 'Could not launch poll.');
    } finally {
      setCreatingPoll(false);
    }
  };

  const handleCloseHostPoll = async (pollId) => {
    try {
      await communityApi.deletePoll(pollId);
      setHostPolls((prev) => prev.filter((p) => p.pollId !== pollId));
      showToast?.('Poll closed');
    } catch (err) {
      showToast?.(err.message || 'Could not close poll.');
    }
  };

  const isPollsMode = mode === 'polls';

  // =========================================================================
  // POLLS MODE (/host/polls)
  // =========================================================================
  if (isPollsMode) {
    return (
      <div className="w-full">
        <section className="bg-[#F7E7C8] border-b border-[#E5DDD0] py-4 sm:py-5">
          <div className="w-full px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                HOST POLLS · PUNE &amp; MUMBAI
              </span>
              <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                Community Polls<span className="text-[#0891B2]">.</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#5C564E] max-w-2xl">
                Ask your city or an exclusive club what route, timing, or activity they want next weekend.
              </p>
            </div>
          </div>
        </section>

        <div className="bg-[#F9F9F7] py-8">
          <div className="w-full px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* Left (lg:col-span-5): Launch a Weekend Poll Form */}
              <form
                onSubmit={handleCreateHostPoll}
                className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 space-y-5 border border-[#1A1816]/8"
              >
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                    Host Decision Tool
                  </span>
                  <h2 className="font-hero-display text-2xl text-[#1A1816]">
                    Launch a Weekend Poll<span className="text-[#00A8C6]">.</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C564E]">
                    Ask your city or an exclusive club what route, timing, or activity they want next weekend.
                  </p>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                      City
                    </label>
                    <div className="flex gap-2">
                      {['Pune', 'Mumbai'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPollForm({ ...pollForm, city: c })}
                          className={`flex-1 py-2.5 rounded-full font-bold transition-colors cursor-pointer ${
                            pollForm.city === c
                              ? 'bg-[#1A1816] text-white'
                              : 'bg-[#EFECE6] text-[#1A1816]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                      Poll Audience
                    </label>
                    <CustomSelect
                      ariaLabel="Select poll audience"
                      value={pollForm.clubId}
                      onChange={(val) => setPollForm({ ...pollForm, clubId: val })}
                      options={[
                        { value: '', label: 'City-Wide on /community (All Users)' },
                        ...hostClubs.map((c) => ({
                          value: c.clubId,
                          label: `Exclusive: ${c.name}`,
                          subtitle: `${c.city} · Members-only club poll`
                        }))
                      ]}
                      variant="stone"
                      shape="rounded"
                    />
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                      Poll Question *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Which Sunday morning trail should we host next?"
                      value={pollForm.question}
                      onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl bg-[#EFECE6]/70 text-sm font-medium text-[#1A1816] focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold uppercase tracking-wider text-[#5C564E]">
                      Options (Min 2)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Option 1 *"
                      value={pollForm.opt1}
                      onChange={(e) => setPollForm({ ...pollForm, opt1: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-sm font-medium text-[#1A1816] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Option 2 *"
                      value={pollForm.opt2}
                      onChange={(e) => setPollForm({ ...pollForm, opt2: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-sm font-medium text-[#1A1816] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Option 3 (optional)"
                      value={pollForm.opt3}
                      onChange={(e) => setPollForm({ ...pollForm, opt3: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-sm font-medium text-[#1A1816] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingPoll}
                  className="w-full py-3.5 px-6 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {creatingPoll ? 'Publishing Poll...' : 'Publish Poll to Community →'}
                </button>
              </form>

              {/* Right (lg:col-span-7): Live Poll Results */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h3 className="font-hero-display text-xl sm:text-2xl text-[#1A1816]">
                      Live Community Votes ({hostPolls.length})
                    </h3>
                    <p className="text-xs text-[#5C564E]">
                      Use winning options to decide which session to open next on Sessions.
                    </p>
                  </div>
                </div>

                {hostPolls.length === 0 ? (
                  <div className="bg-white border border-[#1A1816]/8 rounded-2xl p-10 text-center text-sm text-[#5C564E]">
                    No active polls yet — publish one on the left to gather votes!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {hostPolls.map((poll) => {
                      const total = (poll.options || []).reduce((s, o) => s + (o.votes || 0), 0);
                      const matchedClub = poll.clubId
                        ? hostClubs.find((c) => c.clubId === poll.clubId)
                        : null;

                      return (
                        <div
                          key={poll.pollId}
                          className="bg-white rounded-2xl p-6 space-y-4 border border-[#1A1816]/8"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-3 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase">
                                  {poll.city}
                                </span>
                                {matchedClub ? (
                                  <span className="px-3 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold">
                                    Club Exclusive: {matchedClub.name}
                                  </span>
                                ) : (
                                  <span className="px-3 py-0.5 rounded-full bg-[#EFECE6] text-[#5C564E] text-[10px] font-bold">
                                    Public City Poll
                                  </span>
                                )}
                              </div>
                              <h4 className="font-display text-base sm:text-lg font-extrabold text-[#1A1816]">
                                {poll.question}
                              </h4>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCloseHostPoll(poll.pollId)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFECE6] hover:bg-[#FDF2F2] hover:text-[#C53030] text-[11px] font-bold text-[#5C564E] transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Close</span>
                            </button>
                          </div>

                          <div className="space-y-2">
                            {(poll.options || []).map((opt) => {
                              const pct = total > 0 ? Math.round(((opt.votes || 0) / total) * 100) : 0;
                              return (
                                <div
                                  key={opt.optionId}
                                  className="relative rounded-2xl bg-[#FAF9F6] px-4 py-3 overflow-hidden"
                                >
                                  <div
                                    className="absolute inset-y-0 left-0 bg-[#00A8C6]/18 transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                  <div className="relative z-10 flex items-center justify-between text-xs sm:text-sm">
                                    <span className="font-bold text-[#1A1816]">{opt.label}</span>
                                    <span className="font-mono font-extrabold text-[#1A1816]">
                                      {pct}% <span className="text-[#5C564E] font-medium">({opt.votes || 0})</span>
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // HOST STUDIO OVERVIEW (/host/studio) — ZONES 1–4 BLUEPRINT
  // =========================================================================
  return (
    <div className="w-full">
      {/* 1. SEAMLESS WARM-SAND STUDIO HEADER BAND (#F7E7C8) */}
      <section className="bg-[#F7E7C8] border-b border-[#E5DDD0] pt-6 sm:pt-8 pb-8">
        <div className="w-full px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[#5C564E]">
                HOST STUDIO · PUNE &amp; MUMBAI
              </div>
              <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
                Welcome back, {hostFirstName}
                <span className="text-[#0891B2]">.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#5C564E] max-w-2xl leading-relaxed">
                Your live cohorts today, payout pulse, and waitlist alerts—all in one place.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {liveOrTodayCohorts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenSessionCheckIn?.(liveOrTodayCohorts[0].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#F7E7C8]" />
                  <span>Scan QR</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onViewChange?.('manage-sessions')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF9F6] border border-[#1A1816]/12 text-[#1A1816] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#00A8C6]" />
                <span>Schedule Session</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Warm Off-White Canvas (#F9F9F7) */}
      <div className="bg-[#F9F9F7]">
        <div className="w-full px-4 sm:px-6 py-8 space-y-6">
          {/* ZONE 2: Conditional Alert Banner (12 cols · ~52px, collapses completely when clear) */}
          {alertBanner && (
            <div
              className={`rounded-2xl px-4 py-3 min-h-[52px] flex flex-wrap items-center justify-between gap-3 border text-xs sm:text-sm ${
                alertBanner.tone === 'rose'
                  ? 'bg-[#FDF2F2] border-rose-200 text-[#9B2C2C]'
                  : alertBanner.tone === 'amber'
                    ? 'bg-[#FFF7E6] border-[#E5C88B] text-[#744210]'
                    : 'bg-[#E0F2FE]/60 border-[#00A8C6]/25 text-[#1A1816]'
              }`}
            >
              <div className="flex items-center gap-2.5 font-semibold min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{alertBanner.message}</span>
              </div>

              <button
                type="button"
                onClick={alertBanner.onClick}
                className="inline-flex items-center gap-1 font-extrabold text-xs whitespace-nowrap hover:underline cursor-pointer shrink-0"
              >
                <span>{alertBanner.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Responsive Stack: on <lg (mobile) Zone 4 Cohorts jumps above Zone 3 KPIs */}
          <div className="flex flex-col gap-6">
            {/* ZONE 3: KPI Metric Strip (grid-cols-2 lg:grid-cols-4 gap-4 · card height ~104px) */}
            <div className="order-2 lg:order-1 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#1A1816]/8 px-5 py-4 min-h-[104px] flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  This Weekend
                </span>
                <div className="font-hero-display text-2xl sm:text-[26px] font-extrabold text-[#1A1816] tabular-nums leading-tight">
                  {weekendBooked} / {weekendCapacity || 0} seats
                </div>
                <span className="text-xs text-[#5C564E] truncate">
                  {weekendFillPct}% fill across {weekendCohorts.length}{' '}
                  {weekendCohorts.length === 1 ? 'slot' : 'slots'}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#1A1816]/8 px-5 py-4 min-h-[104px] flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Net Earnings
                </span>
                <div className="font-hero-display text-2xl sm:text-[26px] font-extrabold text-[#1A1816] tabular-nums leading-tight">
                  ₹{netEarnings.toLocaleString('en-IN')}
                </div>
                <span className="text-xs text-[#5C564E] truncate">
                  After 5% fee · {totalBookedGuests} passes
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#1A1816]/8 px-5 py-4 min-h-[104px] flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Next Payout
                </span>
                <div className="font-hero-display text-2xl sm:text-[26px] font-extrabold text-[#1A1816] tabular-nums leading-tight">
                  ₹{nextCohortNet.toLocaleString('en-IN')}
                </div>
                <span
                  className={`text-xs font-semibold truncate ${
                    isKycVerified ? 'text-emerald-700' : 'text-[#9A5B13]'
                  }`}
                >
                  {isKycVerified ? formatNextMondayLabel() : 'Paused (KYC)'}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#1A1816]/8 px-5 py-4 min-h-[104px] flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Waitlist
                </span>
                <div className="font-hero-display text-2xl sm:text-[26px] font-extrabold text-[#1A1816] tabular-nums leading-tight">
                  {waitlistCount} {waitlistCount === 1 ? 'guest' : 'guests'}
                </div>
                <span className="text-xs text-[#5C564E] truncate">
                  {waitlistCount > 0 ? 'Ready to auto-notify' : 'No queued guests'}
                </span>
              </div>
            </div>

            {/* ZONE 4: Main Workspace (grid-cols-1 lg:grid-cols-12 gap-6) */}
            <div className="order-1 lg:order-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column — lg:col-span-8 (~66%): "Your Cohorts" Queue */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                    Your Cohorts
                  </h2>

                  <div className="inline-flex flex-wrap items-center gap-1 bg-white border border-[#1A1816]/8 p-1 rounded-full">
                    {liveCohorts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCohortTab('live')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          resolvedCohortTab === 'live'
                            ? 'bg-[#1A1816] text-white'
                            : 'text-[#5C564E] hover:text-[#1A1816]'
                        }`}
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00A8C6] opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00A8C6]" />
                        </span>
                        <span>Live Now ({liveCohorts.length})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setCohortTab('weekend')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        resolvedCohortTab === 'weekend'
                          ? 'bg-[#1A1816] text-white'
                          : 'text-[#5C564E] hover:text-[#1A1816]'
                      }`}
                    >
                      This Weekend ({weekendCohorts.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setCohortTab('upcoming')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        resolvedCohortTab === 'upcoming'
                          ? 'bg-[#1A1816] text-white'
                          : 'text-[#5C564E] hover:text-[#1A1816]'
                      }`}
                    >
                      Upcoming ({upcomingCohorts.length})
                    </button>
                  </div>
                </div>

                {visibleCohorts.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#1A1816]/8 p-10 text-center space-y-3">
                    <Calendar className="w-7 h-7 text-[#5C564E]/60 mx-auto" />
                    <p className="text-sm font-bold text-[#1A1816]">
                      No cohorts scheduled for this weekend
                    </p>
                    <button
                      type="button"
                      onClick={() => onViewChange?.('manage-sessions')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
                      <span>Schedule Session</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visibleCohorts.map((sess) => {
                      const booked = sess.registeredCount || 0;
                      const cap = sess.capacity || 12;
                      const checked = checkedCountBySession[sess.id] ?? (sess.isLive ? Math.min(booked, 3) : 0);
                      const isLiveMetric = resolvedCohortTab === 'live' || sess.isLive;
                      const numerator = isLiveMetric ? checked : booked;
                      const denominator = isLiveMetric ? Math.max(booked, 1) : Math.max(cap, 1);
                      const pct = Math.min(100, Math.round((numerator / denominator) * 100));
                      const canCheckInNow = sess.isLive || sess.isToday;

                      return (
                        <div
                          key={sess.id}
                          className="bg-white rounded-2xl border border-[#1A1816]/8 p-4 sm:px-5 min-h-[112px] flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#1A1816]/20 transition-colors"
                        >
                          {/* Left: 68x68 Thumbnail + Eyebrow + Title + Venue */}
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            <img
                              src={sess.image || '/media/exp-trek.jpg'}
                              alt={sess.title}
                              className="w-[68px] h-[68px] rounded-xl object-cover shrink-0 bg-[#EFECE6]"
                            />

                            <div className="min-w-0 space-y-1">
                              <span
                                className={`text-[11px] font-bold uppercase tracking-wider block truncate ${
                                  sess.isLive ? 'text-[#007B91]' : 'text-[#5C564E]'
                                }`}
                              >
                                {sess.isLive ? 'Live Now' : sess.date} · {sess.time}
                              </span>
                              <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1A1816] truncate">
                                {sess.title}
                              </h3>
                              <p className="text-xs text-[#5C564E] inline-flex items-center gap-1 truncate max-w-full">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#00A8C6]" />
                                <span className="truncate">{sess.venue}</span>
                              </p>
                            </div>
                          </div>

                          {/* Middle (w-40 fixed): Progress Bar */}
                          <div className="w-full md:w-40 shrink-0 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-[#1A1816] tabular-nums">
                              <span>
                                {isLiveMetric
                                  ? `${checked} / ${booked} checked in`
                                  : `${booked} / ${cap} booked`}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#EFECE6] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isLiveMetric ? 'bg-[#00A8C6]' : 'bg-[#1A1816]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Right: Check-In + QR (when Live/Today) OR View Guest List (Upcoming) */}
                          <div className="flex items-center gap-2 shrink-0">
                            {canCheckInNow ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onOpenSessionCheckIn?.(sess.id)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                                >
                                  <span>Check-In</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                                </button>
                                <button
                                  type="button"
                                  title="Open QR Scanner"
                                  aria-label={`Scan QR for ${sess.title}`}
                                  onClick={() => onOpenSessionCheckIn?.(sess.id)}
                                  className="p-2 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-[#1A1816] transition-colors cursor-pointer"
                                >
                                  <QrCode className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenSessionCheckIn?.(sess.id)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1A1816]/18 hover:border-[#1A1816] text-[#1A1816] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                              >
                                <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                                <span>View Guest List</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onViewChange?.('manage-sessions')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1A1816] hover:text-[#00A8C6] transition-colors cursor-pointer"
                  >
                    <span>View all sessions in Sessions Manager</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Sidebar — lg:col-span-4 (~33%): Needs Attention + Recent Activity + Snapshot */}
              <aside className="lg:col-span-4 space-y-6">
                {/* 1. Needs Attention Card (max 3 compact rows) */}
                <div className="bg-white rounded-2xl border border-[#1A1816]/8 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-hero-display text-base font-extrabold text-[#1A1816]">
                      Needs Attention
                    </h3>
                    {attentionItems.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
                        {attentionItems.length}
                      </span>
                    )}
                  </div>

                  {attentionItems.length === 0 ? (
                    <div className="flex items-center gap-2.5 py-2 text-xs text-[#5C564E]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>All caught up — cohorts and schedules look healthy.</span>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EFECE6]">
                      {attentionItems.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <div
                            key={item.id}
                            className="py-2.5 first:pt-1 last:pb-0 min-h-[52px] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 h-7 rounded-full bg-[#FAF9F6] flex items-center justify-center shrink-0">
                                <ItemIcon className="w-3.5 h-3.5 text-[#00A8C6]" />
                              </span>
                              <span className="text-xs font-medium text-[#1A1816] line-clamp-2">
                                {item.text}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={item.onClick}
                              className="px-3 py-1.5 rounded-full bg-[#EFECE6] hover:bg-[#1A1816] hover:text-white text-[11px] font-bold text-[#1A1816] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                            >
                              {item.cta}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Recent Activity Feed (4-5 compact rows) */}
                <div className="bg-white rounded-2xl border border-[#1A1816]/8 p-5 space-y-3">
                  <h3 className="font-hero-display text-base font-extrabold text-[#1A1816]">
                    Recent Activity
                  </h3>

                  {recentActivity.length === 0 ? (
                    <p className="text-xs text-[#5C564E] py-2">
                      No recent booking activity yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EFECE6]">
                      {recentActivity.slice(0, 5).map((act) => (
                        <div
                          key={act.id}
                          className="py-2.5 first:pt-1 last:pb-0 min-h-[48px] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-[#1A1816] text-[#F7E7C8] text-[10px] font-bold flex items-center justify-center shrink-0">
                              {act.initials}
                            </span>
                            <span className="text-xs text-[#1A1816] line-clamp-2">{act.text}</span>
                          </div>
                          <span className="text-[11px] text-[#5C564E] whitespace-nowrap shrink-0">
                            {act.timeAgo}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Studio Snapshot Mini-Card (~84px) */}
                <div className="bg-white rounded-2xl border border-[#1A1816]/8 p-5 min-h-[84px] flex flex-col justify-between gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1A1816]">
                      <ShieldCheck
                        className={`w-3.5 h-3.5 ${
                          isKycVerified ? 'text-emerald-600' : 'text-[#9A5B13]'
                        }`}
                      />
                      <span>KYC: {kycShortStatus}</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#5C564E]">
                      <Landmark className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>Bank: {bankLabel}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenHostProfile?.('payouts')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#007B91] hover:text-[#1A1816] transition-colors cursor-pointer self-start"
                  >
                    <span>Manage in Host Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
