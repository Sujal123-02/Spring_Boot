import React, { useState, useEffect } from 'react';
import {
  QrCode, Calendar, Clock, MapPin, ArrowRight, Ticket, Heart
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { EXPERIENCES } from '../data/mockData';
import { bookingApi } from '../server';
import {
  isUuid,
  fetchUserPassesFromBackend,
  isNetworkOfflineError
} from '../lib/backendSync';

export const MyPassesPage = ({
  experiences = EXPERIENCES,
  initialTab = 'upcoming',
  onTabChange,
  onExplore,
  onOpenExperience,
  onOpenDigitalPass,
  showToast
}) => {
  const { passes, user, removePass } = useAuth();
  const { wishlistIds, toggleWishlist } = useWishlist();
  const [activeTab, setActiveTab] = useState(initialTab || 'upcoming');
  const [backendPasses, setBackendPasses] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);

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
  }, [backendPasses, passes]);

  const handleCancelPass = async (pass) => {
    const targetId = pass.bookingId || pass.code;
    setCancellingId(targetId);
    try {
      if (pass.bookingId && isUuid(pass.bookingId)) {
        await bookingApi.cancel(pass.bookingId);
      }
    } catch (err) {
      if (!isNetworkOfflineError(err)) {
        showToast?.(err.message || 'Could not cancel booking right now.');
        setCancellingId(null);
        return;
      }
    }
    setBackendPasses((prev) =>
      prev.filter((p) => p.bookingId !== pass.bookingId && p.code !== pass.code)
    );
    removePass(targetId);
    setCancellingId(null);
    showToast?.('Pass cancelled');
  };

  const upcomingPasses = mergedPasses.filter((p) => !p.isPast);
  const pastPasses = mergedPasses.filter((p) => p.isPast);
  const savedExperiences = experiences.filter((exp) => wishlistIds.includes(exp.id));

  const renderPerforatedTicket = (pass) => (
    <div key={pass.code} className="overflow-visible">
      {/* Top Half */}
      <div className="bg-[#F7E7C8] rounded-t-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <img
            src={pass.coverImage || '/media/exp-boardgames.jpg'}
            alt={pass.experienceTitle}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                ADMIT {pass.guestCount || 1}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6] text-white text-[10px] font-bold">
                {pass.isPast ? 'Completed' : 'Confirmed Pass'}
              </span>
              {!pass.isPast && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816]/10 text-[#1A1816] text-[10px] font-bold">
                  Weekend plans locked
                </span>
              )}
            </div>

            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816] truncate">
              {pass.experienceTitle}
            </h3>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C564E] font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#00A8C6]" />
                {pass.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
                {pass.time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00A8C6]" />
                {pass.venue}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Perforated Divider */}
      <div className="relative bg-[#F7E7C8] py-0.5">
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
      <div className="bg-[#F7E7C8] rounded-b-[28px] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 bg-white/85 rounded-2xl px-4 py-2.5">
          <QrCode className="w-7 h-7 text-[#1A1816] shrink-0" />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block leading-none">
              Pass Code · Check-In
            </span>
            <span className="font-mono text-xs sm:text-sm font-extrabold text-[#1A1816]">
              {pass.code}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {pass.totalPaid && (
            <span className="px-3.5 py-2 rounded-full bg-white/75 text-xs font-extrabold text-[#1A1816]">
              Paid ₹{pass.totalPaid}
            </span>
          )}
          {!pass.isPast && (
            <button
              type="button"
              disabled={cancellingId === (pass.bookingId || pass.code)}
              onClick={() => handleCancelPass(pass)}
              className="px-3.5 py-2 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancellingId === (pass.bookingId || pass.code) ? 'Cancelling...' : 'Cancel Pass'}
            </button>
          )}
          {onOpenDigitalPass && (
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
              <span>View Experience</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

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
            { id: 'past', label: `Past Weekends (${pastPasses.length})` }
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
              No past weekends logged yet
            </h2>
            <p className="text-sm text-[#5C564E] max-w-md mx-auto">
              After you attend a booked session, your weekend pass archive will live right here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {pastPasses.map(renderPerforatedTicket)}
          </div>
        )
      )}
    </div>
  );
};
