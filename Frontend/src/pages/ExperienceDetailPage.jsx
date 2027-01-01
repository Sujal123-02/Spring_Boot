import React, { useState, useEffect, useRef } from 'react';
import {
  Clock, Users, MapPin, ShieldCheck, ArrowLeft,
  CheckCircle2, PackageCheck, Sparkles, Check, ArrowRight,
  Minus, Plus, Calendar
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { CarouselSlider } from '../components/watermelon/CarouselSlider';
import { SaveButton } from '../components/watermelon/SaveButton';
import { CustomSelect } from '../components/CustomSelect';
import { TiltCard3D } from '../components/TiltCard3D';
import { useWishlist } from '../context/WishlistContext';
import { bookingApi, sessionApi, waitlistApi } from '../server';
import {
  isUuid,
  mapSessionFromBackend,
  toBackendUuid,
  isNetworkOfflineError
} from '../lib/backendSync';

// True alpha-transparent 3D miniature objects (zero white background boxes!)
const CATEGORY_3D_ICONS = {
  boardgames: '/media/icons/3d-boardgames.png',
  sports: '/media/icons/3d-pickleball.png',
  coffee: '/media/icons/3d-coffee.png',
  crafts: '/media/icons/3d-pottery.png',
  outdoors: '/media/icons/3d-trek.png',
};

const resolve3dIcon = (exp) => {
  if (!exp) return '/media/icons/3d-globe.png';
  const text = `${exp.title || ''} ${exp.categoryLabel || ''}`.toLowerCase();
  if (text.includes('kayak') || text.includes('watersport') || text.includes('paddle')) {
    return '/media/icons/3d-kayak.png';
  }
  if (text.includes('boulder') || text.includes('trek') || text.includes('hik') || text.includes('trail')) {
    return '/media/icons/3d-trek.png';
  }
  if (text.includes('pickleball') || text.includes('sport') || text.includes('tennis')) {
    return '/media/icons/3d-pickleball.png';
  }
  if (text.includes('pottery') || text.includes('clay') || text.includes('terracotta')) {
    return '/media/icons/3d-pottery.png';
  }
  if (text.includes('board game') || text.includes('tabletop')) {
    return '/media/icons/3d-boardgames.png';
  }
  if (text.includes('coffee') || text.includes('pour-over') || text.includes('cupping')) {
    return '/media/icons/3d-coffee.png';
  }
  return CATEGORY_3D_ICONS[exp.category] || '/media/icons/3d-globe.png';
};

const CATEGORY_ACCENT = {
  crafts: { storyBg: 'bg-[#F3DFD2]', storyAccent: 'text-[#9A4223]', pillBg: 'bg-[#B85C38]/15 text-[#7C3319]' },
  boardgames: { storyBg: 'bg-[#E3EEF2]', storyAccent: 'text-[#0A5E6E]', pillBg: 'bg-[#0891B2]/15 text-[#066378]' },
  outdoors: { storyBg: 'bg-[#DFEFE9]', storyAccent: 'text-[#0F5E4A]', pillBg: 'bg-[#0D9488]/15 text-[#0F5E4A]' },
  sports: { storyBg: 'bg-[#E3F0F4]', storyAccent: 'text-[#086475]', pillBg: 'bg-[#0891B2]/15 text-[#086475]' },
  fitness: { storyBg: 'bg-[#E3F0F4]', storyAccent: 'text-[#086475]', pillBg: 'bg-[#0891B2]/15 text-[#086475]' },
  wellness: { storyBg: 'bg-[#E5EFE8]', storyAccent: 'text-[#1F5E43]', pillBg: 'bg-[#10B981]/15 text-[#1F5E43]' },
  coffee: { storyBg: 'bg-[#ECE0D1]', storyAccent: 'text-[#6B4226]', pillBg: 'bg-[#8B5A2B]/15 text-[#5C3A21]' },
  food: { storyBg: 'bg-[#F4E4CE]', storyAccent: 'text-[#8C4A1C]', pillBg: 'bg-[#C26A28]/15 text-[#7A3E14]' },
  music: { storyBg: 'bg-[#EFE2EA]', storyAccent: 'text-[#7C2D50]', pillBg: 'bg-[#BE185D]/15 text-[#7C2D50]' },
  books: { storyBg: 'bg-[#EDE7DF]', storyAccent: 'text-[#5C4B3B]', pillBg: 'bg-[#78716C]/15 text-[#44403C]' },
  photography: { storyBg: 'bg-[#E6ECF2]', storyAccent: 'text-[#1E4B70]', pillBg: 'bg-[#0284C7]/15 text-[#1E4B70]' },
  nature: { storyBg: 'bg-[#DFEFE9]', storyAccent: 'text-[#0F5E4A]', pillBg: 'bg-[#0D9488]/15 text-[#0F5E4A]' },
  tech: { storyBg: 'bg-[#E3EEF2]', storyAccent: 'text-[#0A5E6E]', pillBg: 'bg-[#0891B2]/15 text-[#066378]' },
  community: { storyBg: 'bg-[#F4E4CE]', storyAccent: 'text-[#8C4A1C]', pillBg: 'bg-[#C26A28]/15 text-[#7A3E14]' },
};

const resolveItinerary = (exp) => {
  if (Array.isArray(exp?.itinerary) && exp.itinerary.length > 0) {
    return exp.itinerary;
  }
  const text = `${exp?.title || ''} ${exp?.categoryLabel || ''}`.toLowerCase();
  const venue = exp?.location?.venueName || 'the meeting point';
  const host = exp?.host?.name || 'Your host';

  if (text.includes('kayak') || text.includes('water') || text.includes('paddle')) {
    return [
      { time: 'First 20 mins', title: 'Arrive, gear up & quick icebreaker', desc: `Meet ${host} at ${venue}, fit certified lifejackets, and practice easy paddle strokes on shore.` },
      { time: 'Next 90 mins', title: 'Golden-hour backwater glide', desc: 'Paddle out across calm waters together with a safety escort boat and scenic photo pauses.' },
      { time: 'Next 45 mins', title: 'Shoreline reset & snacks', desc: 'Pull kayaks ashore for warm chai, roasted corn, and relaxed group conversation at dusk.' },
      { time: 'Final 30 mins', title: 'Campfire acoustic jam & wrap-up', desc: 'Unwind by the campfire with acoustic tunes, swap contacts with your crew, and head home glowing.' },
    ];
  }
  if (text.includes('pottery') || text.includes('clay') || text.includes('terracotta')) {
    return [
      { time: 'First 20 mins', title: 'Welcome chai & clay prep', desc: `Settle in at ${venue}, tie on your apron, meet the circle, and wedge your raw terracotta clay.` },
      { time: 'Next 60 mins', title: 'Centering & wheel throwing', desc: `${host} guides you step-by-step through centering, opening, and pulling up your first cup or planter.` },
      { time: 'Next 45 mins', title: 'Shaping, trimming & finishing touches', desc: 'Refine rims, add personal textures or carving marks, and tag your piece for kiln firing.' },
      { time: 'Final 30 mins', title: 'Courtyard chai & slow social', desc: 'Wash up and linger over spiced wood-fired chai while admiring everyone’s creations.' },
    ];
  }
  if (text.includes('pickleball') || text.includes('sport') || text.includes('tennis')) {
    return [
      { time: 'First 15 mins', title: 'Warm-up & paddle pairings', desc: `Meet ${host} at ${venue} for a quick stretch, rules refresher, and friendly mixed pairings.` },
      { time: 'Next 60 mins', title: 'Rotating doubles rallies', desc: 'Short, lively games rotating partners every round so everyone meets and plays across skill levels.' },
      { time: 'Next 25 mins', title: 'Mini fun bracket', desc: 'Lighthearted tie-breakers with cheering from courtside — zero ego, maximum energy.' },
      { time: 'Final 20 mins', title: 'Cool-down & craft tonics', desc: 'Catch your breath with chilled refreshments and chat with your new court crew.' },
    ];
  }
  return [
    { time: 'First 15 mins', title: 'Check-in & easy icebreaker', desc: `Meet ${host} at ${venue} — quick introductions designed so solo arrivals feel at home fast.` },
    { time: 'Main Session', title: 'Guided small-circle experience', desc: 'Hands-on, beginner-friendly session with all essentials provided and personal host guidance.' },
    { time: 'Midway Break', title: 'Refreshments & relaxed chat', desc: 'Slow down, grab a drink or snack, and swap stories with your circle.' },
    { time: 'Final 20 mins', title: 'Wrap-up & photos', desc: 'Share highlights, snap a group keepsake, and keep in touch on the Weekend Community hub.' },
  ];
};

const getGuestMood = (count) => {
  if (count <= 1) return { label: 'Flying solo — we’ll introduce you!', dot: '#0891B2' };
  if (count === 2) return { label: 'Dynamic duo unlocked', dot: '#E07A5F' };
  if (count <= 4) return { label: 'Mini crew locked in', dot: '#34D399' };
  return { label: 'Group celebration energy', dot: '#EAB308' };
};

const formatPillDate = (sess) => {
  if (!sess) return '';
  const match = String(sess.date || '').match(/^([A-Za-z]{3})[a-z]*,\s*(\d{1,2})\s+([A-Za-z]{3})/);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : sess.date;
};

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
  example = false,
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
  const rawSessions = experience.sessions || [];
  const nowMs = Date.now();
  const parseSessMs = (s) => {
    const dt = s?.startDateTime ? Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(s.startDateTime) ? s.startDateTime : s.startDateTime + '+05:30') : NaN;
    return Number.isNaN(dt) ? 0 : dt;
  };
  const sessions = [...rawSessions].sort((a, b) => {
    const aMs = parseSessMs(a);
    const bMs = parseSessMs(b);
    const aFuture = aMs >= nowMs;
    const bFuture = bMs >= nowMs;
    if (aFuture !== bFuture) return aFuture ? -1 : 1;
    return aMs - bMs;
  });
  const defaultSession = sessions.find((s) => s.status === 'OPEN' && s.availableSpots > 0) || sessions[0] || null;
  const isSaved = isWishlisted(experience.id);

  const [selectedSession, setSelectedSession] = useState(defaultSession);
  const [guestCount, setGuestCount] = useState(1);
  const [sessionInsights, setSessionInsights] = useState(null);
  const [myWaitlist, setMyWaitlist] = useState(null);
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [isSelectOpen, setIsSelectOpen] = useState(false);
  const [infoTab, setInfoTab] = useState('highlights');

  const itineraryRef = useRef(null);
  const { scrollYProgress: itineraryProgress } = useScroll({
    target: itineraryRef,
    offset: ['start 75%', 'end 65%']
  });
  const itineraryScaleY = useTransform(itineraryProgress, [0, 1], [0, 1]);

  const icon3d = resolve3dIcon(experience);
  const accent = CATEGORY_ACCENT[experience.category] || CATEGORY_ACCENT.crafts;
  const itineraryItems = resolveItinerary(experience);
  const includedItems =
    Array.isArray(experience.included) && experience.included.length > 0
      ? experience.included
      : experience.location?.amenities || [];
  const venueFacilities = Array.isArray(experience.location?.amenities)
    ? experience.location.amenities.filter((a) => !includedItems.includes(a))
    : [];
  const guestMood = getGuestMood(guestCount);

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
    setSelectedSession((prev) => {
      if (prev?.id && sessions.some((s) => s.id === prev.id)) {
        return sessions.find((s) => s.id === prev.id);
      }
      return sessions.find((s) => s.status === 'OPEN' && s.availableSpots > 0) || sessions[0] || null;
    });
  }, [experience.id, experience.sessions]);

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

  // Fetch live session insights & user's latest waitlist status from BookingService
  useEffect(() => {
    if (!selectedSession?.id || !isUuid(selectedSession.id)) {
      setSessionInsights(null);
      setMyWaitlist(null);
      return undefined;
    }
    let active = true;
    bookingApi
      .getSessionInsights(selectedSession.id)
      .then((data) => {
        if (active && data) setSessionInsights(data);
      })
      .catch(() => {
        if (active) setSessionInsights(null);
      });

    if (currentUser?.id && isUuid(currentUser.id)) {
      waitlistApi
        .getMyWaitlist(selectedSession.id, currentUser.id)
        .then((entry) => {
          if (active) setMyWaitlist(entry || null);
        })
        .catch(() => {
          if (active) setMyWaitlist(null);
        });
    } else {
      setMyWaitlist(null);
    }

    return () => {
      active = false;
    };
  }, [selectedSession?.id, currentUser?.id]);

  const isSelectedSoldOut =
    !selectedSession ||
    selectedSession.status === 'FULL' ||
    selectedSession.status === 'SOLD_OUT' ||
    selectedSession.status === 'CLOSED' ||
    (typeof selectedSession.availableSpots === 'number' && selectedSession.availableSpots <= 0);

  const hasActiveWaitlistOffer =
    myWaitlist?.status === 'OFFERED' &&
    (!myWaitlist.offerExpiresAt || new Date(myWaitlist.offerExpiresAt) > new Date());
  const isAlreadyWaiting = myWaitlist?.status === 'WAITING' || hasActiveWaitlistOffer;

  const maxSpots = isSelectedSoldOut ? 1 : Math.min(selectedSession?.availableSpots || 6, 6);

  useEffect(() => {
    if (guestCount > maxSpots) {
      setGuestCount(Math.max(1, maxSpots));
    }
  }, [maxSpots, guestCount]);

  const unitPrice = Number(selectedSession?.price ?? experience.price ?? 0);
  const platformFee = 49;
  const passSubtotal = unitPrice * guestCount;
  const gstAmount = Math.round(passSubtotal * 0.18);
  const grandTotal = passSubtotal + platformFee + gstAmount;

  const handleLeaveWaitlist = async () => {
    if (!myWaitlist?.waitlistId) return;
    setWaitlistBusy(true);
    try {
      await waitlistApi.remove(myWaitlist.waitlistId);
      setMyWaitlist((prev) => (prev ? { ...prev, status: 'DECLINED' } : null));
      showToast?.('Removed from waitlist. Your spot has been passed along.');
    } catch (err) {
      showToast?.(err.message || 'Could not leave waitlist right now.');
    } finally {
      setWaitlistBusy(false);
    }
  };

  const handlePrimaryTicketAction = async () => {
    if (hasActiveWaitlistOffer && !isSelectedSoldOut) {
      onBookSession?.(experience, selectedSession, guestCount);
      return;
    }

    if (isSelectedSoldOut) {
      if (isAlreadyWaiting) {
        await handleLeaveWaitlist();
        return;
      }
      if (selectedSession?.id && isUuid(selectedSession.id)) {
        setWaitlistBusy(true);
        try {
          const resp = await waitlistApi.join({
            sessionId: selectedSession.id,
            userId: currentUser?.id?.trim()
          });
          setMyWaitlist(resp);
          showToast?.(
            `You're on the priority waitlist for ${selectedSession?.date || experience.title}. We'll email you the moment a spot opens.`
          );
          return;
        } catch (err) {
          showToast?.(err.message || 'Could not join the waitlist right now. Please try again.', 'error');
          return;
        } finally {
          setWaitlistBusy(false);
        }
      }
      showToast?.('Could not join the waitlist right now. Please refresh and try again.', 'error');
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
    <div className="w-full bg-[#F4EFE6] min-h-screen pb-14">
      <section className="wc-detail-head pt-5 sm:pt-7">
        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 space-y-5">
          {/* Top Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 hover:bg-[#1A1816] text-xs font-bold text-[#1A1816] hover:text-white transition-colors duration-150 cursor-pointer"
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

          {/* Header & Title Section with Tactile 3D Category Emblem */}
          <motion.div {...revealMotion(0)} className="flex flex-row items-center justify-between gap-6">
            <div className="space-y-3 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C564E]">
                {example && <span className="font-bold text-[#006778]">Example experience</span>}
                <span className="px-3 py-1 rounded-full bg-[#1A1816] text-[#F7E7C8] font-bold uppercase tracking-wider text-[10px]">
                  {experience.categoryLabel}
                </span>
                <span className="font-semibold text-[#1A1816]">
                  {experience.difficulty}
                </span>
                <span>•</span>
                <span className="font-bold text-[#1A1816]">
                  {experience.groupSize}
                </span>
                <span>•</span>
                <span className="font-semibold text-[#5C564E]">
                  {experience.duration}
                </span>
              </div>

              <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816] leading-[1.03]">
                {experience.title}
              </h1>

              <div className="flex flex-col sm:flex-row sm:items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#5C564E]">
                <p className="flex items-center gap-1.5 font-bold text-[#1A1816] shrink-0">
                  <MapPin className="w-4 h-4 text-[#0891B2] shrink-0" />
                  {experience.location.venueName}, {experience.location.city}
                </p>
                <span className="text-xs sm:text-sm text-[#1A1816]/75 font-medium">
                  {experience.tagline}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {Array.isArray(experience.vibeTags) && experience.vibeTags.filter(tag => !example || !String(tag).includes("%")).slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${accent.pillBg}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10, rotate: -6 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.45 }}
              className="hidden md:flex shrink-0 mr-3"
            >
              <TiltCard3D maxTilt={16} sheen={false}>
                <img
                  src={icon3d}
                  alt={experience.categoryLabel}
                  className="w-24 h-24 lg:w-32 lg:h-32 object-contain select-none drop-shadow-[0_18px_22px_rgba(26,24,22,0.22)]"
                  draggable={false}
                />
              </TiltCard3D>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 space-y-8">
        {/* Immersive Gallery + Lightbox Viewer */}
        <motion.div {...revealMotion(0.05)}>
          <CarouselSlider images={experience.images} title={experience.title} />
        </motion.div>

        {/* TWO-COLUMN EDITORIAL LAYOUT (Sticky Weekend Pass beside Color-Blocked Left Story) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN (lg:col-span-7): RICH COLOR-BLOCKED STORY */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Meet Your Host — Warm Sunlit Sand Card */}
            <motion.div {...revealMotion(0.1)} className="p-6 sm:p-7 rounded-[28px] bg-[#F7E7C8] space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <img
                    src={experience.host.avatar}
                    alt={experience.host.name}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover ring-3 ring-white"
                  />
                  <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#0891B2] text-white flex items-center justify-center ring-2 ring-[#F7E7C8]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                    Meet Your Host
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1A1816]">
                      Hosted by {experience.host.name}
                    </h3>
                    {experience.host.isVerified && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816] text-[#F7E7C8] text-[10px] font-bold">
                        Vetted Host
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5C564E] font-medium">
                    {experience.host.title} • {experience.location.city} host community
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#1A1816]/85 leading-relaxed italic rounded-2xl bg-white/75 p-4">
                &ldquo;{experience.host.bio}&rdquo;
              </p>
            </motion.div>

            {/* 2. Solo-Friendly Guarantee — Bold Deep Coastal Teal Feature Block */}
            <motion.div {...revealMotion(0.14)} className="p-6 sm:p-7 rounded-[28px] bg-[#0A5E6E] text-white flex items-start gap-4 relative overflow-hidden">
              <div className="w-11 h-11 rounded-2xl bg-white/15 text-[#F7E7C8] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F7E7C8] block">
                  Solo-Friendly Guarantee
                </span>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
                  Coming alone? You’ll feel right at home in the first 5 minutes.
                </h3>
                <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                  Most attendees arrive solo. Your host greets everyone personally and leads an easy, zero-awkwardness icebreaker before things kick off.
                </p>
              </div>
            </motion.div>

            {/* 3. Smooth Spring-Animated Editorial Tabs (Landing-Page quality, zero flat white-in-beige boxes!) */}
            <motion.div {...revealMotion(0.18)} className="space-y-4">
              {/* Sleek Pill Tab Bar matching the Navbar & Landing Page */}
              <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#1A1816]/8">
                {[
                  { id: 'highlights', label: 'Session Highlights' },
                  { id: 'story', label: 'What to Expect' },
                  { id: 'know', label: 'Good to Know' },
                ].map((tab) => {
                  const active = infoTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInfoTab(tab.id)}
                      className={`relative px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer ${active ? 'text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
                        }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="exp-detail-info-tab-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-[#1A1816]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                {infoTab === 'highlights' && (
                  <motion.div
                    key="tab-highlights"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div className="rounded-[26px] bg-[#F7E7C8] p-6 space-y-2 hover:-translate-y-1 transition-transform duration-200">
                      <div className="flex items-center justify-between">
                        <span className="font-hero-display text-3xl text-[#1A1816] leading-none">
                          {String(experience.duration || '3 hrs').split(' ')[0]}
                        </span>
                        <span className="w-9 h-9 rounded-full bg-white flex items-center justify-center">
                          <Clock className="w-4 h-4 text-[#0891B2]" />
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-[#1A1816]">
                        {experience.duration} total duration
                      </h4>
                      <p className="text-xs sm:text-[13px] text-[#5C564E] leading-relaxed">
                        Unhurried pacing with welcome chai, guided time, and social breaks.
                      </p>
                    </div>

                    <div className="rounded-[26px] bg-[#1A1816] text-white p-6 space-y-2 hover:-translate-y-1 transition-transform duration-200">
                      <div className="flex items-center justify-between">
                        <span className="font-hero-display text-3xl text-[#F7E7C8] leading-none">
                          {experience.groupSize}
                        </span>
                        <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                          <Users className="w-4 h-4 text-[#F7E7C8]" />
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-white">
                        Small, warm circle
                      </h4>
                      <p className="text-xs sm:text-[13px] text-[#CFC8BE] leading-relaxed">
                        Capped for real conversation and hands-on guidance from hosts.
                      </p>
                    </div>

                    <div className="rounded-[26px] bg-[#0A5E6E] text-white p-6 space-y-2 hover:-translate-y-1 transition-transform duration-200">
                      <div className="flex items-center justify-between">
                        <span className="font-hero-display text-3xl text-[#F7E7C8] leading-none">
                          100%
                        </span>
                        <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                          <PackageCheck className="w-4 h-4 text-[#F7E7C8]" />
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-white">
                        Everything provided
                      </h4>
                      <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                        Gear, materials, tastings, and supplies are covered in your pass.
                      </p>
                    </div>

                    <div className={`rounded-[26px] ${accent.storyBg} p-6 space-y-2 hover:-translate-y-1 transition-transform duration-200`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-extrabold uppercase tracking-[0.14em] ${accent.storyAccent}`}>
                          Open to all
                        </span>
                        <span className="w-9 h-9 rounded-full bg-white flex items-center justify-center">
                          <Sparkles className="w-4 h-4 text-[#0891B2]" />
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-[#1A1816]">
                        {experience.difficulty}
                      </h4>
                      <p className="text-xs sm:text-[13px] text-[#1A1816]/75 leading-relaxed">
                        Zero prior background needed—perfect for first-timers &amp; families.
                      </p>
                    </div>
                  </motion.div>
                )}

                {infoTab === 'story' && (
                  <motion.div
                    key="tab-story"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className={`p-7 sm:p-8 rounded-[28px] ${accent.storyBg} space-y-3`}
                  >
                    <span className={`text-[10px] font-extrabold uppercase tracking-[0.14em] block ${accent.storyAccent}`}>
                      The Story
                    </span>
                    <h3 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] tracking-tight">
                      What to expect
                    </h3>
                    <div className="text-sm sm:text-[15px] text-[#1A1816]/85 leading-relaxed space-y-3 whitespace-pre-line font-medium">
                      {experience.description}
                    </div>
                  </motion.div>
                )}

                {infoTab === 'know' && (
                  <motion.div
                    key="tab-know"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div className="rounded-[26px] bg-[#0A5E6E] text-white p-6 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#F7E7C8] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        What&apos;s Included
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-white/90 font-medium">
                        {includedItems.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#F7E7C8] mt-1.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-[26px] bg-[#F7E7C8] p-6 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#1A1816] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#0891B2]" />
                        Before You Arrive
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-[#1A1816]/85 font-medium">
                        {experience.requirements.map((req, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816] mt-1.5 shrink-0" />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* 5. Visual Activity Itinerary — Dramatic Espresso Charcoal Dark Card (Always Shown) */}
            {itineraryItems.length > 0 && (
              <div ref={itineraryRef} className="bg-[#1A1816] text-[#FAF9F6] p-6 sm:p-7 rounded-[28px] space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                      Step by step
                    </span>
                    <h3 className="font-display text-xl font-extrabold text-white tracking-tight">
                      How your {experience.duration.toLowerCase()} flows
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[11px] font-bold text-[#1A1816] shrink-0">
                    Unhurried pace
                  </span>
                </div>

                <div className="relative pl-9 ml-2 space-y-4">
                  {/* Base track */}
                  <div className="absolute left-[11px] top-3 bottom-3 w-[2.5px] rounded-full bg-white/15" aria-hidden="true" />
                  {/* Scroll-linked filling aqua line */}
                  {!prefersReducedMotion && (
                    <motion.div
                      aria-hidden="true"
                      style={{ scaleY: itineraryScaleY, transformOrigin: 'top' }}
                      className="absolute left-[11px] top-3 bottom-3 w-[2.5px] rounded-full bg-[#00A8C6]"
                    />
                  )}

                  {itineraryItems.map((step, idx) => (
                    <motion.div
                      key={idx}
                      initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.35, delay: idx * 0.05 }}
                      className="relative"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[37px] top-1.5 w-6 h-6 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-extrabold flex items-center justify-center ring-4 ring-[#1A1816]"
                      >
                        {idx + 1}
                      </span>
                      <div className="rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] transition-colors p-4 space-y-1.5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#00A8C6]/20 text-[#7CE4F5] font-mono text-[11px] font-bold">
                          {step.time}
                        </span>
                        <h4 className="text-sm sm:text-base font-extrabold text-white">
                          {step.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#CFC8BE] leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

        {/* RIGHT COLUMN (lg:col-span-5): TACTILE 3D-TILT "WEEKEND PASS" TICKET */}
        <motion.div
          {...revealMotion(0.12)}
          className="lg:col-span-5 lg:sticky lg:top-20 self-start px-2 -mx-2 py-1 -my-1"
        >
          <TiltCard3D maxTilt={4.5} sheen={true} disabled={isSelectOpen}>
            <div className="overflow-visible rounded-[28px] shadow-[0_24px_48px_-20px_rgba(26,24,22,0.22)]">
              {/* TICKET TOP HALF (Compact so CTA always sits above the fold) */}
              <div className="bg-[#F7E7C8] rounded-t-[26px] p-4 sm:p-5 space-y-3">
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
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#1A1816]/12">
                  <div className="flex items-baseline gap-2">
                    <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                      ₹{unitPrice}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                      Zero-scalp pricing
                    </span>
                  </div>

                  {/* Price Display */}
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#1A1816]/12">
                    <div className="flex items-baseline gap-2">
                      <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                        ₹{unitPrice}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                        Zero-scalp pricing
                      </span>
                    </div>

                    {/* Price Display */}
                    <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#1A1816]/12">
                      <div className="flex items-baseline gap-2">
                        <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                          ₹{unitPrice}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                          Zero-scalp pricing
                        </span>
                      </div>

                      {/* Price Display */}
                      <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#1A1816]/12">
                        <div className="flex items-baseline gap-2">
                          <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                            ₹{unitPrice}
                          </span>
                        </div>

                        {/* Quick 1-Tap Date Chips (easy for all ages) + Full Dropdown fallback */}
                        <div className="space-y-2">
                          <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564E]">
                            Choose Date &amp; Session
                          </label>

                          {sessions.length > 0 && sessions.length <= 4 ? (
                            <div className="grid grid-cols-1 gap-1.5">
                              {sessions.map((sess) => {
                                const isPicked = selectedSession?.id === sess.id;
                                const soldOut =
                                  sess.status === 'FULL' ||
                                  sess.status === 'SOLD_OUT' ||
                                  sess.status === 'CLOSED' ||
                                  (typeof sess.availableSpots === 'number' && sess.availableSpots <= 0);
                                return (
                                  <button
                                    key={sess.id}
                                    type="button"
                                    onClick={() => setSelectedSession(sess)}
                                    className={`w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${isPicked
                                      ? 'bg-[#1A1816] text-white'
                                      : 'bg-white/85 hover:bg-white text-[#1A1816]'
                                      }`}
                                  >
                                    <div className="min-w-0">
                                      <span className="text-xs font-extrabold block truncate">
                                        {formatPillDate(sess)} · {sess.startTime}
                                      </span>
                                    </div>
                                    <span
                                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${soldOut
                                        ? 'bg-[#EFECE6] text-[#5C564E]'
                                        : isPicked
                                          ? 'bg-[#F7E7C8] text-[#1A1816]'
                                          : sess.availableSpots <= 3
                                            ? 'bg-[#FFFBEB] text-[#B45309]'
                                            : 'bg-[#0891B2]/12 text-[#0891B2]'
                                        }`}
                                    >
                                      {soldOut ? 'Waitlist' : `${sess.availableSpots} left`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div onClick={() => setIsSelectOpen(true)} onBlur={() => setTimeout(() => setIsSelectOpen(false), 180)}>
                              <CustomSelect
                                ariaLabel="Choose date and session"
                                icon={Calendar}
                                options={sessionOptions}
                                value={selectedSession?.id || ''}
                                onChange={(nextId) => {
                                  const match = sessions.find((s) => s.id === nextId);
                                  if (match) setSelectedSession(match);
                                  setIsSelectOpen(false);
                                }}
                                variant="white"
                                shape="field"
                                size="md"
                                triggerClassName="py-2.5 px-3.5 font-bold"
                                menuClassName="w-full"
                              />
                            </div>
                          )}
                        </div>

                        {/* Live Session Insights & Waitlist Priority Status */}
                        {(sessionInsights?.totalParticipants > 0 || isAlreadyWaiting) && (
                          <div className="space-y-2 pt-1">
                            {sessionInsights?.totalParticipants > 0 && (
                              <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/80 px-3.5 py-2 text-[11px] font-bold text-[#1A1816]">
                                <span>{sessionInsights.totalParticipants} joining</span>
                                <span className="text-[#0891B2]">
                                  {sessionInsights.soloParticipants || 0} coming solo
                                </span>
                              </div>
                            )}
                            {hasActiveWaitlistOffer && (
                              <div className="rounded-2xl bg-[#0891B2]/12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-[#0891B2]">
                                  Priority offer active
                                  {myWaitlist?.offerExpiresAt
                                    ? ` until ${new Date(myWaitlist.offerExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                    : ''}
                                </span>
                                <button
                                  type="button"
                                  disabled={waitlistBusy}
                                  onClick={handleLeaveWaitlist}
                                  className="font-bold text-[#5C564E] hover:text-[#1A1816] underline cursor-pointer shrink-0"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                            {myWaitlist?.status === 'WAITING' && !hasActiveWaitlistOffer && (
                              <div className="rounded-2xl bg-white/80 px-3.5 py-2 flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-[#1A1816]">
                                  You&apos;re on the waitlist
                                </span>
                                <button
                                  type="button"
                                  disabled={waitlistBusy}
                                  onClick={handleLeaveWaitlist}
                                  className="font-bold text-[#5C564E] hover:text-[#1A1816] underline cursor-pointer shrink-0"
                                >
                                  Leave
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Live Seat Fill Meter + Friendly Animated Guest Stepper */}
                        {selectedSession && !isSelectedSoldOut && (
                          <div className="space-y-3 pt-0.5">
                            {/* Visual seat bar (scannable for every age group) */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-semibold">
                                <span className="text-[#1A1816]">
                                  {selectedSession.availableSpots <= 3
                                    ? `Almost full — only ${selectedSession.availableSpots} left`
                                    : `${selectedSession.availableSpots} of ${selectedSession.totalCapacity} spots open`}
                                </span>
                                <span className="text-[#5C564E]">
                                  {Math.max(0, (selectedSession.totalCapacity || 12) - selectedSession.availableSpots)} going
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
                                <motion.div
                                  initial={false}
                                  animate={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(
                                        10,
                                        (((selectedSession.totalCapacity || 12) - selectedSession.availableSpots) /
                                          (selectedSession.totalCapacity || 12)) *
                                        100
                                      )
                                    )}%`
                                  }}
                                  transition={{ duration: 0.45, ease: 'easeOut' }}
                                  className={`h-full rounded-full ${selectedSession.availableSpots <= 3 ? 'bg-[#D97706]' : 'bg-[#0891B2]'
                                    }`}
                                />
                              </div>
                            </div>

              {/* TICKET BOTTOM STUB */}
              <div className="bg-[#F7E7C8] rounded-b-[26px] p-4 sm:p-5 pt-3 space-y-2.5">
                {/* Inset White Breakdown */}
                {selectedSession && !isSelectedSoldOut && (
                  <div className="bg-white/85 rounded-2xl p-2.5 text-xs space-y-1 select-none">
                    <div className="flex justify-between text-[#5C564E]">
                      <span>
                        {guestCount}× Weekend Pass (₹{unitPrice} ea)
                      </span>
                      <span className="font-mono text-[#1A1816] font-semibold">
                        ₹{passSubtotal}.00
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5C564E]">
                      <span>Platform &amp; safety cover</span>
                      <span className="font-mono text-[#1A1816] font-semibold">
                        ₹{platformFee}.00
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5C564E]">
                      <span>GST (18%)</span>
                      <span className="font-mono text-[#1A1816] font-semibold">
                        ₹{gstAmount}.00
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

                              {/* TICKET BOTTOM STUB */}
                              <div className="bg-[#F7E7C8] rounded-b-[26px] p-4 sm:p-5 pt-3 space-y-2.5">
                                {/* Inset White Breakdown */}
                                {selectedSession && !isSelectedSoldOut && (
                                  <div className="bg-white/85 rounded-2xl p-2.5 text-xs space-y-1 select-none">
                                    <div className="flex justify-between text-[#5C564E]">
                                      <span>
                                        {guestCount}× Weekend Pass (₹{unitPrice} ea)
                                      </span>
                                      <span className="font-mono text-[#1A1816] font-semibold">
                                        ₹{passSubtotal}.00
                                      </span>
                                    </div>

                                    {/* PERFORATED TEAR-LINE DIVIDER WITH SYMMETRIC SEMICIRCULAR NOTCHES */}
                                    <div className="relative bg-[#F7E7C8] py-1">
                                      <span
                                        aria-hidden="true"
                                        className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#F4EFE6]"
                                      />
                                      <div className="border-t-2 border-dashed border-[#1A1816]/15 mx-5" />
                                      <span
                                        aria-hidden="true"
                                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#F4EFE6]"
                                      />
                                    </div>

                                    {/* TICKET BOTTOM STUB */}
                                    <div className="bg-[#F7E7C8] rounded-b-[26px] p-4 sm:p-5 pt-3 space-y-2.5">
                                      {/* Inset White Breakdown */}
                                      {selectedSession && !isSelectedSoldOut && (
                                        <div className="bg-white/85 rounded-2xl p-2.5 text-xs space-y-1 select-none">
                                          <div className="flex justify-between text-[#5C564E]">
                                            <span>
                                              {guestCount}× Weekend Pass (₹{unitPrice} ea)
                                            </span>
                                            <span className="font-mono text-[#1A1816] font-semibold">
                                              ₹{passSubtotal}.00
                                            </span>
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
                                            disabled={waitlistBusy}
                                            onClick={handlePrimaryTicketAction}
                                            className={`group w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] ${waitlistBusy
                                              ? 'bg-[#1A1816]/75 text-white cursor-wait'
                                              : isSelectedSoldOut && isAlreadyWaiting
                                                ? 'bg-[#0C5A68] hover:bg-[#0A4A56] text-white cursor-pointer'
                                                : 'bg-[#1A1816] hover:bg-[#2C2825] text-white cursor-pointer'
                                              }`}
                                          >
                                            <span>
                                              {waitlistBusy
                                                ? isAlreadyWaiting
                                                  ? 'Leaving Waitlist...'
                                                  : 'Joining Waitlist...'
                                                : isSelectedSoldOut
                                                  ? isAlreadyWaiting
                                                    ? 'On Priority Waitlist · Leave'
                                                    : 'Join Priority Waitlist'
                                                  : hasActiveWaitlistOffer
                                                    ? `Claim Waitlist Spot — ₹${grandTotal}`
                                                    : !currentUser
                                                      ? `Sign In to Claim Pass — ₹${grandTotal}`
                                                      : `Claim Your Pass — ₹${grandTotal}`}
                                            </span>
                                            {!waitlistBusy && (
                                              <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
                                            )}
                                          </button>

                                          {/* Reassurance Micro-Copy */}
                                          <p className="text-center text-[11px] font-semibold text-[#5C564E] flex items-center justify-center gap-1.5">
                                            <ShieldCheck className="w-3.5 h-3.5 text-[#0891B2] shrink-0" />
                                            <span>
                                              {!currentUser && !isSelectedSoldOut
                                                ? 'Sign in required before checkout · Instant QR pass'
                                                : 'Free cancellation up to 24h before'}
                                            </span>
                                          </p>
                                        </div>
              </div>
                                  </TiltCard3D>
                </motion.div>
                            </div>

                            {/* FULL-WIDTH 3-COLUMN COLOR-BLOCKED BOTTOM BENTO ROW */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="p-6 sm:p-7 rounded-[28px] bg-[#0A5E6E] text-white space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#F7E7C8] flex items-center gap-1.5">
                                  <CheckCircle2 className="w-4 h-4 text-[#F7E7C8]" />
                                  What&apos;s included
                                </h4>
                                <ul className="space-y-2.5 text-xs sm:text-sm text-white/90 font-medium">
                                  {includedItems.map((item, i) => (
                                    <li key={i} className="flex items-start gap-2.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#F7E7C8] mt-1.5 shrink-0" />
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              {/* TICKET BOTTOM STUB */}
                              <div className="bg-[#F7E7C8] rounded-b-[26px] p-4 sm:p-5 pt-3 space-y-2.5">
                                {/* Inset White Breakdown */}
                                {selectedSession && !isSelectedSoldOut && (
                                  <div className="bg-white/85 rounded-2xl p-2.5 text-xs space-y-1 select-none">
                                    <div className="flex justify-between text-[#5C564E]">
                                      <span>
                                        {guestCount}× Weekend Pass (₹{unitPrice} ea)
                                      </span>
                                      <span className="font-mono text-[#1A1816] font-semibold">
                                        ₹{passSubtotal}.00
                                      </span>
                                    </div>
                  )}
                                  </div>

                {selectedSession && (
                                  <div className="pt-3 border-t border-white/15 flex items-center gap-2 text-xs font-bold text-[#F7E7C8]">
                                    <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                                    <span>
                                      {selectedSession.date} · {selectedSession.startTime} – {selectedSession.endTime}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
        </div>
                      );
};

                      export default ExperienceDetailPage;
