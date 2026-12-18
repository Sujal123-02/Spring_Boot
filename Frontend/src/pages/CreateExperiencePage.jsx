import React, { useState } from 'react';
import {
  MapPin, Clock, ShieldCheck, CheckCircle2, Eye, Users,
  Image as ImageIcon, AlertCircle, ArrowRight, ArrowLeft, Plus, Link2, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/Button';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { LabeledProgressIndicator } from '../components/watermelon/LabeledProgressIndicator';
import { MorphingButton } from '../components/watermelon/MorphingButton';
import { CATEGORIES } from '../data/mockData';

const PHOTO_PRESETS = [
  { id: 'outdoors', name: 'Bouldering & Treks', url: '/media/exp-trek.jpg' },
  { id: 'coffee', name: 'Pour-Over Coffee Lab', url: '/media/exp-coffee-walk.jpg' },
  { id: 'crafts', name: 'Wheel Pottery Studio', url: '/media/exp-pottery.jpg' },
  { id: 'boardgames', name: 'Board Games & Social', url: '/media/exp-boardgames.jpg' },
  { id: 'photography', name: 'Dawn Photowalk', url: '/media/exp-photowalk.jpg' },
  { id: 'sports', name: 'Turf & Pickleball Social', url: '/media/exp-turf-sports.jpg' }
];

const DIFFICULTY_OPTIONS = ['Beginner Friendly', 'Moderate', 'All Levels', 'Challenging'];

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

export const CreateExperiencePage = ({ onBack, onViewChange, onExperienceCreated }) => {
  const [activeStep, setActiveStep] = useState(1);

  // Step 1: The Vibe
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('outdoors');
  const [difficulty, setDifficulty] = useState('Moderate');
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
  const [duration, setDuration] = useState('3.5 Hours');
  const [visibility, setVisibility] = useState('PUBLIC');

  const [formError, setFormError] = useState('');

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

  const handleSubmit = (e, status = 'PUBLISHED') => {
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

    const newExp = {
      id: `exp-${Date.now()}`,
      title,
      tagline: title,
      category: categoryId,
      categoryLabel: currentCategory,
      price: priceNum || 799,
      duration,
      groupSize: `Max ${groupSize} people`,
      difficulty,
      visibility,
      status,
      approvalStatus: 'APPROVED',
      location: {
        venueName: venueName || 'Trailhead Reserve',
        address: address || 'Off Main Road',
        city,
        mapsLink: mapsLink.trim() || undefined,
        coordinates: { lat: parseFloat(latitude) || 18.5284, lng: parseFloat(longitude) || 73.8188 },
        amenities: selectedPerks.length > 0 ? selectedPerks : ['Verified Venue']
      },
      host: {
        id: 'host-1',
        name: 'Anand Kulkarni',
        title: 'Founding Local Host',
        avatar: '/media/host-community.jpg',
        bio: 'Local outdoor educator and community host.',
        isVerified: true,
        badge: 'Verified Host'
      },
      images: [coverImage],
      sessions: [],
      description,
      requirements: ['Comfortable clothing', 'Bring a water bottle'],
      reviews: []
    };

    onExperienceCreated(newExp);
  };

  const inputClass =
    'w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-sm text-[#1A1816] font-medium transition-all duration-150';
  const labelClass = 'block text-xs font-bold uppercase tracking-wider text-[#5C564E] mb-2';

  const readinessFields = [title, description, venueName, price, duration];
  const readinessPercent = Math.round((readinessFields.filter(Boolean).length / 5) * 100);

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-5 space-y-5">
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

      {/* Compact Warm Sand + Host Photo Hero Banner */}
      <div className="rounded-[32px] bg-[#F7E7C8] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:px-8 sm:py-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Host Studio
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#1A1816]">
                  Draft Auto-saved
                </span>
              </div>
              <h1 className="font-hero-display text-2xl sm:text-4xl text-[#1A1816]">
                Create a New Weekend Experience<span className="text-[#00A8C6]">.</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#5C564E] max-w-xl">
                Three calm steps from concept to booking. Watch your live guest card update on the left.
              </p>
            </div>

            <div className="w-full sm:w-56 shrink-0">
              <LabeledProgressIndicator
                percent={readinessPercent}
                label="Setup Readiness"
                valueLabel={`${readinessPercent}%`}
                color="#00A8C6"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 relative min-h-[140px] sm:min-h-[168px] overflow-hidden bg-[#1A1816]">
          <img
            src="/media/host-community.jpg"
            alt="Local weekend host welcoming guests"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/75 via-[#1A1816]/15 to-transparent"
          />
          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-bold uppercase tracking-wider mb-1">
              Local Host Spotlight
            </span>
            <p className="text-xs font-semibold leading-snug text-white">
              Intimate cohorts of 8–14 guests fill fastest and feel warmest.
            </p>
          </div>
        </div>
      </div>

      {/* SPLIT WORKSPACE: STICKY LEFT PREVIEW / RIGHT 3-STEP GUIDED STUDIO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ============================================================== */}
        {/* LEFT COLUMN (lg:col-span-5): LIVE CARD PREVIEW & ECONOMICS      */}
        {/* ============================================================== */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#00A8C6]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#1A1816]">
                Live Guest Card Preview
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-bold text-[#1A1816]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
              Live Sync
            </span>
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
                      Anand Kulkarni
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
          <div className="bg-[#F7E7C8] p-6 rounded-[28px] space-y-3">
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
          <div className="bg-white rounded-[32px] p-6 sm:p-8 space-y-7">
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

            <form onSubmit={(e) => handleSubmit(e, 'PUBLISHED')} className="space-y-6">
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
                    className="space-y-6"
                  >
                    <div>
                      <label className={labelClass}>Experience Title *</label>
                      <input
                        type="text"
                        placeholder="e.g. Sunrise Bouldering & Pour-Over Coffee Lab"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className={`${inputClass} text-base font-bold py-4`}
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
                              className={`px-3 py-2.5 rounded-full text-xs font-semibold transition-colors text-center ${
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
                      <label className={labelClass}>Story &amp; What Guests Will Do *</label>
                      <textarea
                        rows={4}
                        placeholder="What happens in the first 10 minutes? What makes your session special?"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className={`${inputClass} resize-none leading-relaxed`}
                      />
                    </div>

                    {/* Cover Photo Picker (3x2 Grid + Collapsible URL Toggle) */}
                    <div className="space-y-3">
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

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                              className={`group relative rounded-2xl overflow-hidden aspect-[4/3] text-left transition-all ${
                                isSelected ? 'ring-2 ring-[#00A8C6] ring-offset-2' : 'opacity-90 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex items-end p-2.5">
                                <span className="text-[11px] font-bold text-white leading-tight line-clamp-1">
                                  {preset.name}
                                </span>
                              </div>
                              {isSelected && (
                                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#00A8C6] text-white flex items-center justify-center">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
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
                          className={`${inputClass} font-mono text-xs`}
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
                    className="space-y-6"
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
                    className="space-y-6"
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
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="w-full pl-7 pr-3 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-transparent focus:border-[#1A1816]/30 focus:outline-none text-xs font-extrabold text-[#1A1816]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group Size Cap Interactive Slider */}
                    <div className="bg-[#EFECE6]/60 rounded-[24px] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className={`${labelClass} mb-0`}>Group Size Cap</label>
                        <span className="px-3 py-1 rounded-full bg-white text-xs font-extrabold text-[#1A1816]">
                          Max {groupSize} guests
                        </span>
                      </div>
                      <input
                        type="range"
                        min="6"
                        max="16"
                        value={groupSize}
                        onChange={(e) => setGroupSize(parseInt(e.target.value, 10))}
                        className="w-full accent-[#00A8C6] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] font-medium text-[#5C564E]">
                        <span>6 (Ultra intimate)</span>
                        <span>12 (Sweet spot)</span>
                        <span>16 max</span>
                      </div>
                    </div>

                    {/* Session Duration Pills */}
                    <div className="space-y-2.5">
                      <label className={labelClass}>Session Duration</label>
                      <div className="flex flex-wrap gap-2">
                        {DURATION_PRESETS.map((dur) => {
                          const isSelected = duration === dur;
                          return (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => setDuration(dur)}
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
    </div>
  );
};
