import React, { useState, useEffect } from 'react';
import {
  Clock, Users, MapPin, ShieldCheck, ArrowLeft,
  CheckCircle2, PackageCheck, Sparkles, Check, ArrowRight,
  Minus, Plus, Calendar
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { CarouselSlider } from '../components/watermelon/CarouselSlider';
import { SaveButton } from '../components/watermelon/SaveButton';
import { CustomSelect } from '../components/CustomSelect';
import { useWishlist } from '../context/WishlistContext';
import { sessionApi, waitlistApi } from '../server';
import {
  isUuid,
  mapSessionFromBackend,
  toBackendUuid,
  isNetworkOfflineError
} from '../lib/backendSync';

const formatCompactSessionLabel = (sess) => {
  if (!sess) return 'Select session';
  const match = String(sess.date || '').match(/^([A-Za-z]{3})[a-z]*,\s*(\d{1,2})\s+([A-Za-z]{3})/);
  const shortDate = match ? `${match[1]}, ${match[2]} ${match[3]}` : sess.date;
  const isSoldOut =
    sess.status === 'SOLD_OUT' ||
    sess.status === 'CLOSED' ||
    (typeof sess.availableSpots === 'number' && sess.availableSpots <= 0);
  const tail = isSoldOut ? 'Waitlist' : `${sess.availableSpots} left`;
  return `${shortDate} · ${sess.startTime} (${tail})`;
};

const buildPassSerial = (dateStr, guestCount) => {
  const match = String(dateStr || '').match(/(\d{1,2})\s+([A-Za-z]{3})/);
  const token = match ? `${match[1].padStart(2, '0')}${match[2].toUpperCase()}` : 'WKND';
  return `PASS #WKD-${token}-01 · ADMIT ${guestCount}`;
};

export const ExperienceDetailPage = ({
  experience,
  currentUser,
  showToast,
  onUpdateSessions,
  onBack,
  onBookSession
}) => {
  if (!experience) return null;

  const { isWishlisted, toggleWishlist } = useWishlist();
  const prefersReducedMotion = useReducedMotion();
  const sessions = experience.sessions || [];
  const defaultSession = sessions.find((s) => s.status === 'OPEN' && s.availableSpots > 0) || sessions[0] || null;
  const isSaved = isWishlisted(experience.id);

  const [selectedSession, setSelectedSession] = useState(defaultSession);
  const [guestCount, setGuestCount] = useState(1);

  const sessionOptions = sessions.map((sess) => {
    const isSoldOut =
      sess.status === 'SOLD_OUT' ||
      sess.status === 'CLOSED' ||
      (typeof sess.availableSpots === 'number' && sess.availableSpots <= 0);
    return {
      value: sess.id,
      label: formatCompactSessionLabel(sess),
      subtitle: isSoldOut
        ? `${sess.date} · Waitlist available`
        : `${sess.date} · ${sess.startTime} – ${sess.endTime} (${sess.availableSpots} spots left)`
    };
  });

  useEffect(() => {
    const list = experience.sessions || [];
    const firstOpen = list.find((s) => s.status === 'OPEN' && s.availableSpots > 0) || list[0] || null;
    setSelectedSession(firstOpen);
    setGuestCount(1);
  }, [experience]);

  // Refresh live sessions from Experience microservice (9005) when viewing a backend experience
  useEffect(() => {
    if (!experience?.id || !isUuid(experience.id)) return undefined;
    let active = true;
    sessionApi
      .getByExperienceId(experience.id)
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const mapped = list.map(mapSessionFromBackend).filter(Boolean);
        if (mapped.length > 0) {
          onUpdateSessions?.(experience.id, mapped);
        }
      })
      .catch(() => {
        // Backend offline locally — keep existing sessions
      });
    return () => {
      active = false;
    };
  }, [experience?.id]);

  const isSelectedSoldOut =
    !selectedSession ||
    selectedSession.status === 'SOLD_OUT' ||
    selectedSession.status === 'CLOSED' ||
    (typeof selectedSession.availableSpots === 'number' && selectedSession.availableSpots <= 0);

  const maxSpots = isSelectedSoldOut ? 1 : Math.min(selectedSession?.availableSpots || 6, 6);

  useEffect(() => {
    if (guestCount > maxSpots) {
      setGuestCount(Math.max(1, maxSpots));
    }
  }, [maxSpots, guestCount]);

  const platformFeePerGuest = 49;
  const passSubtotal = experience.price * guestCount;
  const platformTotal = platformFeePerGuest * guestCount;
  const grandTotal = passSubtotal + platformTotal;

  const handlePrimaryTicketAction = async () => {
    if (isSelectedSoldOut) {
      if (selectedSession?.id && isUuid(selectedSession.id)) {
        try {
          const resp = await waitlistApi.join({
            sessionId: selectedSession.id,
            userId: toBackendUuid(currentUser?.id, 'USER')
          });
          showToast?.(
            `Added to priority waitlist (Position #${resp?.position || 1}) for ${selectedSession?.date || experience.title}.`
          );
          return;
        } catch (err) {
          if (!isNetworkOfflineError(err)) {
            showToast?.(err.message || 'Could not join waitlist right now.');
            return;
          }
        }
      }
      showToast?.(
        `Added to priority waitlist for ${selectedSession?.date || experience.title}. We'll notify you if a spot opens.`
      );
      return;
    }
    onBookSession?.(experience, selectedSession, guestCount);
  };

  const revealMotion = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.3, delay, ease: 'easeOut' }
        };

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-6 sm:pt-8 pb-12 space-y-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] transition-colors duration-150 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to experiences
        </button>

        <div className="flex items-center gap-2">
          <SaveButton
            saved={isSaved}
            onToggle={() => {
              const nextSaved = toggleWishlist(experience.id);
              showToast?.(nextSaved ? 'Saved to My Passes' : 'Removed from Saved');
            }}
          />
        </div>
      </div>

      {/* Header & Title Section */}
      <motion.div {...revealMotion(0)} className="space-y-3 pb-1">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C564E]">
          <span className="font-bold uppercase tracking-wider text-[#00A8C6]">
            {experience.categoryLabel}
          </span>
          <span>•</span>
          <span className="font-medium text-[#1A1816]">
            {experience.difficulty}
          </span>
          <span>•</span>
          <span className="font-bold text-[#1A1816]">
            {experience.groupSize}
          </span>
          <span>•</span>
          <span className="font-medium text-[#5C564E]">
            {experience.duration}
          </span>
        </div>

        <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
          {experience.title}
        </h1>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#5C564E]">
          <p className="flex items-center gap-1.5 font-semibold text-[#1A1816]">
            <MapPin className="w-4 h-4 text-[#00A8C6] shrink-0" />
            {experience.location.venueName}, {experience.location.city}
          </p>
          <span className="text-xs sm:text-sm text-[#5C564E]">
            {experience.tagline}
          </span>
        </div>

        {/* Vibe Check Pills */}
        {Array.isArray(experience.vibeTags) && experience.vibeTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mr-1">
              Vibe Check:
            </span>
            {experience.vibeTags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#1A1816] text-xs font-semibold"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </motion.div>

      {/* Immersive Gallery + Lightbox Viewer */}
      <motion.div {...revealMotion(0.05)}>
        <CarouselSlider images={experience.images} title={experience.title} />
      </motion.div>

      {/* TWO-COLUMN EDITORIAL LAYOUT (Sticky Weekend Pass beside Left Details) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* LEFT COLUMN (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Meet Your Host */}
          <motion.div {...revealMotion(0.1)} className="p-6 sm:p-7 rounded-[28px] bg-white space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={experience.host.avatar}
                  alt={experience.host.name}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover"
                />
                <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#00A8C6] text-white flex items-center justify-center ring-2 ring-white">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block w-full">
                    Meet Your Host
                  </span>
                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1A1816]">
                    Hosted by {experience.host.name}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
                    Vetted Host
                  </span>
                </div>
                <p className="text-xs text-[#5C564E]">
                  {experience.host.title} • {experience.location.city} host community
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed italic pt-3 border-t border-[#EFECE6]">
              &ldquo;{experience.host.bio}&rdquo;
            </p>
          </motion.div>

          {/* 2. Solo-Friendly Guarantee */}
          <motion.div {...revealMotion(0.14)} className="p-6 sm:p-7 rounded-[28px] bg-[#EFECE6] flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-white text-[#1A1816] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#00A8C6]" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] block">
                Solo-Friendly Guarantee
              </span>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1A1816]">
                Coming alone? You’ll feel right at home in the first 5 minutes.
              </h3>
              <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                Most attendees arrive solo. Your host greets everyone personally and leads an easy, zero-awkwardness icebreaker before things kick off.
              </p>
            </div>
          </motion.div>

          {/* 3. Session Highlights */}
          <motion.div {...revealMotion(0.18)} className="p-6 sm:p-7 rounded-[28px] bg-white space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C564E]">
              Session Highlights
            </h3>

            <div className="divide-y divide-[#EFECE6]">
              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    {experience.duration} total duration
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Paced intentionally with welcome refreshments, guided activities, and social breaks.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    Small group ({experience.groupSize})
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Capped for genuine table interaction and personalized guidance from hosts.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    Everything provided
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Gear, materials, tastings, and table accessories are covered in your pass.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    {experience.difficulty}
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    No prior background required. Hosts guide every step so beginners feel welcome.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 4. What to Expect */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-[#EFECE6] space-y-3">
            <h3 className="font-display text-xl font-extrabold text-[#1A1816] tracking-tight">
              What to expect
            </h3>
            <div className="text-xs sm:text-sm text-[#5C564E] leading-relaxed space-y-3 whitespace-pre-line">
              {experience.description}
            </div>
          </div>

          {/* 5. Visual Activity Itinerary (Vertical Timeline) */}
          {experience.itinerary && experience.itinerary.length > 0 && (
            <div className="bg-white p-6 sm:p-7 rounded-[28px] space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-extrabold text-[#1A1816] tracking-tight">
                  Activity Itinerary
                </h3>
                <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-[11px] font-bold text-[#5C564E]">
                  {experience.duration} flow
                </span>
              </div>

              <div className="relative pl-6 ml-2 border-l-2 border-[#EFECE6] space-y-6">
                {experience.itinerary.map((step, idx) => (
                  <div key={idx} className="relative">
                    {/* Circular Timeline Node */}
                    <span
                      aria-hidden="true"
                      className="absolute -left-[31px] top-1 w-3 h-3 rounded-full bg-[#00A8C6] ring-4 ring-white"
                    />
                    <div className="space-y-1.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] font-mono text-[11px] font-bold">
                        {step.time}
                      </span>
                      <h4 className="text-sm sm:text-base font-extrabold text-[#1A1816]">
                        {step.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (lg:col-span-5): COMPACT STICKY "WEEKEND PASS" TICKET */}
        <motion.div
          {...revealMotion(0.12)}
          className="lg:col-span-5 lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto no-scrollbar px-3 -mx-3"
        >
          <div className="overflow-visible">
            {/* TICKET TOP HALF (Compact so CTA always sits above the fold) */}
            <div className="bg-[#F7E7C8] rounded-t-[28px] p-5 sm:p-6 space-y-4">
              {/* Top Meta Row */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C564E]">
                  Weekend Pass · {experience.location.city}
                </span>
                <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                  Zero-scalp pricing
                </span>
              </div>

              {/* Price Display */}
              <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-[#1A1816]/12">
                <div className="flex items-baseline gap-2">
                  <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                    ₹{experience.price}
                  </span>
                  <span className="text-xs font-semibold text-[#5C564E]">per pass</span>
                </div>
                <span className="text-[11px] font-semibold text-[#5C564E]">
                  {experience.duration}
                </span>
              </div>

              {/* Single-Row Custom Session Dropdown */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564E]">
                  Choose Date &amp; Session
                </label>
                <CustomSelect
                  ariaLabel="Choose date and session"
                  icon={Calendar}
                  options={sessionOptions}
                  value={selectedSession?.id || ''}
                  onChange={(nextId) => {
                    const match = sessions.find((s) => s.id === nextId);
                    if (match) setSelectedSession(match);
                  }}
                  variant="white"
                  shape="field"
                  size="md"
                  triggerClassName="py-2.5 px-3.5 font-bold"
                  menuClassName="w-full"
                />
              </div>

              {/* Compact Animated Guest Count Stepper */}
              {selectedSession && !isSelectedSoldOut && (
                <div className="flex items-center justify-between pt-0.5">
                  <div>
                    <span className="text-xs font-bold text-[#1A1816] block">Guest Count</span>
                    <span className="text-[11px] text-[#5C564E] font-medium">
                      {selectedSession.availableSpots} of {selectedSession.totalCapacity} spots left
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 bg-white/80 rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                      disabled={guestCount <= 1}
                      aria-label="Decrease guest count"
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <div className="w-7 text-center overflow-hidden">
                      <AnimatePresence mode="popLayout">
                        <motion.span
                          key={guestCount}
                          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.82 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.82 }}
                          transition={{ duration: 0.14 }}
                          className="inline-block text-sm font-extrabold text-[#1A1816] tabular-nums"
                        >
                          {guestCount}
                        </motion.span>
                      </AnimatePresence>
                    </div>

                    <button
                      type="button"
                      onClick={() => setGuestCount((c) => Math.min(maxSpots, c + 1))}
                      disabled={guestCount >= maxSpots}
                      aria-label="Increase guest count"
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* PERFORATED TEAR-LINE DIVIDER WITH SYMMETRIC SEMICIRCULAR NOTCHES */}
            <div className="relative bg-[#F7E7C8] py-1">
              <span
                aria-hidden="true"
                className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
              />
              <div className="border-t-2 border-dashed border-[#1A1816]/15 mx-5" />
              <span
                aria-hidden="true"
                className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
              />
            </div>

            {/* TICKET BOTTOM STUB */}
            <div className="bg-[#F7E7C8] rounded-b-[28px] p-5 sm:p-6 pt-4 space-y-3.5">
              {/* Inset White Breakdown */}
              {selectedSession && !isSelectedSoldOut && (
                <div className="bg-white/80 rounded-2xl p-3 text-xs space-y-1.5 select-none">
                  <div className="flex justify-between text-[#5C564E]">
                    <span>
                      {guestCount}× Weekend Pass (₹{experience.price} ea)
                    </span>
                    <span className="font-mono text-[#1A1816] font-semibold">
                      ₹{passSubtotal}.00
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C564E]">
                    <span>Platform &amp; safety cover</span>
                    <span className="font-mono text-[#1A1816] font-semibold">
                      ₹{platformTotal}.00
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-[#EFECE6] flex justify-between items-baseline font-bold text-sm text-[#1A1816]">
                    <span>Total Due</span>
                    <span className="font-mono text-base font-extrabold text-[#1A1816]">
                      ₹{grandTotal}.00
                    </span>
                  </div>
                </div>
              )}

              {/* Dynamic Pass Serial Strip + Clean SVG Barcode */}
              <div className="flex items-center justify-between gap-3 px-1">
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#1A1816]/65 truncate">
                  {buildPassSerial(selectedSession?.date, guestCount)}
                </span>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 92 22"
                  className="w-20 h-4 shrink-0 opacity-25 text-[#1A1816]"
                  fill="currentColor"
                >
                  <rect x="0" y="2" width="2" height="18" />
                  <rect x="4" y="2" width="1" height="18" />
                  <rect x="7" y="2" width="3" height="18" />
                  <rect x="12" y="2" width="1.5" height="18" />
                  <rect x="16" y="2" width="2.5" height="18" />
                  <rect x="21" y="2" width="1" height="18" />
                  <rect x="24" y="2" width="3.5" height="18" />
                  <rect x="30" y="2" width="1" height="18" />
                  <rect x="33" y="2" width="2" height="18" />
                  <rect x="38" y="2" width="1.5" height="18" />
                  <rect x="42" y="2" width="3" height="18" />
                  <rect x="47" y="2" width="1" height="18" />
                  <rect x="51" y="2" width="2.5" height="18" />
                  <rect x="56" y="2" width="1.5" height="18" />
                  <rect x="60" y="2" width="3" height="18" />
                  <rect x="65" y="2" width="1" height="18" />
                  <rect x="69" y="2" width="2" height="18" />
                  <rect x="73" y="2" width="3.5" height="18" />
                  <rect x="79" y="2" width="1.5" height="18" />
                  <rect x="83" y="2" width="2" height="18" />
                  <rect x="88" y="2" width="3" height="18" />
                </svg>
              </div>

              {/* Primary CTA Pill Button */}
              <button
                type="button"
                onClick={handlePrimaryTicketAction}
                className="group w-full py-3.5 px-6 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <span>
                  {isSelectedSoldOut
                    ? 'Join Priority Waitlist'
                    : !currentUser
                      ? `Sign In to Claim Pass — ₹${grandTotal}`
                      : `Claim Your Pass — ₹${grandTotal}`}
                </span>
                <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
              </button>

              {/* Reassurance Micro-Copy */}
              <p className="text-center text-[11px] font-semibold text-[#5C564E] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                <span>
                  {!currentUser && !isSelectedSoldOut
                    ? 'Sign in required before checkout · Instant digital pass'
                    : 'Instant digital pass · Free cancellation up to 24h prior'}
                </span>
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* FULL-WIDTH 3-COLUMN BOTTOM BENTO ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 sm:p-7 rounded-[28px] bg-[#EFECE6] space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#00A8C6]" />
            What&apos;s included
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#5C564E]">
            {experience.location.amenities.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816] mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 sm:p-7 rounded-[28px] bg-white space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
            Good to know
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#5C564E]">
            {experience.requirements.map((req, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816] mt-1.5 shrink-0" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 sm:p-7 rounded-[28px] bg-white space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#00A8C6]" />
              Location &amp; Timing
            </h4>
            <p className="text-sm font-extrabold text-[#1A1816]">
              {experience.location.venueName}
            </p>
            <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
              {experience.location.address}, {experience.location.city}
            </p>
          </div>

          {selectedSession && (
            <div className="pt-3 border-t border-[#EFECE6] flex items-center gap-2 text-xs font-bold text-[#1A1816]">
              <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
              <span>
                {selectedSession.date} · {selectedSession.startTime} – {selectedSession.endTime}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExperienceDetailPage;
