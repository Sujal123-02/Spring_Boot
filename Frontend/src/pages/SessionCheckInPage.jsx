import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  MapPin,
  QrCode,
  Share2,
  Search,
  Mail,
  Phone,
  Copy,
  Check,
  Users,
  X
} from 'lucide-react';
import { bookingApi, checkInApi, organizerApi } from '../server';
import { isUuid, isNetworkOfflineError, toBackendUuid } from '../lib/backendSync';
import { BrandLogo } from '../components/BrandLogo';
import { CustomSelect } from '../components/CustomSelect';
import { QrScannerModal } from '../components/QrScannerModal';

const classifySessionBucket = (sess, index) => {
  if (sess.startDateTime) {
    const start = new Date(sess.startDateTime);
    const end = sess.endDateTime
      ? new Date(sess.endDateTime)
      : new Date(start.getTime() + 3 * 3600 * 1000);
    const now = new Date();
    if (!Number.isNaN(start.getTime())) {
      if (now >= start && now <= end) return 'LIVE NOW';
      if (start.toDateString() === now.toDateString()) return 'TODAY';
      return 'UPCOMING';
    }
  }
  if (index === 0) return 'LIVE NOW';
  if (index === 1) return 'TODAY';
  return 'UPCOMING';
};

export const SessionCheckInPage = ({
  sessionId,
  experiences = [],
  currentUser,
  onBackToSessions,
  onSwitchSession,
  showToast
}) => {
  const [hostOrganizerId, setHostOrganizerId] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'checked_in' | 'awaiting'
  const [copiedId, setCopiedId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [shareModal, setShareModal] = useState(null);
  const [creatingShare, setCreatingShare] = useState(false);

  const hostUuid = toBackendUuid(currentUser?.id, 'HOST');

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

  const sessionsList = useMemo(() => {
    const source = experiences || [];
    const owned =
      hostOrganizerId &&
      source.some((exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId)
        ? source.filter(
            (exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId
          )
        : source;

    const live = [];
    owned.forEach((exp) => {
      (exp.sessions || []).forEach((s) => {
        const sid = s.sessionId || s.id;
        live.push({
          id: sid,
          experienceId: exp.id,
          title: exp.title,
          image: exp.images?.[0] || '/media/exp-trek.jpg',
          date: s.date || 'Weekend Cohort',
          time:
            s.time ||
            (s.startTime && s.endTime ? `${s.startTime} – ${s.endTime}` : s.startTime || '06:30 AM'),
          startDateTime: s.startDateTime,
          endDateTime: s.endDateTime,
          venue: exp.location?.venueName
            ? `${exp.location.venueName}${exp.location.city ? `, ${exp.location.city}` : ''}`
            : 'Pune & Mumbai',
          capacity: s.totalCapacity || s.capacity || 12
        });
      });
    });

    const base = live;
    return base.map((s, idx) => ({
      ...s,
      bucketLabel: classifySessionBucket(s, idx)
    }));
  }, [experiences, hostOrganizerId]);

  const activeSession = useMemo(() => {
    const matched = sessionsList.find((s) => s.id === sessionId);
    if (matched) return matched;
    const first = sessionsList[0];
    if (!first) return null;
    return {
      ...first,
      id: sessionId || first.id,
      bucketLabel: first.bucketLabel || 'LIVE NOW'
    };
  }, [sessionsList, sessionId]);

  const loadSessionAttendees = async (targetSessionId) => {
    if (!isUuid(targetSessionId)) {
      setAttendees([]);
      return;
    }
    try {
      const [bookingsRaw, checkInsRaw] = await Promise.all([
        bookingApi.getBySessionId(targetSessionId),
        checkInApi.getAll().catch(() => [])
      ]);
      const checkInByBooking = new Map();
      if (Array.isArray(checkInsRaw)) {
        checkInsRaw.forEach((c) => {
          if (c?.bookingId) checkInByBooking.set(c.bookingId, c);
        });
      }
      const list = Array.isArray(bookingsRaw) ? bookingsRaw : [];
      const liveAttendees = list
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
      setAttendees(liveAttendees);
    } catch {
      // Backend offline — keep local attendees cleanly
    }
  };

  useEffect(() => {
    loadSessionAttendees(activeSession?.id);
  }, [activeSession?.id]);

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
          showToast?.(err.message || 'Could not update check-in status.', 'error');
          return;
        }
      }
    }

    setAttendees((prev) =>
      prev.map((att) =>
        att.id === id
          ? {
              ...att,
              checkedIn: newStatus,
              checkInTime: newStatus
                ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : null
            }
          : att
      )
    );
  };

  const handleScanQrCode = async (payload, overrideSessionId) => {
    const targetSessionId = overrideSessionId || activeSession?.id;
    const reqPayload = {
      ...payload,
      organizerId: isUuid(hostOrganizerId) ? hostOrganizerId : hostUuid,
      ...(isUuid(targetSessionId) ? { activeSessionId: targetSessionId } : {})
    };

    try {
      const res = await checkInApi.scan(reqPayload);
      if (res?.outcome === 'VALID_MATCH') {
        await loadSessionAttendees(targetSessionId);
      }
      return res;
    } catch (err) {
      if (!isNetworkOfflineError(err)) throw err;
      const match = attendees.find(
        (a) =>
          a.bookingId.toLowerCase() === String(payload.passCode || payload.qrToken || '').toLowerCase()
      );
      if (!match) {
        return { valid: false, outcome: 'INVALID', message: 'Invalid or cancelled pass' };
      }
      if (match.checkedIn) {
        return {
          valid: false,
          outcome: 'DUPLICATE',
          guestName: match.name,
          checkedInAt: new Date().toISOString()
        };
      }
      await toggleCheckIn(match.id);
      return { valid: true, outcome: 'VALID_MATCH', guestName: match.name };
    }
  };

  const handleSwitchSessionAndCheckIn = async (targetSessionId, rawCode) => {
    onSwitchSession?.(targetSessionId);
    return handleScanQrCode(rawCode, targetSessionId);
  };

  const handleCreateShareLink = async () => {
    if (!activeSession) return;
    setCreatingShare(true);
    try {
      const orgUuid = isUuid(hostOrganizerId) ? hostOrganizerId : hostUuid;
      const sessUuid = isUuid(activeSession.id) ? activeSession.id : hostUuid;
      const endPlus2h = activeSession.endDateTime
        ? new Date(new Date(activeSession.endDateTime).getTime() + 2 * 3600 * 1000).toISOString()
        : new Date(Date.now() + 12 * 3600 * 1000).toISOString();

      const res = await checkInApi.createShareLink({
        sessionId: sessUuid,
        organizerId: orgUuid,
        experienceTitle: activeSession.title,
        sessionLabel: `${activeSession.date} · ${activeSession.time}`,
        expiresAt: endPlus2h
      });
      setShareModal({
        ...res,
        url: `${window.location.origin}/checkin-staff?token=${encodeURIComponent(res.shareToken)}`
      });
    } catch (err) {
      showToast?.(err?.message || 'Could not generate temporary check-in link.', 'error');
    } finally {
      setCreatingShare(false);
    }
  };

  const copyBookingId = (bookingId) => {
    navigator.clipboard?.writeText?.(bookingId);
    setCopiedId(bookingId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const checkedCount = attendees.filter((a) => a.checkedIn).length;
  const awaitingCount = attendees.length - checkedCount;
  const checkInPercentage = attendees.length > 0 ? Math.round((checkedCount / attendees.length) * 100) : 0;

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

  if (!activeSession) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-8 text-center">
        <BrandLogo />
        <h2 className="mt-6 text-2xl font-extrabold text-[#1A1816]">No sessions scheduled yet</h2>
        <p className="mt-2 text-sm text-[#5C564E] max-w-md">
          Schedule a session for one of your experiences to start checking in attendees.
        </p>
        <button
          type="button"
          onClick={onBackToSessions}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1A1816] text-white px-6 py-3 text-sm font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sessions
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Minimal Distraction-Free Focus Header + Concurrent Session Switcher */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#EFECE6]">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToSessions}
              className="cursor-pointer shrink-0"
              aria-label="Back to Sessions"
            >
              <BrandLogo />
            </button>
            <span className="h-5 w-px bg-[#1A1816]/12 hidden sm:block" />
            <button
              type="button"
              onClick={onBackToSessions}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] whitespace-nowrap transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to All Sessions</span>
            </button>
          </div>

          <div className="w-full sm:w-auto sm:min-w-[300px] lg:min-w-[340px]">
            <CustomSelect
              ariaLabel="Switch active session"
              prefixLabel="Active Check-In Session"
              value={activeSession.id}
              onChange={(nextSid) => {
                if (nextSid && nextSid !== activeSession.id) {
                  onSwitchSession?.(nextSid);
                }
              }}
              variant="field"
              shape="pill"
              size="sm"
              align="right"
              triggerClassName="border border-[#1A1816]/12 font-bold"
              options={sessionsList.map((s) => ({
                value: s.id,
                label: s.title,
                subtitle: `${s.bucketLabel} · ${s.date} · ${s.time}`,
                image: s.image
              }))}
            />
          </div>
        </div>
      </header>

      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-6 space-y-5 pb-24 md:pb-8">

      {/* 2-Row Check-In Header Card */}
      <div className="p-6 sm:p-7 rounded-[32px] bg-white border border-[#1A1816]/8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
              <span>Session Check-In</span>
            </div>

            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816] leading-tight">
              {activeSession.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#5C564E]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#1A1816]">
                <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
                {activeSession.date} · {activeSession.time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#5C564E]" />
                {activeSession.venue}
              </span>
            </div>
          </div>

          {/* Warm Sunlit Progress Tile */}
          <div className="w-full md:w-[250px] shrink-0 space-y-2 p-4 sm:p-5 rounded-[24px] bg-[#F7E7C8]">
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

        {/* Bottom Action Row */}
        <div className="pt-4 border-t border-[#EFECE6] flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="hidden md:inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#F7E7C8]" />
            <span>Scan QR Pass</span>
          </button>

          <button
            type="button"
            disabled={creatingShare}
            onClick={handleCreateShareLink}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] bg-[#FAF9F6] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-3.5 h-3.5 text-[#00A8C6]" />
            <span>{creatingShare ? 'Creating...' : 'Share Check-In Link'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-[#EFECE6] rounded-[24px] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-full self-start">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              statusFilter === 'all' ? 'bg-[#1A1816] text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
            }`}
          >
            All ({attendees.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('checked_in')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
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
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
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
            placeholder="Search guest, booking ref, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-transparent focus:border-[#1A1816]/30 focus:outline-none text-xs text-[#1A1816]"
          />
        </div>
      </div>

      {/* Guest List Cards */}
      <div className="rounded-[28px] bg-[#EFECE6]/70 p-3 sm:p-4">
        <div className="hidden lg:grid grid-cols-12 gap-4 px-5 pb-3 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5C564E]">
          <div className="col-span-1">Pass</div>
          <div className="col-span-3">Guest</div>
          <div className="col-span-2">Booking Ref</div>
          <div className="col-span-2">Contact</div>
          <div className="col-span-2">Arrival Status</div>
          <div className="col-span-2 text-right">Action</div>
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

                <div className="lg:col-span-3 flex items-center gap-3">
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
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#1A1816] bg-[#FAF9F6] hover:bg-[#EFECE6] px-3 py-1 rounded-full transition-colors cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 text-xs text-[#5C564E] hover:text-[#1A1816]"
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

                <div className="lg:col-span-2 flex lg:justify-end">
                  <button
                    type="button"
                    onClick={() => toggleCheckIn(att.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
          {filteredAttendees.length === 0 && (
            <div className="bg-white rounded-[20px] p-8 text-center space-y-1">
              <Users className="w-6 h-6 text-[#5C564E] mx-auto" />
              <p className="text-sm font-bold text-[#1A1816]">No guests match this search</p>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Mobile Scan Button (<768px) */}
      <div className="md:hidden fixed bottom-4 inset-x-4 z-40">
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="w-full py-3.5 rounded-full bg-[#1A1816] text-white text-sm font-bold shadow-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <QrCode className="w-4 h-4 text-[#F7E7C8]" />
          <span>Scan QR Pass</span>
        </button>
      </div>

      <QrScannerModal
        open={scannerOpen}
        activeSession={activeSession}
        onClose={() => setScannerOpen(false)}
        onScanCode={(payload) => handleScanQrCode(payload)}
        onSwitchSessionAndCheckIn={handleSwitchSessionAndCheckIn}
      />

      {/* Temporary Co-Host / Staff Check-In Link Modal */}
      {shareModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] block">
                  Co-Host Access
                </span>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  Temporary Check-In Link
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  Scoped strictly to {shareModal.experienceTitle}. Zero access to payouts, settings, or other cohorts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModal(null)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#1A1816]/10 rounded-2xl p-4 space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block mb-1">
                  Staff Scanner URL
                </span>
                <p className="text-xs font-mono text-[#1A1816] break-all bg-[#FAF9F6] p-2.5 rounded-xl">
                  {shareModal.url}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                    6-Digit Staff PIN
                  </span>
                  <span className="font-mono text-2xl font-extrabold tracking-[0.2em] text-[#1A1816]">
                    {shareModal.pin}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText?.(
                      `Weekend Co-Host Check-In\nLink: ${shareModal.url}\nPIN: ${shareModal.pin}`
                    );
                    showToast?.('Copied staff check-in link and PIN.');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#F7E7C8]" />
                  <span>Copy Link &amp; PIN</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
