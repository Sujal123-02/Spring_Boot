import React, { useState, useEffect } from 'react';
import { Map, Search, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '../components/SearchBar';
import { CategoryBar } from '../components/CategoryBar';
import { ExperienceCard } from '../components/ExperienceCard';
import { FilterDisclosure } from '../components/watermelon/FilterDisclosure';
import { ViewOnMap } from '../components/watermelon/ViewOnMap';
import { EXPERIENCES } from '../data/mockData';
import { staggerContainer, staggerItem } from '../lib/motion';

const VIBE_FILTERS = [
  { id: 'all', label: 'All Vibes' },
  { id: 'solo', label: 'Pull Up Solo' },
  { id: 'golden', label: 'Golden Hour' },
  { id: 'beginner', label: 'Zero Experience Needed' },
  { id: 'chill', label: 'Low-Key & Chill' },
  { id: 'social', label: 'High-Energy Social' }
];

const PUNE_BG_IMAGES = [
  '/media/exp-boardgames.jpg',
  '/media/exp-trek.jpg',
  '/media/exp-pottery.jpg',
  '/media/exp-photowalk.jpg',
  '/media/exp-coffee-walk.jpg',
  '/media/exp-turf-sports.jpg',
];

const MUMBAI_BG_IMAGES = [
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1600&q=80',
];

const ALL_BG_IMAGES = [
  '/media/hero-poster.jpg',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=80',
  '/media/host-community.jpg',
  'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=1600&q=80',
];

export const DiscoverPage = ({
  onSelectExperience,
  experiences = EXPERIENCES,
  initialCategory = 'all',
  onCategoryChange,
  showToast
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');

  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
  }, [initialCategory]);

  const handleCategorySelect = (catId) => {
    setSelectedCategory(catId);
    onCategoryChange?.(catId);
  };
  const [selectedPriceFilter, setSelectedPriceFilter] = useState('all');
  const [selectedVibeFilter, setSelectedVibeFilter] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('All Cities');
  const [selectedDateFilter, setSelectedDateFilter] = useState('This Weekend');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [hoveredExperienceId, setHoveredExperienceId] = useState(null);
  const [highlightedExperienceId, setHighlightedExperienceId] = useState(null);
  const [bgIndex, setBgIndex] = useState(0);

  const bgImages =
    selectedLocation === 'Mumbai'
      ? MUMBAI_BG_IMAGES
      : selectedLocation === 'Pune'
        ? PUNE_BG_IMAGES
        : ALL_BG_IMAGES;

  useEffect(() => {
    setBgIndex(0);
  }, [selectedLocation]);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % bgImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [bgImages.length]);

  const handleSearch = ({ location, date, query }) => {
    setSelectedLocation(location || 'All Cities');
    setSelectedDateFilter(date || 'This Weekend');
    setSearchQuery(query || '');
  };

  const resetAllFilters = () => {
    handleCategorySelect('all');
    setSelectedPriceFilter('all');
    setSelectedVibeFilter('all');
    setSelectedLocation('All Cities');
    setSelectedDateFilter('This Weekend');
    setSearchQuery('');
  };

  const filtered = experiences.filter((exp) => {
    if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
    if (selectedPriceFilter === 'under600' && exp.price > 600) return false;
    if (selectedPriceFilter === '600to1000' && (exp.price < 600 || exp.price > 1000)) return false;

    if (selectedVibeFilter !== 'all') {
      const vibeBlob = [
        exp.urgencyBadge,
        exp.difficulty,
        ...(exp.vibeTags || [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (selectedVibeFilter === 'solo' && !vibeBlob.includes('solo') && !vibeBlob.includes('gatekeeping')) return false;
      if (selectedVibeFilter === 'golden' && !vibeBlob.includes('golden') && !vibeBlob.includes('dawn') && !vibeBlob.includes('sunset')) return false;
      if (selectedVibeFilter === 'beginner' && !vibeBlob.includes('beginner') && !vibeBlob.includes('zero') && !vibeBlob.includes('all levels')) return false;
      if (selectedVibeFilter === 'chill' && !vibeBlob.includes('low-key') && !vibeBlob.includes('quiet') && !vibeBlob.includes('chai') && !vibeBlob.includes('sunday')) return false;
      if (selectedVibeFilter === 'social' && !vibeBlob.includes('social') && !vibeBlob.includes('high-energy') && !vibeBlob.includes('doubles')) return false;
    }

    if (selectedLocation && selectedLocation !== 'All Cities') {
      const city = (exp.location?.city || exp.location?.venueName || '').toLowerCase();
      if (!city.includes(selectedLocation.toLowerCase())) return false;
    }

    if (selectedDateFilter === 'Sat' || selectedDateFilter === 'Sun') {
      const hasMatchingDay = (exp.sessions || []).some((s) =>
        (s.date || '').toLowerCase().includes(selectedDateFilter.toLowerCase())
      );
      if (!hasMatchingDay) return false;
    }

    if (searchQuery.trim()) {
      const needle = searchQuery.trim().toLowerCase();
      const haystack = [
        exp.title,
        exp.tagline,
        exp.categoryName,
        exp.location?.venueName,
        exp.location?.city,
        exp.host?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }

    return true;
  });

  const handleSurpriseMe = () => {
    if (!filtered.length) return;
    const pool = filtered.length > 1
      ? filtered.filter((exp) => exp.id !== highlightedExperienceId)
      : filtered;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    setShowMap(true);
    setIsMapExpanded(false);
    setHighlightedExperienceId(pick.id);
    showToast?.(`Picked "${pick.title}" for your weekend!`);
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedPriceFilter !== 'all' ||
    selectedVibeFilter !== 'all' ||
    selectedLocation !== 'All Cities' ||
    selectedDateFilter !== 'This Weekend' ||
    searchQuery.trim() !== '';

  return (
    <div className="relative w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-6">
      {/* Discover-Only Changing Photo Slideshow Background (non-intrusive, behind all content) */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <AnimatePresence mode="sync">
          <motion.img
            key={bgImages[bgIndex % bgImages.length]}
            src={bgImages[bgIndex % bgImages.length]}
            alt=""
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.4, ease: 'easeInOut' },
              scale: { duration: 6, ease: 'easeOut' },
            }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        {/* Editorial gradient scrim so changing photos look rich while header text stays crisp */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1816]/65 via-[#1A1816]/45 to-[#1A1816]/35" />
      </div>

      {/* Header & Warm-Stone Filter/Search Container */}
      <div className="relative z-30 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/85 mb-2 drop-shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00D2F7] shrink-0" />
              <span>DISCOVER · PUNE &amp; MUMBAI</span>
            </div>
            <h1 className="font-hero-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.04] text-white drop-shadow-sm">
              Explore Weekend{' '}
              <span className="text-[#00D2F7]">Cohorts.</span>
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/85 mt-2 drop-shadow-sm">
              Showing <span className="font-bold text-white">{filtered.length} bookable experiences</span> with capped group sizes
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/95 hover:bg-white text-[#1A1816] shadow-sm transition-all disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4 text-[#00A8C6]" />
              <span>Surprise Me</span>
            </button>

            <button
              type="button"
              onClick={() => setShowMap(!showMap)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                showMap
                  ? 'bg-[#1A1816] text-white'
                  : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
              }`}
            >
              <Map className="w-4 h-4" />
              <span>{showMap ? 'Hide Map' : 'Split Map View'}</span>
            </button>
          </div>
        </div>

        {/* Sleek Borderless Warm-Stone Search & Filter Bar */}
        <div className="bg-[#EFECE6] rounded-[24px] p-3 sm:p-4 space-y-3">
          <SearchBar onSearch={handleSearch} initialQuery={searchQuery} selectedLocation={selectedLocation} />

          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#5C564E] mr-0.5">Quick Filters:</span>
              <FilterDisclosure
                activeFilter={selectedPriceFilter}
                onChange={setSelectedPriceFilter}
              />
              <span className="text-[#1A1816]/15 hidden sm:inline">|</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {VIBE_FILTERS.map((vf) => {
                  const isActive = selectedVibeFilter === vf.id;
                  return (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => setSelectedVibeFilter(vf.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#1A1816] text-white'
                          : 'bg-white/80 hover:bg-white text-[#5C564E] hover:text-[#1A1816]'
                      }`}
                    >
                      {vf.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence>
              {hasActiveFilters && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.15 }}
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#C53030] hover:bg-[#FDF2F2] font-bold text-xs transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Clear All Filters
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Category Horizontal Filter */}
      <div className="relative z-10 -mx-5 sm:-mx-8 lg:-mx-10">
        <CategoryBar
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategorySelect}
        />
      </div>

      {/* Main Content Area */}
      <div className={`relative z-10 grid gap-6 ${showMap ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Experience Cards Feed */}
        {!(showMap && isMapExpanded) && (
        <div className={`${showMap ? 'lg:col-span-7' : 'w-full'}`}>
          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-[32px] p-12 text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-full bg-[#EFECE6] text-[#5C564E] flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#1A1816]">No activities match your filters</h3>
              <p className="text-xs sm:text-sm text-[#5C564E] max-w-sm mx-auto">
                Try clearing your search keyword, switching city, or widening your price limit.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-6 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                Reset All Filters
              </button>
            </motion.div>
          ) : (
            <motion.div
              variants={staggerContainer(0.05)}
              initial="hidden"
              animate="show"
              key={`${selectedCategory}-${selectedPriceFilter}-${selectedVibeFilter}-${selectedLocation}-${selectedDateFilter}-${searchQuery}`}
              className={`grid gap-6 ${showMap ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'} items-stretch`}
            >
              {filtered.map((exp) => (
                <motion.div
                  key={exp.id}
                  variants={staggerItem}
                  onMouseEnter={() => setHoveredExperienceId(exp.id)}
                  onMouseLeave={() => setHoveredExperienceId(null)}
                  className={`h-full flex flex-col rounded-[28px] transition-all duration-200 ${
                    highlightedExperienceId === exp.id
                      ? 'ring-2 ring-[#00A8C6] ring-offset-2'
                      : ''
                  }`}
                >
                  <ExperienceCard
                    experience={exp}
                    onSelect={onSelectExperience}
                    showToast={showToast}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
        )}

        {/* Interactive Location Canvas */}
        <AnimatePresence>
          {showMap && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className={isMapExpanded ? 'lg:col-span-12' : 'lg:col-span-5 lg:sticky lg:top-[84px] lg:self-start'}
            >
              <ViewOnMap
                experiences={filtered}
                selectedCity={selectedLocation}
                onCityChange={(city) => {
                  setSelectedLocation(city);
                  setHighlightedExperienceId(null);
                }}
                hoveredExperienceId={hoveredExperienceId}
                focusedExperienceId={highlightedExperienceId}
                onActivePinChange={(exp) => setHighlightedExperienceId(exp?.id || null)}
                onSelectExperience={onSelectExperience}
                isExpanded={isMapExpanded}
                onToggleExpand={() => setIsMapExpanded((v) => !v)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
