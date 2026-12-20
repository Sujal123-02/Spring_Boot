import React, { useState, useEffect } from 'react';
import {
  Users, Calendar, Clock, PlusCircle, Search,
  MapPin, Phone, Mail, Copy, Check, ArrowRight, ExternalLink,
  BarChart3, Trash2, ShieldCheck, X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { MOCK_ORGANIZER_DATA } from '../data/mockData';
import { bookingApi, checkInApi, communityApi } from '../server';
import { isUuid, isNetworkOfflineError, toBackendUuid } from '../lib/backendSync';
import { CustomSelect } from '../components/CustomSelect';

export const OrganizerDashboardPage = ({
  currentUser,
  showToast,
  onViewChange,
  onSelectExperience,
  initialTab = 'overview'
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [attendees, setAttendees] = useState(MOCK_ORGANIZER_DATA.attendeesList);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'checked_in' | 'awaiting'
  const [copiedId, setCopiedId] = useState(null);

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

  useEffect(() => {
    let active = true;
    Promise.all([
      bookingApi.getAll(),
      checkInApi.getAll().catch(() => [])
    ])
      .then(([bookingsRaw, checkInsRaw]) => {
        if (!active || !Array.isArray(bookingsRaw) || bookingsRaw.length === 0) return;
        const checkInByBooking = new Map();
        if (Array.isArray(checkInsRaw)) {
          checkInsRaw.forEach((c) => {
            if (c?.bookingId) checkInByBooking.set(c.bookingId, c);
          });
        }

        const liveAttendees = bookingsRaw
          .filter((b) => b.bookingStatus !== 'CANCELLED')
          .map((b, idx) => {
            const checkIn = checkInByBooking.get(b.bookingId);
            const isChecked = checkIn?.attendanceStatus === 'CHECKED_IN';
            const timeLabel = checkIn?.checkInTime
              ? new Date(checkIn.checkInTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : null;
            return {
              id: b.bookingId,
              bookingId: b.bookingId,
              seatNumber: b.seatNumber || String(idx + 1),
              name: `Weekend Guest #${idx + 1}`,
              email: `guest.${String(b.userId || '').slice(0, 6)}@weekend.club`,
              phone: '+91 98221 44021',
              checkedIn: isChecked,
              checkInTime: timeLabel,
              isBackend: true
            };
          });

        if (liveAttendees.length > 0) {
          setAttendees([...liveAttendees, ...MOCK_ORGANIZER_DATA.attendeesList]);
        }
      })
      .catch(() => {
        // Backend offline locally — keep mock attendees
      });
    return () => {
      active = false;
    };
  }, []);

  const hostDisplayName = currentUser?.name || MOCK_ORGANIZER_DATA.hostName;
  const hostFirstName = hostDisplayName.split(' ')[0];

  const toggleCheckIn = async (id) => {
    const target = attendees.find((a) => a.id === id);
    if (!target) return;
    const newStatus = !target.checkedIn;

    if (isUuid(target.bookingId || target.id)) {
      try {
        await checkInApi.markCheckIn({
          bookingId: isUuid(target.bookingId) ? target.bookingId : target.id,
          attendanceStatus: newStatus ? 'CHECKED_IN' : 'ABSENT'
        });
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          showToast?.(err.message || 'Could not update check-in status.');
          return;
        }
      }
    }

    setAttendees((prev) =>
      prev.map((att) => {
        if (att.id === id) {
          return {
            ...att,
            checkedIn: newStatus,
            checkInTime: newStatus
              ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : null
          };
        }
        return att;
      })
    );
  };

  const copyBookingId = (bookingId) => {
    navigator.clipboard?.writeText?.(bookingId);
    setCopiedId(bookingId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const checkedCount = attendees.filter((a) => a.checkedIn).length;
  const awaitingCount = attendees.length - checkedCount;
  const checkInPercentage = Math.round((checkedCount / attendees.length) * 100);

  const filteredAttendees = attendees.filter((a) => {
    const matchesSearch =
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.bookingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.phone.includes(searchQuery);

    if (!matchesSearch) return false;
    if (statusFilter === 'checked_in') return a.checkedIn;
    if (statusFilter === 'awaiting') return !a.checkedIn;
    return true;
  });

  const nextCohort = MOCK_ORGANIZER_DATA.activeSessions[0];
  const openSpotsNext = nextCohort.capacity - nextCohort.registeredCount;

  const studioTabs = [
    { id: 'overview', label: 'Overview', badge: null },
    {
      id: 'sessions',
      label: 'Scheduled Sessions',
      badge: `${MOCK_ORGANIZER_DATA.activeSessions.length}`
    },
    {
      id: 'attendees',
      label: 'On-Site Check-In',
      badge: `${checkedCount}/${attendees.length}`
    },
    {
      id: 'polls',
      label: 'Community Polls',
      badge: `${hostPolls.length}`
    }
  ];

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
        createdByName: hostDisplayName,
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

  const handlePublicProfile = () => {
    if (showToast) {
      showToast(`Previewing public host cohorts for ${hostDisplayName}`);
    }
    onViewChange?.('discover');
  };

  return (
    <div className="w-full">
      {/* ===================================================================== */}
      {/* 1. SEAMLESS WARM-SAND STUDIO HEADER BAND (#F7E7C8)                    */}
      {/* ===================================================================== */}
      <section className="bg-[#F7E7C8] border-b border-[#E5DDD0] pt-6 sm:pt-8">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            {/* Left: Eyebrow, Confident Greeting & Subtitle */}
            <div className="space-y-3">
              <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[#5C564E]">
                ORGANIZER STUDIO · PUNE &amp; MUMBAI
              </div>
              <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
                Welcome back, {hostFirstName}
                <span className="text-[#0891B2]">.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#5C564E] max-w-2xl leading-relaxed">
                Your upcoming weekend cohorts, live guest check-ins, and payouts—all in one place.
              </p>
            </div>

            {/* Right: Primary & Secondary Tactile Pill Actions */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handlePublicProfile}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#1A1816]/20 hover:bg-[#1A1816]/[0.05] text-[#1A1816] text-xs sm:text-sm font-semibold transition-colors duration-150"
              >
                <span>View Public Profile</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#5C564E]" />
              </button>

              <button
                type="button"
                onClick={() => onViewChange?.('create-experience')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-semibold transition-colors duration-150"
              >
                <PlusCircle className="w-4 h-4 text-[#F7E7C8]" />
                <span>Create Experience</span>
              </button>
            </div>
          </div>

          {/* Integrated Studio Tab Bar */}
          <nav aria-label="Host Studio Tabs" className="flex items-center gap-2 overflow-x-auto pb-0">
            {studioTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 sm:px-5 py-3.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors duration-150 inline-flex items-center gap-2 ${
                    isActive
                      ? 'text-[#1A1816]'
                      : 'text-[#5C564E] hover:text-[#1A1816]'
                  }`}
                >
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0891B2] shrink-0" />
                  )}
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-[#1A1816] text-white'
                          : 'bg-[#1A1816]/10 text-[#1A1816]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-3 h-[2.5px] rounded-full bg-[#1A1816]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* WARM ALABASTER STUDIO CANVAS (#FAF9F6)                                */}
      {/* ===================================================================== */}
      <div className="bg-[#FAF9F6] py-8 sm:py-10">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10">
          {/* ================================================================= */}
          {/* TAB 1: OVERVIEW — AIRBNB "TODAY" + LUMA STUDIO RHYTHM             */}
          {/* ================================================================= */}
          {activeTab === 'overview' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Primary 12-Col Hero Studio Grid: Next Cohort Spotlight + Earnings Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left (8 cols): Tactile Next Session Spotlight Card */}
                <div className="lg:col-span-8 bg-white rounded-[32px] overflow-hidden grid grid-cols-1 md:grid-cols-12">
                  <div className="md:col-span-5 relative min-h-[240px] bg-[#1A1816]">
                    <img
                      src="/media/exp-trek.jpg"
                      alt={nextCohort.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#1A1816]/80 to-transparent"
                    />
                    <span className="absolute top-5 left-5 px-3.5 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                      Next Up · {openSpotsNext} spots left
                    </span>
                  </div>

                  <div className="md:col-span-7 p-7 sm:p-8 flex flex-col justify-between gap-6">
                    <div className="space-y-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                        UPCOMING COHORT · {nextCohort.date.toUpperCase()}
                      </span>
                      <h2 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816]">
                        {nextCohort.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#5C564E] pt-1">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1816]">
                          <Clock className="w-4 h-4 text-[#00A8C6]" />
                          {nextCohort.time}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#5C564E]" />
                          {nextCohort.venue}
                        </span>
                      </div>
                    </div>

                    {/* Thick Flat Capacity Bar + Side-by-Side Tactile Actions */}
                    <div className="space-y-5 pt-4 border-t border-[#1A1816]/10">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-[#1A1816]">
                          <span className="text-[#5C564E] uppercase tracking-wider text-[11px]">
                            Cohort Capacity
                          </span>
                          <span className="tabular-nums">
                            {nextCohort.registeredCount} / {nextCohort.capacity} passes booked
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#F7E7C8] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#00A8C6] transition-all duration-300"
                            style={{
                              width: `${Math.round((nextCohort.registeredCount / nextCohort.capacity) * 100)}%`
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveTab('attendees')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors group"
                        >
                          <span>Open On-Site Check-In</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onViewChange?.('manage-sessions')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F7E7C8]/75 hover:bg-[#F7E7C8] text-[#1A1816] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                          Manage Time Slots
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right (4 cols): Warm Sunlit Sand Earnings Card with Sculptural W Motif */}
                <div className="lg:col-span-4 bg-[#F7E7C8] rounded-[32px] p-8 flex flex-col justify-between relative overflow-hidden">
                  {/* Oversized Matte W / Wave Watermark in Top-Right */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 140"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="pointer-events-none select-none absolute -top-4 -right-6 w-48 h-32 text-[#EED8B0]"
                  >
                    <path
                      d="M14 26L56 112L108 38L158 112L206 24"
                      stroke="currentColor"
                      strokeWidth="28"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <div className="space-y-2 relative z-10">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                      EARNINGS &amp; COHORTS
                    </span>
                    <div className="font-hero-display text-4xl sm:text-5xl text-[#1A1816] tabular-nums">
                      ₹{MOCK_ORGANIZER_DATA.metrics.monthlyRevenue.toLocaleString('en-IN')}
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C564E]">
                      Scheduled across {MOCK_ORGANIZER_DATA.activeSessions.length} active weekend sessions
                    </p>
                  </div>

                  <div className="relative z-10">
                    <div className="border-t border-[#1A1816]/10 my-6" />

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564E] block">
                          BOOKED GUESTS
                        </span>
                        <span className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] mt-1 block">
                          {MOCK_ORGANIZER_DATA.metrics.totalBookings}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564E] block">
                          NEXT COHORT GROSS
                        </span>
                        <span className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] mt-1 block">
                          ₹{(nextCohort.registeredCount * nextCohort.price).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] font-semibold text-[#5C564E] mt-5">
                      Next payout: Monday · UPI/Bank
                    </p>
                  </div>
                </div>
              </div>

              {/* Block A: Clean Live Operations Strip (2 Borderless Tinted Horizontal Tiles) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. Check-In Progress */}
                <div className="bg-white rounded-[24px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                      CHECK-IN PROGRESS
                    </span>
                    <h3 className="font-hero-display text-2xl text-[#1A1816]">
                      {checkedCount} of {attendees.length} arrived
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C564E]">
                      {awaitingCount} {awaitingCount === 1 ? 'guest' : 'guests'} yet to check in at ARAI Hills
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('attendees')}
                    className="self-start sm:self-center inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors shrink-0 group"
                  >
                    <span>Check in guests</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                {/* 2. Waitlist Queue */}
                <div className="bg-[#EFECE6] rounded-[24px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                      WAITLIST QUEUE
                    </span>
                    <h3 className="font-hero-display text-2xl text-[#1A1816]">
                      {MOCK_ORGANIZER_DATA.waitlist.length} guests waiting
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C564E]">
                      {MOCK_ORGANIZER_DATA.waitlist.map((w) => w.name).join(' & ')} queued (auto-notify ready)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('sessions')}
                    className="self-start sm:self-center inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#1A1816]/25 hover:bg-[#1A1816] hover:text-white text-[#1A1816] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors shrink-0 group"
                  >
                    <span>Open Sessions</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Block B: Full-Width Weekend Games–Inspired "Add Another Cohort" Banner */}
              <div className="mt-6 bg-[#00A8C6] rounded-[32px] px-7 sm:px-10 py-12 md:py-14 relative overflow-hidden">
                {/* Sweeping Oversized Tonal W / Wave Ribbon SVG */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 520 260"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="pointer-events-none select-none absolute -right-10 -bottom-10 w-[340px] sm:w-[460px] h-auto text-[#0090AA]"
                >
                  <path
                    d="M20 48C68 188 122 224 176 92C222 -20 278 212 332 104C380 8 440 198 504 64"
                    stroke="currentColor"
                    strokeWidth="52"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <div className="relative z-10 max-w-2xl space-y-5">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-white/85">
                    WEEKEND HOST STUDIO
                  </span>
                  <h2 className="font-hero-display text-3xl sm:text-5xl text-white leading-[1.02]">
                    Drop next weekend&apos;s cohort.
                  </h2>
                  <p className="text-sm sm:text-base text-white/90 max-w-lg leading-relaxed">
                    Post Saturday or Sunday time slots early so solo guests can lock in their plans.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewChange?.('create-experience')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      <span>+ New Experience</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewChange?.('manage-sessions')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/95 hover:bg-white text-[#1A1816] text-xs sm:text-sm font-bold transition-colors"
                    >
                      <span>+ Add Time Slot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('polls')}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#F7E7C8] hover:bg-white text-[#1A1816] text-xs sm:text-sm font-bold transition-colors"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>Launch Weekend Poll</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: SCHEDULED SESSIONS — BORDERLESS ROW-CARD STACK             */}
          {/* ================================================================= */}
          {activeTab === 'sessions' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816]">
                    Scheduled Cohorts
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C564E] mt-0.5">
                    Manage cohort capacities, pricing, and timings for your upcoming weekends.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onViewChange?.('manage-sessions')}
                  className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <PlusCircle className="w-4 h-4 text-[#F7E7C8]" />
                  <span>Add New Session</span>
                </button>
              </div>

              <div className="rounded-[28px] bg-[#EFECE6]/70 p-3 sm:p-4">
                <div className="hidden lg:grid grid-cols-12 gap-4 px-5 pb-3 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5C564E]">
                  <div className="col-span-4">Cohort &amp; Venue</div>
                  <div className="col-span-3">Date &amp; Timing</div>
                  <div className="col-span-2">Capacity</div>
                  <div className="col-span-1">Pass</div>
                  <div className="col-span-2 text-right">Action</div>
                </div>

                <div>
                  {MOCK_ORGANIZER_DATA.activeSessions.map((sess) => {
                    const isFull = sess.status === 'SOLD_OUT';
                    const fillPct = Math.round((sess.registeredCount / sess.capacity) * 100);
                    const remaining = sess.capacity - sess.registeredCount;
                    return (
                      <div
                        key={sess.id}
                        className="bg-white rounded-[20px] px-5 py-4 mb-2.5 last:mb-0 hover:bg-[#FAF9F6] transition-colors grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                      >
                        <div className="lg:col-span-4 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display font-extrabold text-sm sm:text-base text-[#1A1816]">
                              {sess.title}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isFull
                                  ? 'bg-[#1A1816] text-white'
                                  : 'bg-[#F7E7C8] text-[#1A1816]'
                              }`}
                            >
                              {isFull ? 'Sold Out' : `${remaining} spots open`}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#5C564E]">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {sess.venue}
                          </span>
                        </div>

                        <div className="lg:col-span-3 space-y-0.5 text-xs">
                          <span className="block font-bold text-[#1A1816]">{sess.date}</span>
                          <span className="inline-flex items-center gap-1.5 text-[#5C564E]">
                            <Clock className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                            {sess.time}
                          </span>
                        </div>

                        <div className="lg:col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-[#1A1816] tabular-nums">
                            <span>{sess.registeredCount}/{sess.capacity}</span>
                            <span className="text-[#5C564E] font-semibold">{fillPct}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#F7E7C8] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isFull ? 'bg-[#1A1816]' : 'bg-[#00A8C6]'
                              }`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="lg:col-span-1 font-display font-extrabold text-sm text-[#1A1816] tabular-nums">
                          ₹{sess.price}
                        </div>

                        <div className="lg:col-span-2 flex lg:justify-end">
                          <button
                            type="button"
                            onClick={() => setActiveTab('attendees')}
                            className="px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#1A1816] hover:text-white text-xs font-bold text-[#1A1816] inline-flex items-center gap-1.5 transition-colors"
                          >
                            <span>View Roster</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: ON-SITE CHECK-IN — BORDERLESS ROW-CARD STACK               */}
          {/* ================================================================= */}
          {activeTab === 'attendees' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Live Check-In Header */}
              <div className="p-6 sm:p-8 rounded-[32px] bg-white flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5C564E]">
                    <span className="w-2 h-2 rounded-full bg-[#00A8C6]" />
                    <span>Live Check-In · Saturday 06:30 AM Cohort</span>
                  </div>
                  <h2 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816]">
                    {nextCohort.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C564E]">
                    {nextCohort.venue} — Tap Check In as guests arrive at the meeting point.
                  </p>
                </div>

                {/* Warm Sunlit Progress Tile */}
                <div className="min-w-[220px] sm:min-w-[260px] space-y-2 p-5 rounded-[24px] bg-[#F7E7C8]">
                  <div className="flex justify-between text-xs font-bold text-[#1A1816]">
                    <span>Checked In</span>
                    <span className="tabular-nums">
                      {checkedCount} of {attendees.length} ({checkInPercentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-white h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#00A8C6] h-full rounded-full transition-all duration-300"
                      style={{ width: `${checkInPercentage}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#5C564E] block">
                    {awaitingCount} {awaitingCount === 1 ? 'guest' : 'guests'} yet to arrive
                  </span>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-[#EFECE6] rounded-[24px] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-full self-start">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      statusFilter === 'all'
                        ? 'bg-[#1A1816] text-white'
                        : 'text-[#5C564E] hover:text-[#1A1816]'
                    }`}
                  >
                    All ({attendees.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('checked_in')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      statusFilter === 'checked_in'
                        ? 'bg-[#00A8C6] text-white'
                        : 'text-[#5C564E] hover:text-[#1A1816]'
                    }`}
                  >
                    Checked In ({checkedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('awaiting')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      statusFilter === 'awaiting'
                        ? 'bg-[#F7E7C8] text-[#1A1816]'
                        : 'text-[#5C564E] hover:text-[#1A1816]'
                    }`}
                  >
                    Awaiting ({awaitingCount})
                  </button>
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#5C564E]" />
                  <input
                    type="text"
                    placeholder="Search attendee, booking ref, or phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-transparent focus:border-[#1A1816]/30 focus:outline-none text-xs text-[#1A1816] transition-colors"
                  />
                </div>
              </div>

              {/* Attendee Borderless Row Cards (Zero Spreadsheet Grid) */}
              <div className="rounded-[28px] bg-[#EFECE6]/70 p-3 sm:p-4">
                <div className="hidden lg:grid grid-cols-12 gap-4 px-5 pb-3 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5C564E]">
                  <div className="col-span-1">Pass</div>
                  <div className="col-span-4">Attendee</div>
                  <div className="col-span-2">Booking Ref</div>
                  <div className="col-span-2">Contact</div>
                  <div className="col-span-2">Arrival Status</div>
                  <div className="col-span-1 text-right">Action</div>
                </div>

                <div>
                  {filteredAttendees.map((att) => {
                    const initials = att.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2);

                    return (
                      <div
                        key={att.id}
                        className="bg-white rounded-[20px] px-5 py-4 mb-2.5 last:mb-0 hover:bg-[#FAF9F6] transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
                      >
                        <div className="lg:col-span-1">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#EFECE6] font-bold text-xs text-[#1A1816] tabular-nums">
                            #{att.seatNumber}
                          </span>
                        </div>

                        <div className="lg:col-span-4 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#1A1816] text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#1A1816] truncate">{att.name}</div>
                            <div className="text-[11px] text-[#5C564E] flex items-center gap-1 truncate">
                              <Mail className="w-3 h-3 shrink-0" />
                              <span className="truncate">{att.email}</span>
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-2">
                          <button
                            type="button"
                            onClick={() => copyBookingId(att.bookingId)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#1A1816] bg-[#FAF9F6] hover:bg-[#EFECE6] px-3 py-1 rounded-full transition-colors"
                            title="Click to copy booking reference"
                          >
                            <span>{att.bookingId}</span>
                            {copiedId === att.bookingId ? (
                              <Check className="w-3 h-3 text-[#00A8C6]" />
                            ) : (
                              <Copy className="w-3 h-3 text-[#5C564E]" />
                            )}
                          </button>
                        </div>

                        <div className="lg:col-span-2">
                          <a
                            href={`tel:${att.phone}`}
                            className="inline-flex items-center gap-1.5 text-xs text-[#5C564E] hover:text-[#1A1816] transition-colors"
                          >
                            <Phone className="w-3 h-3" />
                            <span className="tabular-nums font-medium">{att.phone}</span>
                          </a>
                        </div>

                        <div className="lg:col-span-2">
                          {att.checkedIn ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] text-[#0891B2] font-bold text-xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
                              Checked In ({att.checkInTime})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] font-semibold text-xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#5C564E]" />
                              Awaiting
                            </span>
                          )}
                        </div>

                        <div className="lg:col-span-1 flex lg:justify-end">
                          <button
                            type="button"
                            onClick={() => toggleCheckIn(att.id)}
                            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                              att.checkedIn
                                ? 'bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816]'
                                : 'bg-[#1A1816] hover:bg-[#2C2825] text-white'
                            }`}
                          >
                            {att.checkedIn ? 'Undo' : 'Check In'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Waitlist Queue Callout */}
              <div className="p-6 rounded-[24px] bg-[#F7E7C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1A1816] shrink-0">
                    <Users className="w-4 h-4 text-[#1A1816]" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#1A1816]">
                        Waitlist Queue ({MOCK_ORGANIZER_DATA.waitlist.length} Guests waiting)
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#1A1816]">
                        Auto-Notify Ready
                      </span>
                    </div>
                    <span className="text-xs text-[#5C564E]">
                      Sneha Joshi (#1) and Vikram Patil (#2) are next in line if a pass becomes available.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onViewChange?.('manage-sessions')}
                  className="self-start sm:self-center px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-xs font-bold text-white transition-colors"
                >
                  Manage Sessions →
                </button>
              </div>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: COMMUNITY POLLS — ORGANIZER POLL STUDIO                    */}
          {/* ================================================================= */}
          {activeTab === 'polls' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* Left (lg:col-span-5): Launch a Weekend Poll Form */}
              <form
                onSubmit={handleCreateHostPoll}
                className="lg:col-span-5 bg-white rounded-[32px] p-6 sm:p-7 space-y-5"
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
                      Use winning options to decide which session to open next on Manage Sessions.
                    </p>
                  </div>
                </div>

                {hostPolls.length === 0 ? (
                  <div className="bg-[#EFECE6]/70 rounded-[28px] p-10 text-center text-sm text-[#5C564E]">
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
                        <div key={poll.pollId} className="bg-white rounded-[28px] p-6 space-y-4">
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
          )}

        </div>
      </div>
    </div>
  );
};
