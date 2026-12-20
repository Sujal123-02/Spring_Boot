import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin, Clock, ShieldCheck, CheckCircle2, Users,
  Image as ImageIcon, AlertCircle, ArrowRight, ArrowLeft, Plus, Link2, ChevronDown, ArrowUpRight, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/Button';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { MorphingButton } from '../components/watermelon/MorphingButton';
import { CATEGORIES } from '../data/mockData';
import { experienceApi } from '../server';
import {
  resolveBackendCategoryId,
  toBackendUuid,
  getDefaultVenueUuid,
  saveExperienceMeta,
  mapExperienceFromBackend,
  isNetworkOfflineError
} from '../lib/backendSync';

const PHOTO_PRESETS = [
  { id: 'outdoors', name: 'Bouldering & Treks', url: 'https://images.unsplash.com/photo-1658262433636-29f7e64ab144?auto=format&fit=crop&w=1200&q=80' },
  { id: 'coffee', name: 'Pour-Over Coffee Lab', url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80' },
  { id: 'crafts', name: 'Wheel Pottery Studio', url: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=1200&q=80' },
  { id: 'boardgames', name: 'Board Games & Social', url: 'https://images.unsplash.com/photo-1585038021831-8afd9f9ab27f?auto=format&fit=crop&w=1200&q=80' },
  { id: 'photography', name: 'Dawn Photowalk', url: 'https://images.unsplash.com/photo-1764820062431-4c9221ea8c4e?auto=format&fit=crop&w=1200&q=80' },
  { id: 'sports', name: 'Turf & Pickleball Social', url: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80' }
];

const DIFFICULTY_OPTIONS = ['Beginner Friendly', 'Moderate', 'All Levels', 'Challenging'];

const VIBE_TAG_PRESETS = [
  'Pull up solo',
  'Zero gatekeeping',
  'Golden hour',
  'Low-key & chill',
  'High-energy social',
  'Chai & yap',
  'Beginner safe',
  'Phone-down vibe'
];

const DEFAULT_PERKS = [
  'Drinking Water',
  'Gear Provided',
  'Free Parking',
  'Restrooms',
  'Beginner Friendly',
  'Refreshments Included',
  'Indoor / Shade'
];

const PRICE_PRESETS = ['499', '799', '999', '1299'];
const GROUP_CAP_OPTIONS = [6, 8, 10, 12, 14, 16, 18];
const DURATION_PRESETS = ['2 Hours', '3 Hours', '3.5 Hours', 'Half Day'];

const VISIBILITY_OPTIONS = [
  { id: 'PUBLIC', label: 'Public', desc: 'Listed on Discover for everyone' },
  { id: 'MEMBERS', label: 'Verified Members', desc: 'Only verified accounts can book' },
  { id: 'PRIVATE', label: 'Private Link', desc: 'Hidden from search, invite only' }
];

const GUIDE_STEPS = [
  { id: 1, num: '01', title: 'The Vibe' },
  { id: 2, num: '02', title: 'Venue & Perks' },
  { id: 3, num: '03', title: 'Pass & Publish' }
];

export const CreateExperiencePage = ({ onBack, onViewChange, onExperienceCreated, currentUser }) => {
  const [activeStep, setActiveStep] = useState(1);
  const hostDisplayName = currentUser?.name || 'You · Founding Host';

  // Step 1: The Vibe
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('outdoors');
  const [difficulty, setDifficulty] = useState('Moderate');
  const [vibeTags, setVibeTags] = useState(['Pull up solo', 'Zero gatekeeping']);
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('/media/exp-trek.jpg');
  const [showCustomUrl, setShowCustomUrl] = useState(false);

  // Step 2: Venue & Perks
  const [venueName, setVenueName] = useState('');
  const [city, setCity] = useState('Pune');
  const [address, setAddress] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);
  const [latitude, setLatitude] = useState('18.5284');
  const [longitude, setLongitude] = useState('73.8188');
  const [availablePerks, setAvailablePerks] = useState(DEFAULT_PERKS);
  const [selectedPerks, setSelectedPerks] = useState(['Drinking Water', 'Gear Provided', 'Free Parking', 'Restrooms']);
  const [customPerkInput, setCustomPerkInput] = useState('');

  // Step 3: Pass & Publish
  const [price, setPrice] = useState('799');
  const [groupSize, setGroupSize] = useState(12);
  const [customGroupInput, setCustomGroupInput] = useState('');
  const [duration, setDuration] = useState('3.5 Hours');
  const [customDurationInput, setCustomDurationInput] = useState('');
  const [visibility, setVisibility] = useState('PUBLIC');

  const [formError, setFormError] = useState('');
  const [showFullPreviewModal, setShowFullPreviewModal] = useState(false);
  const [isSyncReacting, setIsSyncReacting] = useState(false);
  const hasMountedRef = useRef(false);

  // Trigger a single natural eye blink + Live Sync dot flash on key live-preview edits
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    setIsSyncReacting(true);
    const timer = setTimeout(() => {
      setIsSyncReacting(false);
    }, 240);
    return () => clearTimeout(timer);
  }, [title, categoryId, coverImage, price, groupSize, duration]);

  // Allow Escape key to dismiss the Full Guest Preview modal
  useEffect(() => {
    if (!showFullPreviewModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowFullPreviewModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFullPreviewModal]);

  const hostNavTabs = [
    { id: 'dashboard', label: 'Command Center' },
    { id: 'create-experience', label: 'Create Experience' },
    { id: 'manage-sessions', label: 'Manage Sessions' }
  ];

  const currentCategory = CATEGORIES.find((c) => c.id === categoryId)?.name || 'Hiking & Treks';
  const priceNum = parseInt(price, 10) || 0;
  const cohortPayout = priceNum * groupSize;

  const handleCitySelect = (nextCity) => {
    setCity(nextCity);
    if (nextCity === 'Mumbai') {
      setLatitude('19.0596');
      setLongitude('72.8295');
    } else {
      setLatitude('18.5284');
      setLongitude('73.8188');
    }
  };

  const togglePerk = (perk) => {
    setSelectedPerks((prev) =>
      prev.includes(perk) ? prev.filter((item) => item !== perk) : [...prev, perk]
    );
  };

  const toggleVibeTag = (tag) => {
    setVibeTags((prev) => {
      if (prev.includes(tag)) return prev.filter((item) => item !== tag);
      if (prev.length >= 3) return prev;
      return [...prev, tag];
    });
  };

  const handleAddCustomPerk = () => {
    const clean = customPerkInput.trim();
    if (!clean) return;
    if (!availablePerks.includes(clean)) {
      setAvailablePerks((prev) => [...prev, clean]);
    }
    if (!selectedPerks.includes(clean)) {
      setSelectedPerks((prev) => [...prev, clean]);
    }
    setCustomPerkInput('');
  };

  const handleStepNext = () => {
    setFormError('');
    if (activeStep === 1) {
      if (!title.trim() || title.trim().length < 3) {
        setFormError('Add an experience title (at least 3 characters) to continue.');
        return;
      }
    }
    setActiveStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async (e, status = 'PUBLISHED') => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError('');

    if (!title.trim() || title.trim().length < 3) {
      setActiveStep(1);
      setFormError('Please enter an experience title (at least 3 characters).');
      if (status === 'PUBLISHED') throw new Error('Validation failed');
      return;
    }
    if (status === 'PUBLISHED') {
      if (!description.trim() || description.trim().length < 10) {
        setActiveStep(1);
        setFormError('Please add a short story/description (at least 10 characters) before publishing.');
        throw new Error('Validation failed');
      }
      if (!venueName.trim() || !city.trim() || !address.trim()) {
        setActiveStep(2);
        setFormError('Please fill in the venue name, city, and meeting point address.');
        throw new Error('Validation failed');
      }
      if (!price || parseInt(price, 10) <= 0) {
        setActiveStep(3);
        setFormError('Please enter a valid pass price greater than ₹0.');
        throw new Error('Validation failed');
      }
    }

    const richMeta = {
      tagline: title.trim(),
      category: categoryId,
      categoryLabel: currentCategory,
      price: priceNum || 799,
      duration,
      groupSize: `Max ${groupSize} people`,
      difficulty,
      visibility,
      status,
      approvalStatus: 'APPROVED',
      urgencyBadge: vibeTags[0] || 'Pull up solo',
      vibeTags: vibeTags.length > 0 ? vibeTags : ['Pull up solo', 'Zero gatekeeping'],
      location: {
        venueName: venueName.trim() || 'Trailhead Reserve',
        address: address.trim() || 'Off Main Road',
        city,
        mapsLink: mapsLink.trim() || undefined,
        coordinates: { lat: parseFloat(latitude) || 18.5284, lng: parseFloat(longitude) || 73.8188 },
        amenities: selectedPerks.length > 0 ? selectedPerks : ['Verified Venue']
      },
      host: {
        id: currentUser?.id || 'host-1',
        name: hostDisplayName,
        title: 'Founding Local Host',
        avatar: '/media/host-community.jpg',
        bio: 'Local weekend creator and community host.',
        isVerified: true,
        badge: 'Verified Host'
      },
      images: [coverImage],
      description: description.trim() || title.trim(),
      requirements: ['Comfortable clothing', 'Bring a water bottle'],
      reviews: []
    };

    try {
      const backendCategoryId = await resolveBackendCategoryId(categoryId, currentCategory);
      const backendResp = await experienceApi.create({
        organizerId: toBackendUuid(currentUser?.id, 'HOST'),
        categoryId: backendCategoryId,
        venueId: getDefaultVenueUuid(),
        title: title.trim(),
        description: description.trim() || title.trim(),
        coverImage
      });

      const createdId = backendResp.experienceId || backendResp.id;
      saveExperienceMeta(createdId, richMeta);
      const newExp = mapExperienceFromBackend(backendResp, [], richMeta);
      onExperienceCreated(newExp);
      return;
    } catch (err) {
      if (!isNetworkOfflineError(err)) {
        setFormError(err.message || 'Could not save experience to backend.');
        throw err;
      }
    }

    const fallbackExp = {
      id: `exp-${Date.now()}`,
      title: title.trim(),
      sessions: [],
      ...richMeta
    };
    onExperienceCreated(fallbackExp);
  };

  const inputClass =
    'w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-sm text-[#1A1816] font-medium transition-all duration-150';
  const labelClass = 'block text-xs font-bold uppercase tracking-wider text-[#5C564E] mb-2';

  const readinessFields = [title, description, venueName, price, duration];
  const readinessPercent = Math.round((readinessFields.filter(Boolean).length / 5) * 100);

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-4 pb-4 space-y-4">
      {/* Host Sub-Navigation Pill */}
      {onViewChange && (
        <div className="flex justify-start">
          <ContinuousTabs
            tabs={hostNavTabs}
            activeId="create-experience"
            onChange={(id) => onViewChange(id)}
            layoutId="host-workspace-tabs"
          />
        </div>
      )}

      {/* Sleek Single-Row Warm Sand Studio Header */}
      <div className="bg-[#F7E7C8] rounded-[24px] px-7 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
            <span>Host Studio</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1A1816]">Draft Auto-saved</span>
          </div>
          <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Create a New Weekend Experience<span className="text-[#00A8C6]">.</span>
          </h1>
        </div>

        <div className="w-full md:w-56 shrink-0 bg-white/75 rounded-2xl px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#5C564E]">Setup Readiness:</span>
            <span className="text-[#1A1816]">{readinessPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#1A1816]/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#00A8C6] transition-all duration-300"
              style={{ width: `${readinessPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* SPLIT WORKSPACE: STICKY LEFT PREVIEW / RIGHT 3-STEP GUIDED STUDIO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================== */}
        {/* LEFT COLUMN (lg:col-span-5): LIVE CARD PREVIEW & ECONOMICS      */}
        {/* ============================================================== */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24 self-start">
          <div className="flex items-center justify-between px-1 gap-2">
            <button
              type="button"
              onClick={() => setShowFullPreviewModal(true)}
              className="flex items-center gap-2 cursor-pointer group text-left rounded-full py-1 pr-2 transition-colors"
              title="Open full guest view preview"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 transition-transform duration-200 ease-out group-hover:scale-110 group-hover:scale-x-[1.14]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="w-4 h-4 overflow-visible"
                  aria-hidden="true"
                >
                  <g
                    className={isSyncReacting ? 'weekend-eye-react' : 'weekend-eye-idle'}
                    style={{ transformOrigin: '12px 12px' }}
                  >
                    <path
                      d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5-9.5-6.5-9.5-6.5Z"
                      stroke="#00A8C6"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="2.75"
                      stroke="#00A8C6"
                      strokeWidth="2"
                      style={{
                        transformOrigin: '12px 12px',
                        transform: isSyncReacting ? 'scale(1.08)' : 'scale(1)',
                        transition: 'transform 180ms cubic-bezier(0.4, 0, 0.2, 1)'
                      }}
                    />
                  </g>
                </svg>
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#1A1816] group-hover:text-[#00A8C6] transition-colors">
                Live Guest Card Preview
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowFullPreviewModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#F7E7C8] text-[10px] font-bold text-[#1A1816] transition-colors cursor-pointer"
              >
                <span>Full Preview</span>
                <ArrowUpRight className="w-3 h-3 text-[#00A8C6]" />
              </button>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-bold text-[#1A1816]">
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-[#00A8C6] transition-opacity duration-200 ${
                    isSyncReacting ? 'opacity-25' : 'opacity-100'
                  }`}
                />
                Live Sync
              </span>
            </div>
          </div>

          {/* LIVE BORDERLESS CARD PREVIEW */}
          <div className="bg-white rounded-[28px] overflow-hidden p-3 pb-0">
            <div className="relative aspect-[16/10] rounded-[22px] overflow-hidden bg-[#EFECE6]">
              <img
                src={coverImage || '/media/exp-trek.jpg'}
                alt={title || 'Weekend Experience'}
                className="w-full h-full object-cover transition-all duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

              <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-[#00A8C6] uppercase tracking-wider">
                  {currentCategory}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816]/75 text-[10px] font-medium text-white">
                  {difficulty}
                </span>
              </div>

              <div className="absolute bottom-3 right-3 z-10 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-[#1A1816]">
                Max {groupSize} Guests
              </div>
            </div>

            <div className="px-2.5 py-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 text-[11px] text-[#5C564E] font-medium truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#5C564E] shrink-0" />
                  {venueName ? `${venueName}, ${city}` : `${city}, Maharashtra`}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A8C6] shrink-0">
                  <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>{groupSize} Max</span>
                </span>
              </div>

              <h3 className="font-display font-bold text-base text-[#1A1816] leading-snug line-clamp-2 min-h-[2.5rem]">
                {title || 'Untitled Weekend Experience (Start typing in Step 1)'}
              </h3>

              <div className="flex items-center gap-3 text-xs text-[#5C564E]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
                  {duration}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                  Solo-Friendly Cohort
                </span>
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src="/media/host-community.jpg"
                    alt="Host"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <div>
                    <span className="text-xs text-[#1A1816] font-semibold block leading-tight">
                      {hostDisplayName}
                    </span>
                    <span className="text-[10px] text-[#00A8C6] font-medium">Verified Host</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-[#5C564E] uppercase tracking-wider block leading-none">
                    Pass
                  </span>
                  <span className="font-display text-base font-extrabold text-[#1A1816]">
                    ₹{price || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* PROJECTED COHORT ECONOMICS CARD */}
          <div className="bg-[#F7E7C8] p-5 rounded-[24px] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1A1816]">
              <span>Projected Cohort Payout</span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] font-bold">
                Founding Host
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#5C564E]">
                <span>Pass Price × {groupSize} Guests:</span>
                <span className="font-semibold text-[#1A1816]">
                  ₹{priceNum} × {groupSize} = ₹{cohortPayout.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="pt-2 border-t border-[#1A1816]/10 flex justify-between items-baseline text-sm font-extrabold text-[#1A1816]">
                <span>Estimated Take-Home / Cohort:</span>
                <span className="font-hero-display text-xl text-[#00A8C6]">
                  ₹{cohortPayout.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT COLUMN (lg:col-span-7): 3-STEP GUIDED STUDIO             */}
        {/* ============================================================== */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-[32px] p-6 sm:p-7 space-y-5">
            {/* Calm Top Step Bar */}
            <div className="bg-[#EFECE6] rounded-[22px] p-1.5 grid grid-cols-3 gap-1.5">
              {GUIDE_STEPS.map((st) => {
                const isCurrent = activeStep === st.id;
                const isCompleted = activeStep > st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setActiveStep(st.id);
                    }}
                    className={`py-2.5 px-3 rounded-[18px] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                      isCurrent
                        ? 'bg-[#1A1816] text-white'
                        : isCompleted
                          ? 'bg-white text-[#1A1816]'
                          : 'text-[#5C564E] hover:text-[#1A1816]'
                    }`}
                  >
                    <span className={isCurrent ? 'text-[#F7E7C8]' : 'text-[#00A8C6]'}>{st.num}.</span>
                    <span className="truncate">{st.title}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={(e) => handleSubmit(e, 'PUBLISHED')} className="space-y-5">
              <AnimatePresence mode="wait">
                {/* ---------------------------------------------------------- */}
                {/* STEP 1: THE VIBE (CONCEPT, STORY & COVER PHOTO)            */}
                {/* ---------------------------------------------------------- */}
                {activeStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div>
                      <label className={labelClass}>Experience Title *</label>
                      <input
                        type="text"
                        placeholder="e.g. Sunrise Bouldering & Pour-Over Coffee Lab"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className={`${inputClass} text-base font-bold py-3`}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Choose a Category *</label>
                      <div className="flex flex-wrap gap-2">
                        {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
                          const isSelected = categoryId === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setCategoryId(cat.id)}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-[#1A1816] text-white'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Difficulty / Pace</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {DIFFICULTY_OPTIONS.map((opt) => {
                          const isSelected = difficulty === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDifficulty(opt)}
                              className={`px-3 py-2 rounded-full text-xs font-semibold transition-colors text-center ${
                                isSelected
                                  ? 'bg-[#00A8C6] text-white'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Vibe Tags (Pick up to 3)</label>
                      <div className="flex flex-wrap gap-2">
                        {VIBE_TAG_PRESETS.map((tag) => {
                          const isSelected = vibeTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleVibeTag(tag)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-[#F7E7C8] text-[#1A1816] ring-1 ring-[#1A1816]/25'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816]'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Story &amp; What Guests Will Do *</label>
                      <textarea
                        rows={3}
                        placeholder="What happens in the first 10 minutes? What makes your session special?"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className={`${inputClass} resize-none leading-relaxed py-3`}
                      />
                    </div>

                    {/* Cover Photo Picker (Compact Horizontal 6-Thumbnail Strip) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className={`${labelClass} mb-0 flex items-center gap-1.5`}>
                          <ImageIcon className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Cover Photography
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowCustomUrl((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A8C6] hover:underline"
                        >
                          <Link2 className="w-3 h-3" />
                          <span>{showCustomUrl ? 'Hide custom URL' : 'Or paste custom image URL'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                        {PHOTO_PRESETS.map((preset) => {
                          const isSelected = coverImage === preset.url;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setCoverImage(preset.url);
                                setCategoryId(preset.id);
                              }}
                              title={preset.name}
                              className={`group relative rounded-xl overflow-hidden aspect-[4/3] text-left transition-all ${
                                isSelected ? 'ring-2 ring-[#00A8C6] ring-offset-2' : 'opacity-90 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex items-end p-1.5">
                                <span className="text-[10px] font-bold text-white leading-tight line-clamp-1">
                                  {preset.name}
                                </span>
                              </div>
                              {isSelected && (
                                <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#00A8C6] text-white flex items-center justify-center">
                                  <CheckCircle2 className="w-3 h-3" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {showCustomUrl && (
                        <input
                          type="url"
                          placeholder="Paste image URL (https://...)"
                          value={coverImage}
                          onChange={(e) => setCoverImage(e.target.value)}
                          className={`${inputClass} font-mono text-xs py-3`}
                        />
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------- */}
                {/* STEP 2: VENUE & PERKS (ZERO RAW DEVELOPER COORDINATES)     */}
                {/* ---------------------------------------------------------- */}
                {activeStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                      <div className="sm:col-span-7">
                        <label className={labelClass}>Venue Name *</label>
                        <input
                          type="text"
                          placeholder="e.g. ARAI Hills Nature Reserve Trailhead"
                          value={venueName}
                          onChange={(e) => setVenueName(e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div className="sm:col-span-5">
                        <label className={labelClass}>City *</label>
                        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#EFECE6]/80">
                          {['Pune', 'Mumbai'].map((c) => {
                            const isSelected = city === c;
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => handleCitySelect(c)}
                                className={`py-2.5 rounded-xl text-xs font-bold transition-colors ${
                                  isSelected
                                    ? 'bg-[#1A1816] text-white'
                                    : 'text-[#5C564E] hover:text-[#1A1816]'
                                }`}
                              >
                                {c}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Meeting Point Address *</label>
                      <input
                        type="text"
                        placeholder="e.g. Main Trailhead Gate, Off Senapati Bapat Road"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className={labelClass}>Google Maps Link (optional)</label>
                      <input
                        type="url"
                        placeholder="https://maps.google.com/..."
                        value={mapsLink}
                        onChange={(e) => setMapsLink(e.target.value)}
                        className={inputClass}
                      />

                      <button
                        type="button"
                        onClick={() => setShowAdvancedCoords((v) => !v)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C564E] hover:text-[#1A1816] pt-1"
                      >
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvancedCoords ? 'rotate-180' : ''}`} />
                        <span>Advanced coordinates (optional)</span>
                      </button>

                      {showAdvancedCoords && (
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className={labelClass}>Latitude</label>
                            <input
                              type="text"
                              value={latitude}
                              onChange={(e) => setLatitude(e.target.value)}
                              className={`${inputClass} font-mono text-xs`}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Longitude</label>
                            <input
                              type="text"
                              value={longitude}
                              onChange={(e) => setLongitude(e.target.value)}
                              className={`${inputClass} font-mono text-xs`}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* One-Tap Toggleable Perk Chips */}
                    <div className="space-y-3">
                      <label className={labelClass}>What&apos;s Included / Perks</label>
                      <div className="flex flex-wrap gap-2">
                        {availablePerks.map((perk) => {
                          const isSelected = selectedPerks.includes(perk);
                          return (
                            <button
                              key={perk}
                              type="button"
                              onClick={() => togglePerk(perk)}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-[#1A1816] text-white'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />}
                              <span>{perk}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 max-w-sm pt-1">
                        <input
                          type="text"
                          placeholder="+ Add custom perk (e.g. Polaroid photo)"
                          value={customPerkInput}
                          onChange={(e) => setCustomPerkInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomPerk();
                            }
                          }}
                          className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-transparent focus:border-[#1A1816]/30 focus:outline-none text-xs text-[#1A1816] font-medium"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomPerk}
                          className="px-4 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] inline-flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------- */}
                {/* STEP 3: PASS PRICE, GROUP SIZE & PUBLISH                   */}
                {/* ---------------------------------------------------------- */}
                {activeStep === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    {/* Pass Price + Quick Presets */}
                    <div className="space-y-3">
                      <label className={labelClass}>Pass Price (₹) *</label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {PRICE_PRESETS.map((presetPrice) => {
                          const isSelected = price === presetPrice;
                          return (
                            <button
                              key={presetPrice}
                              type="button"
                              onClick={() => setPrice(presetPrice)}
                              className={`px-4 py-2.5 rounded-full text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'bg-[#1A1816] text-white'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              ₹{Number(presetPrice).toLocaleString('en-IN')}
                            </button>
                          );
                        })}

                        <div className="relative w-32">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#5C564E]">₹</span>
                          <input
                            type="number"
                            min="0"
                            placeholder="Custom"
                            value={PRICE_PRESETS.includes(String(price)) ? '' : price}
                            onChange={(e) => setPrice(e.target.value || '799')}
                            className={`w-full pl-7 pr-4 py-2 rounded-full bg-white border ${
                              !PRICE_PRESETS.includes(String(price))
                                ? 'border-[#1A1816]'
                                : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                            } focus:outline-none text-sm font-bold text-[#1A1816] placeholder:font-semibold placeholder:text-[#5C564E]/70 transition-colors`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group Size Cap One-Tap Pills + Inline Custom Input */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className={`${labelClass} mb-0`}>Group Size Cap</label>
                        <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-xs font-extrabold text-[#1A1816]">
                          Max {groupSize} guests
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {GROUP_CAP_OPTIONS.map((cap) => {
                          const isSelected = customGroupInput === '' && groupSize === cap;
                          const isSweetSpot = cap === 12;
                          return (
                            <button
                              key={cap}
                              type="button"
                              onClick={() => {
                                setGroupSize(cap);
                                setCustomGroupInput('');
                              }}
                              className={`px-4 py-2.5 rounded-full text-xs font-bold transition-colors ${
                                isSelected
                                  ? isSweetSpot
                                    ? 'bg-[#00A8C6] text-white'
                                    : 'bg-[#1A1816] text-white'
                                  : 'bg-[#EFECE6] text-[#1A1816] hover:bg-[#E5DDD0]'
                              }`}
                            >
                              {isSweetSpot ? '12 (Sweet spot)' : cap}
                            </button>
                          );
                        })}

                        <div className="relative w-32">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#5C564E]">
                            Max
                          </span>
                          <input
                            type="number"
                            min={2}
                            max={100}
                            placeholder="Custom"
                            value={customGroupInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setCustomGroupInput(raw);
                              if (raw === '') {
                                setGroupSize(12);
                                return;
                              }
                              const parsed = parseInt(raw, 10);
                              if (!Number.isNaN(parsed)) {
                                setGroupSize(Math.min(100, Math.max(2, parsed)));
                              }
                            }}
                            onBlur={() => {
                              if (customGroupInput === '') return;
                              const parsed = parseInt(customGroupInput, 10);
                              const clamped = Number.isNaN(parsed)
                                ? 12
                                : Math.min(100, Math.max(2, parsed));
                              setGroupSize(clamped);
                              setCustomGroupInput(String(clamped));
                            }}
                            className={`w-full pl-11 pr-3 py-2 rounded-full bg-white border ${
                              customGroupInput !== ''
                                ? 'border-[#1A1816]'
                                : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                            } focus:outline-none text-sm font-bold text-[#1A1816] placeholder:font-semibold placeholder:text-[#5C564E]/70 transition-colors`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Session Duration Pills + Inline Custom Input */}
                    <div className="space-y-2.5">
                      <label className={labelClass}>Session Duration</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {DURATION_PRESETS.map((dur) => {
                          const isSelected = customDurationInput === '' && duration === dur;
                          return (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => {
                                setDuration(dur);
                                setCustomDurationInput('');
                              }}
                              className={`px-4 py-2.5 rounded-full text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'bg-[#00A8C6] text-white'
                                  : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              {dur}
                            </button>
                          );
                        })}

                        <input
                          type="text"
                          placeholder="e.g. 90 mins"
                          value={customDurationInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCustomDurationInput(raw);
                            setDuration(raw.trim() ? raw.trim() : '3.5 Hours');
                          }}
                          className={`w-36 px-4 py-2 rounded-full bg-white border ${
                            customDurationInput !== ''
                              ? 'border-[#00A8C6]'
                              : 'border-[#1A1816]/15 focus:border-[#00A8C6]'
                          } focus:outline-none text-sm font-bold text-[#1A1816] placeholder:font-semibold placeholder:text-[#5C564E]/70 transition-colors`}
                        />
                      </div>
                    </div>

                    {/* Visibility 3-Card Radio Selector */}
                    <div className="space-y-2.5">
                      <label className={labelClass}>Visibility</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {VISIBILITY_OPTIONS.map((opt) => {
                          const isSelected = visibility === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setVisibility(opt.id)}
                              className={`p-4 rounded-[22px] text-left transition-colors flex flex-col justify-between gap-1.5 ${
                                isSelected
                                  ? 'bg-[#1A1816] text-white'
                                  : 'bg-[#EFECE6]/70 hover:bg-[#EFECE6] text-[#1A1816]'
                              }`}
                            >
                              <span className="text-xs font-extrabold block">{opt.label}</span>
                              <span className={`text-[11px] leading-snug ${isSelected ? 'text-white/80' : 'text-[#5C564E]'}`}>
                                {opt.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {formError && (
                <div className="p-3.5 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Bottom Step Controls */}
              <div className="pt-4 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {activeStep > 1 && (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={ArrowLeft}
                      onClick={() => {
                        setFormError('');
                        setActiveStep((prev) => Math.max(1, prev - 1));
                      }}
                    >
                      Back
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={(e) => handleSubmit(e, 'DRAFT')}
                  >
                    Save as Draft
                  </Button>
                </div>

                {activeStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleStepNext}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors group"
                  >
                    <span>
                      {activeStep === 1 ? 'Next: Venue & Perks' : 'Next: Pass & Publish'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ) : (
                  <MorphingButton
                    onClick={(e) => handleSubmit(e, 'PUBLISHED')}
                    variant="primary"
                    successText="Published! Opening Sessions..."
                  >
                    Publish &amp; Add Sessions →
                  </MorphingButton>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* FULL GUEST VIEW PREVIEW MODAL */}
      <AnimatePresence>
        {showFullPreviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={() => setShowFullPreviewModal(false)}
            className="fixed inset-0 z-50 bg-[#1A1816]/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Full Guest Experience Preview"
              className="bg-[#FAF9F6] rounded-[32px] w-full max-w-4xl max-h-[88vh] overflow-y-auto p-5 sm:p-7 space-y-6"
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  <span className="w-2 h-2 rounded-full bg-[#00A8C6]" />
                  <span>Full Guest View Preview</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#1A1816]">Live Draft</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowFullPreviewModal(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Close Preview</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Cover Hero Image */}
              <div className="relative h-56 sm:h-72 rounded-[24px] overflow-hidden bg-[#EFECE6]">
                <img
                  src={coverImage || '/media/exp-trek.jpg'}
                  alt={title || 'Weekend Experience'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/65 via-transparent to-transparent" />
                <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-white text-[11px] font-bold text-[#00A8C6] uppercase tracking-wider">
                    {currentCategory}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#1A1816]/80 text-[11px] font-semibold text-white">
                    {difficulty}
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <div className="flex items-center gap-1.5 text-xs text-white/90 font-medium mb-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F7E7C8]" />
                    <span>
                      {venueName ? `${venueName}, ${city}` : `${city}, Maharashtra`}
                      {address ? ` · ${address}` : ''}
                    </span>
                  </div>
                  <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                    {title || 'Untitled Weekend Experience'}
                  </h2>
                </div>
              </div>

              {/* Experience Detail Split Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Story + Perks + Host */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="bg-white rounded-[24px] p-5 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                      What You&apos;ll Do
                    </span>
                    <p className="text-sm text-[#1A1816] leading-relaxed">
                      {description.trim() ||
                        'Add your story in Step 1 so guests know what happens in the first 10 minutes and what makes this session special.'}
                    </p>
                  </div>

                  <div className="bg-white rounded-[24px] p-5 space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] block">
                      What&apos;s Included &amp; Perks
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(selectedPerks.length > 0 ? selectedPerks : ['Verified Venue']).map((perk) => (
                        <span
                          key={perk}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFECE6] text-xs font-semibold text-[#1A1816]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />
                          <span>{perk}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#EFECE6]/75 rounded-[24px] p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src="/media/host-community.jpg"
                        alt={hostDisplayName}
                        className="w-11 h-11 rounded-full object-cover shrink-0"
                      />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                          Hosted By
                        </span>
                        <span className="text-sm font-extrabold text-[#1A1816] block">
                          {hostDisplayName}
                        </span>
                        <span className="text-xs text-[#00A8C6] font-semibold">
                          Verified Founding Host
                        </span>
                      </div>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[11px] font-bold text-[#1A1816]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                      Solo-Friendly
                    </span>
                  </div>
                </div>

                {/* Right Warm Sand Booking Summary Card */}
                <div className="lg:col-span-5 bg-[#F7E7C8] rounded-[28px] p-6 space-y-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-hero-display text-3xl font-extrabold text-[#1A1816]">
                        ₹{priceNum.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-[#5C564E] ml-1.5">/ pass</span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white text-[11px] font-extrabold text-[#1A1816]">
                      Max {groupSize} guests
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs border-t border-[#1A1816]/10 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C564E]">Summary</span>
                      <span className="font-bold text-[#1A1816]">
                        ₹{priceNum.toLocaleString('en-IN')} · Max {groupSize} guests
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C564E]">Duration</span>
                      <span className="font-bold text-[#1A1816]">{duration}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C564E]">Meeting Point</span>
                      <span className="font-bold text-[#1A1816] truncate max-w-[180px]">
                        {venueName ? `${venueName}, ${city}` : city}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C564E]">Visibility</span>
                      <span className="font-bold text-[#1A1816]">
                        {VISIBILITY_OPTIONS.find((v) => v.id === visibility)?.label || 'Public'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      disabled
                      className="w-full py-3.5 px-6 rounded-full bg-[#1A1816] text-white text-sm font-bold opacity-90 cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <span>Book Your Spot</span>
                      <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
                    </button>
                    <p className="text-[11px] text-center text-[#5C564E]">
                      Preview mode — live sessions open here after you publish.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
