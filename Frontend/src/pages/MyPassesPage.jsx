import React, { useState, useEffect } from 'react';
import {
  QrCode, Calendar, Clock, MapPin, ArrowRight, Ticket, Heart,
  ShieldCheck, X, Loader2
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { bookingApi, paymentApi } from '../server';
import {
  isUuid,
  fetchUserPassesFromBackend,
  isNetworkOfflineError
} from '../lib/backendSync';

export const MyPassesPage = ({
  experiences = [],
  initialTab = 'upcoming',
  onTabChange,
  onExplore,
  onOpenExperience,
  onOpenDigitalPass,
  onBookingCancelled,
  showToast
}) => {
  const { passes, user, cancelPass } = useAuth();
  const { wishlistIds, toggleWishlist } = useWishlist();
  const [activeTab, setActiveTab] = useState(initialTab || 'upcoming');
  const [backendPasses, setBackendPasses] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelCount, setCancelCount] = useState(1);

  useEffect(() => {
    if (cancelTarget) {
      const total = Math.max(1, Number(cancelTarget.guests || cancelTarget.guestCount || 1));
      setCancelCount(total);
    }
  }, [cancelTarget]);

  useEffect(() => {
    if (initialTab && ['upcoming', 'saved', 'past'].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabSelect = (nextTab) => {
    setActiveTab(nextTab);
    onTabChange?.(nextTab);
  };

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    fetchUserPassesFromBackend(user.id, experiences, user.name)
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        setBackendPasses(list);
      })
      .catch(() => {
        // Backend offline locally — rely on local wallet passes
      });
    return () => {
      active = false;
    };
  }, [user?.id, user?.name, experiences]);

  // Merge backend bookings with local passes without duplicating bookingId or code
  const mergedPasses = React.useMemo(() => {
    const byKey = new Map();
    backendPasses.forEach((p) => {
      const k = p.bookingId || p.code;
      if (k) byKey.set(k, p);
    });
    passes.forEach((p) => {
      const k = p.bookingId || p.code;
      if (!k) return;
      // For registered DB users, never mix in old localStorage-only passes that don't exist in MySQL
      if (isUuid(user?.id) && (!p.bookingId || !isUuid(p.bookingId))) {
        return;
      }
      if (!byKey.has(k)) {
        byKey.set(k, p);
      } else {
        // Keep richer local display details (like title/venue/date) if backend pass had fallback labels
        const existing = byKey.get(k);
        byKey.set(k, {
          ...p,
          ...existing,
          experienceTitle:
            existing.experienceTitle !== 'Weekend Cohort Pass'
              ? existing.experienceTitle
              : p.experienceTitle,
          date:
            existing.date !== 'Scheduled Weekend' ? existing.date : p.date,
          time:
            existing.time !== 'Check booking details' ? existing.time : p.time,
          venue:
            existing.venue !== 'Pune Weekend Venue' ? existing.venue : p.venue
        });
      }
    });
    return Array.from(byKey.values());
  }, [backendPasses, passes, user?.id]);

  const getPassStartMs = (pass) => {
    if (pass?.startDateTime) {
      const ms = new Date(pass.startDateTime).getTime();
      if (!Number.isNaN(ms)) return ms;
    }
    if (pass?.date) {
      const dateStr = String(pass.date).replace(/^[A-Za-z]+,\s*/, '');
      const timeStr = pass?.time ? String(pass.time).split('–')[0].split('-')[0].trim() : '';
      const combined = new Date(`${dateStr} ${timeStr}`.trim()).getTime();
      if (!Number.isNaN(combined)) return combined;
    }
    return null;
  };

  const isWithinRefundWindow = (pass) => {
    const startMs = getPassStartMs(pass);
    if (!startMs) return true;
    return startMs - Date.now() >= 24 * 60 * 60 * 1000;
  };

  const handleConfirmCancel = async () => {
    const pass = cancelTarget;
    if (!pass) return;
    const targetId = pass.bookingId || pass.code;
    const isPending = String(pass.bookingStatus || '').toUpperCase() === 'PENDING';
    if (!isPending && !isWithinRefundWindow(pass)) {
      showToast?.('Refunds are only allowed up to 24 hours before the session starts.');
      setCancelTarget(null);
      return;
    }
    const totalGuests = Math.max(1, Number(pass.guests || pass.guestCount || 1));
    const seatsToCancel = Math.min(totalGuests, Math.max(1, Number(cancelCount) || totalGuests));
    const isPartialCancel = seatsToCancel < totalGuests;
    const totalPaidNum = Number(pass.totalPaid || 0);
    const refundAmount = isPartialCancel
      ? Number(((totalPaidNum / totalGuests) * seatsToCancel).toFixed(2))
      : totalPaidNum;

    setCancellingId(targetId);
    let refunded = !isPending && Boolean(pass.paymentId || totalPaidNum);
    try {
      if (pass.bookingId && isUuid(pass.bookingId)) {
        if (isPartialCancel) {
          await bookingApi.cancelPartial(pass.bookingId, seatsToCancel);
        } else {
          await bookingApi.cancel(pass.bookingId);
        }
      } else if (!isPending && pass.paymentId && isUuid(pass.paymentId)) {
        await paymentApi.requestRefund(pass.paymentId, {
          amount: refundAmount,
          reason: isPartialCancel
            ? `Partial cancellation (${seatsToCancel} of ${totalGuests} passes)`
            : 'Cancelled by user'
        });
        refunded = true;
      }
    } catch (err) {
      if (!isNetworkOfflineError(err)) {
        showToast?.(err.message || 'Could not cancel booking right now.');
        setCancellingId(null);
        return;
      }
    }

    if (isPartialCancel) {
      const remainingGuests = totalGuests - seatsToCancel;
      const remainingPaid = Math.max(0, Number((totalPaidNum - refundAmount).toFixed(2)));
      setBackendPasses((prev) =>
        prev.map((p) =>
          p.bookingId === pass.bookingId || p.code === pass.code
            ? {
                ...p,
                guests: remainingGuests,
                guestCount: remainingGuests,
                totalPaid: remainingPaid,
                coGuests: Array.isArray(p.coGuests)
                  ? p.coGuests.slice(0, Math.max(0, remainingGuests - 1))
                  : p.coGuests
              }
            : p
        )
      );
      onBookingCancelled?.({ ...pass, cancelledSeats: seatsToCancel });
      setCancellingId(null);
      setCancelTarget(null);
      showToast?.(
        isPending
          ? `Released ${seatsToCancel} of ${totalGuests} held spots.`
          : `Cancelled ${seatsToCancel} of ${totalGuests} passes — ₹${refundAmount} refunded & ${seatsToCancel} spot${seatsToCancel > 1 ? 's' : ''} released.`
      );
      return;
    }

    // Move backend pass cleanly to CANCELLED archive so refund status stays visible
    setBackendPasses((prev) =>
      prev.map((p) =>
        p.bookingId === pass.bookingId || p.code === pass.code
          ? {
              ...p,
              bookingStatus: 'CANCELLED',
              refundStatus: refunded ? 'REFUNDED' : p.refundStatus,
              cancelAt: new Date().toISOString(),
              isPast: true
            }
          : p
      )
    );
    // Keep local pass in Past & Cancelled archive with Refunded status
    if (!pass.isBackend) {
      cancelPass(targetId, refunded);
    }
    onBookingCancelled?.(pass);
    setCancellingId(null);
    setCancelTarget(null);
    showToast?.(
      isPending
        ? 'Seat hold cancelled and released.'
        : 'Pass cancelled — refund completed & seat released.'
    );
  };

  const upcomingPasses = mergedPasses.filter((p) => {
    const st = String(p.bookingStatus || 'CONFIRMED').toUpperCase();
    return !p.isPast && st !== 'CANCELLED' && st !== 'EXPIRED';
  });
  const pastPasses = mergedPasses.filter((p) => {
    const st = String(p.bookingStatus || 'CONFIRMED').toUpperCase();
    return p.isPast || st === 'CANCELLED' || st === 'EXPIRED';
  });
  const savedExperiences = experiences.filter((exp) => wishlistIds.includes(exp.id));

  const getStatusMeta = (pass) => {
    const st = String(pass.bookingStatus || 'CONFIRMED').toUpperCase();
    if (st === 'CANCELLED') {
      const isRefunded = pass.refundStatus === 'REFUNDED' || Boolean(pass.paymentId) || Number(pass.totalPaid || 0) > 0;
      return {
        label: isRefunded ? 'Cancelled · Refunded' : 'Cancelled',
        cls: 'bg-[#1A1816]/10 text-[#5C564E]',
        isArchived: true,
        isPending: false,
      };
    }
    if (st === 'EXPIRED') {
      return {
        label: 'Hold Expired',
        cls: 'bg-[#EFECE6] text-[#5C564E]',
        isArchived: true,
        isPending: false,
      };
    }
    if (st === 'PENDING') {
      return {
        label: 'Payment Pending · 5-Min Hold',
        cls: 'bg-[#FFFBEB] text-[#B45309]',
        isArchived: false,
        isPending: true,
      };
    }
    return {
      label: pass.isPast ? 'Completed' : 'Confirmed Pass',
      cls: 'bg-[#0891B2] text-white',
      isArchived: Boolean(pass.isPast),
      isPending: false,
    };
  };

  const renderPerforatedTicket = (pass) => {
    const meta = getStatusMeta(pass);
    const isMuted = meta.isArchived;
    const refundEligible = meta.isPending || isWithinRefundWindow(pass);

    return (
      <div key={pass.bookingId || pass.code} className={`overflow-visible ${isMuted ? 'opacity-80' : ''}`}>
        {/* Top Half */}
        <div className={`${isMuted ? 'bg-[#EFECE6]' : 'bg-[#F7E7C8]'} rounded-t-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <img
              src={pass.coverImage || '/media/exp-boardgames.jpg'}
              alt={pass.experienceTitle}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0 bg-[#EFECE6] ${isMuted ? 'grayscale-[45%]' : ''}`}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                  ADMIT {pass.guestCount || 1}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${meta.cls}`}>
                  {meta.label}
                </span>
                {!meta.isArchived && !meta.isPending && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816]/10 text-[#1A1816] text-[10px] font-bold">
                    {refundEligible ? 'Free cancel up to 24h before' : 'Refund window closed (<24h)'}
                  </span>
                )}
              </div>

              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816] truncate">
                {pass.experienceTitle}
              </h3>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C564E] font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#0891B2]" />
                  {pass.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0891B2]" />
                  {pass.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0891B2]" />
                  {pass.venue}
                </span>
              </div>
              {Array.isArray(pass.coGuests) && pass.coGuests.length > 0 && (
                <p className="text-[11px] font-semibold text-[#1A1816]/80 pt-0.5">
                  With:{' '}
                  {pass.coGuests
                    .map((cg) =>
                      typeof cg === 'string'
                        ? cg
                        : cg?.fullName
                        ? `${cg.fullName}${cg.age ? ` (${cg.age})` : ''}`
                        : ''
                    )
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Perforated Divider */}
        <div className={`relative ${isMuted ? 'bg-[#EFECE6]' : 'bg-[#F7E7C8]'} py-0.5`}>
          <span
            aria-hidden="true"
            className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
          />
          <div className="border-t-2 border-dashed border-[#1A1816]/15 mx-4" />
          <span
            aria-hidden="true"
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
          />
        </div>

        {/* Bottom Stub */}
        <div className={`${isMuted ? 'bg-[#EFECE6]' : 'bg-[#F7E7C8]'} rounded-b-[28px] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4`}>
          <div className="flex items-center gap-3 bg-white/85 rounded-2xl px-4 py-2.5">
            <QrCode className="w-7 h-7 text-[#1A1816] shrink-0" />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block leading-none">
                {meta.isArchived ? 'Reference Code' : 'Pass Code · Check-In'}
              </span>
              <span className="font-mono text-xs sm:text-sm font-extrabold text-[#1A1816]">
                {pass.code}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pass.totalPaid !== undefined && (
              <span className="px-3.5 py-2 rounded-full bg-white/75 text-xs font-extrabold text-[#1A1816]">
                {String(pass.bookingStatus).toUpperCase() === 'CANCELLED' &&
                (pass.refundStatus === 'REFUNDED' || pass.paymentId || Number(pass.totalPaid || 0) > 0)
                  ? `Refunded ₹${pass.totalPaid}`
                  : String(pass.bookingStatus).toUpperCase() === 'EXPIRED'
                  ? 'Seat Released'
                  : `Paid ₹${pass.totalPaid}`}
              </span>
            )}
            {!meta.isArchived && (
              <button
                type="button"
                disabled={cancellingId === (pass.bookingId || pass.code) || !refundEligible}
                onClick={() => setCancelTarget(pass)}
                className="px-3.5 py-2 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {meta.isPending ? 'Cancel Hold' : refundEligible ? 'Cancel & Refund' : 'Refund Closed'}
              </button>
            )}
            {!meta.isArchived && onOpenDigitalPass && (
              <button
                type="button"
                onClick={() => onOpenDigitalPass(pass)}
                className="px-3.5 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Digital Pass
              </button>
            )}
            {pass.experienceId && onOpenExperience && (
              <button
                type="button"
                onClick={() => onOpenExperience(pass.experienceId)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>{meta.isArchived ? 'Book Again' : 'View Experience'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      {/* Warm Sand Header */}
      <div className="bg-[#F7E7C8] rounded-[28px] px-7 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] block">
            Guest Pass Wallet · {user?.name || 'Guest'}
          </span>
          <h1 className="font-hero-display text-2xl sm:text-4xl font-extrabold text-[#1A1816]">
            My Passes<span className="text-[#00A8C6]">.</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={onExplore}
          className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Browse Discover</span>
          <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
        </button>
      </div>

      {/* 3-Tab Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ContinuousTabs
          tabs={[
            { id: 'upcoming', label: `Upcoming Passes (${upcomingPasses.length})` },
            { id: 'saved', label: `Saved (${savedExperiences.length})` },
            { id: 'past', label: `Past & Cancelled (${pastPasses.length})` }
          ]}
          activeId={activeTab}
          onChange={handleTabSelect}
          layoutId="my-passes-tabs"
        />
      </div>

      {/* Tab Content */}
      {activeTab === 'upcoming' && (
        upcomingPasses.length === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] text-[#1A1816] flex items-center justify-center mx-auto">
              <Ticket className="w-6 h-6 text-[#00A8C6]" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="font-display text-xl font-extrabold text-[#1A1816]">
                No upcoming passes yet
              </h2>
              <p className="text-sm text-[#5C564E]">
                Claim a spot in any Saturday or Sunday cohort and your perforated digital pass will appear right here.
              </p>
            </div>
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-6 py-3.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Explore This Weekend</span>
              <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {upcomingPasses.map(renderPerforatedTicket)}
          </div>
        )
      )}

      {activeTab === 'saved' && (
        savedExperiences.length === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFECE6] text-[#1A1816] flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-[#00A8C6]" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="font-display text-xl font-extrabold text-[#1A1816]">
                No saved experiences yet
              </h2>
              <p className="text-sm text-[#5C564E]">
                Tap the heart icon on any experience page to bookmark cohorts for your next weekend plan.
              </p>
            </div>
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-6 py-3.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Explore Experiences</span>
              <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedExperiences.map((exp) => (
              <div
                key={exp.id}
                className="bg-white rounded-[28px] p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={exp.images?.[0] || '/media/exp-trek.jpg'}
                    alt={exp.title}
                    className="w-24 h-24 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] block">
                      {exp.categoryLabel} · {exp.location?.city}
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1A1816] line-clamp-2">
                      {exp.title}
                    </h3>
                    <p className="text-xs font-medium text-[#5C564E]">
                      ₹{exp.price} per pass · {exp.duration}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      toggleWishlist(exp.id);
                      showToast?.('Removed from Saved');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-[#00A8C6] text-[#00A8C6]" />
                    <span>Remove</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenExperience?.(exp.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>Book Now</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {activeTab === 'past' && (
        pastPasses.length === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center space-y-3">
            <h2 className="font-display text-xl font-extrabold text-[#1A1816]">
              No past, expired, or cancelled passes
            </h2>
            <p className="text-sm text-[#5C564E] max-w-md mx-auto">
              Completed weekends, cancelled refunds, and expired 5-minute seat holds will show up here for your records.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {pastPasses.map(renderPerforatedTicket)}
          </div>
        )
      )}

      {/* Cancel & Refund Breakdown Modal (Airbnb Experiences–inspired) */}
      <AnimatePresence>
        {cancelTarget && (() => {
          const isPending = String(cancelTarget.bookingStatus || '').toUpperCase() === 'PENDING';
          const isBusy = cancellingId === (cancelTarget.bookingId || cancelTarget.code);
          const paid = Number(cancelTarget.totalPaid ?? 0);
          const totalGuests = Math.max(1, Number(cancelTarget.guests || cancelTarget.guestCount || 1));
          const seatsToCancel = Math.min(totalGuests, Math.max(1, Number(cancelCount) || totalGuests));
          const isPartialCancel = seatsToCancel < totalGuests;
          const refundPreview = isPartialCancel
            ? Number(((paid / totalGuests) * seatsToCancel).toFixed(2))
            : paid;

          return (
            <motion.div
              key="cancel-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isBusy && setCancelTarget(null)}
              className="fixed inset-0 z-[100] bg-[#1A1816]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 6 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-[32px] p-6 sm:p-7 max-w-md w-full space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0891B2] block">
                      {isPending ? 'Release Seat Hold' : 'Cancel & Refund Preview'}
                    </span>
                    <h3 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                      {isPending ? 'Release your hold?' : 'Cancel this pass?'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setCancelTarget(null)}
                    aria-label="Close modal"
                    className="w-9 h-9 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] flex items-center justify-center text-[#1A1816] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-[#F7E7C8]/65 p-4 space-y-1">
                  <p className="font-display text-sm font-extrabold text-[#1A1816]">
                    {cancelTarget.experienceTitle}
                  </p>
                  <p className="text-xs text-[#5C564E] font-medium">
                    {cancelTarget.date} · {cancelTarget.time}
                  </p>
                </div>

                {totalGuests > 1 && (
                  <div className="rounded-2xl bg-[#EFECE6]/70 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#1A1816]">How many passes to cancel?</p>
                        <p className="text-[11px] text-[#5C564E]">
                          {totalGuests} passes booked · {totalGuests - seatsToCancel} will remain active
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy || seatsToCancel <= 1}
                          onClick={() => setCancelCount((c) => Math.max(1, c - 1))}
                          className="w-8 h-8 rounded-full bg-white text-[#1A1816] font-extrabold text-sm hover:bg-[#F7E7C8] disabled:opacity-40 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold text-[#1A1816]">
                          {seatsToCancel}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy || seatsToCancel >= totalGuests}
                          onClick={() => setCancelCount((c) => Math.min(totalGuests, c + 1))}
                          className="w-8 h-8 rounded-full bg-white text-[#1A1816] font-extrabold text-sm hover:bg-[#F7E7C8] disabled:opacity-40 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setCancelCount(totalGuests)}
                        className="text-[11px] font-bold text-[#0891B2] hover:underline cursor-pointer"
                      >
                        Cancel all ({totalGuests})
                      </button>
                    </div>
                  </div>
                )}

                {!isPending && (
                  <div className="rounded-2xl bg-[#EFECE6]/60 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between text-[#5C564E]">
                      <span>{isPartialCancel ? `Cancelling ${seatsToCancel} of ${totalGuests} passes` : 'Amount paid'}</span>
                      <span className="font-bold text-[#1A1816]">₹{paid}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#5C564E]">
                      <span>Cancellation fee</span>
                      <span className="font-bold text-[#1A1816]">₹0</span>
                    </div>
                    <div className="pt-2.5 border-t border-[#1A1816]/10 flex items-center justify-between text-sm font-extrabold text-[#1A1816]">
                      <span>Estimated refund</span>
                      <span className="text-[#0891B2]">₹{refundPreview}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-[#5C564E]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0891B2] shrink-0" />
                      <span>Refunded to original payment method (3–5 business days).</span>
                    </div>
                  </div>
                )}

                <p className="text-xs text-[#5C564E] leading-relaxed">
                  {isPartialCancel
                    ? `Your ${seatsToCancel} cancelled spot${seatsToCancel > 1 ? 's' : ''} will be released immediately and the first person on the waitlist will be notified by email.`
                    : 'Your reserved seat will be released immediately and the first person on the waitlist will be notified by email.'}
                </p>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setCancelTarget(null)}
                    className="flex-1 py-3 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Keep Pass
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleConfirmCancel}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F7E7C8]" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>
                        {isPending
                          ? isPartialCancel
                            ? `Release ${seatsToCancel}`
                            : 'Release Hold'
                          : isPartialCancel
                            ? `Refund ₹${refundPreview}`
                            : 'Confirm Refund'}
                      </span>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};
