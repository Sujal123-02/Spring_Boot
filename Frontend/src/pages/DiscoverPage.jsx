import React, { useState, useEffect, useRef } from 'react';
import { Map, MapPin, Search, X, Dices } from 'lucide-react';
import { DiscoverReel } from '../components/DiscoverReel';
import { CitySketch } from '../components/CitySketch';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '../components/SearchBar';
import { CategoryBar } from '../components/CategoryBar';
import { ExperienceCard } from '../components/ExperienceCard';
import { FilterDisclosure } from '../components/watermelon/FilterDisclosure';
import { ViewOnMap } from '../components/watermelon/ViewOnMap';
import { CATEGORIES } from '../constants/categories';
import { staggerContainer, staggerItem } from '../lib/motion';

const VIBE_FILTERS = [
  { id: 'all', label: 'All moods' },
  { id: 'solo', label: 'Solo friendly' },
  { id: 'golden', label: 'Golden hour' },
  { id: 'beginner', label: 'Beginner friendly' },
  { id: 'chill', label: 'Low-key' },
  { id: 'social', label: 'Social' }
];
export const DiscoverPage = ({
  onSelectExperience,
  experiences = [],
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
  const results = useRef(null);

  const openMap = () => {
    setShowMap(true);
    setIsMapExpanded(false);
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true });
      results.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    });
  };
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
    if (selectedPriceFilter === 'over1000' && !(exp.price > 1000)) return false;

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
        exp.categoryLabel,
        CATEGORIES.find(category => category.id === exp.category)?.name,
        ...(exp.vibeTags || []),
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
    openMap();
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
    <div className="wc-discover">
      <section className="wc-discover-banner">
        <div className="wc-wrap">
          <div className="wc-discover-title">
            <p><MapPin size={17} aria-hidden="true" />{selectedLocation === 'All Cities' ? 'Pune & Mumbai' : selectedLocation}</p>
            <h1>Find your next <em>weekend.</em></h1>
            <div className="wc-tools">
              <button type="button" aria-pressed={showMap}
                onClick={() => showMap ? setShowMap(false) : openMap()}>
                <Map size={19} aria-hidden="true" />{showMap ? 'Hide map' : 'Show map'}
              </button>
              <button type="button" onClick={handleSurpriseMe} disabled={!filtered.length}>
                <Dices size={20} aria-hidden="true" />Surprise me
              </button>
            </div>
          </div>
          <CitySketch />
        </div>
      </section>

      <div className="wc-wrap">
        <div className="wc-intro wc-refine">
          <SearchBar onSearch={handleSearch} initialQuery={searchQuery} selectedLocation={selectedLocation} selectedDate={selectedDateFilter} />
          <div className="wc-categories">
            <CategoryBar selectedCategory={selectedCategory} onSelectCategory={handleCategorySelect} />
          </div>
          <div className="wc-filters">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <FilterDisclosure
                filters={[
                  { id: 'all', label: 'Any' },
                  { id: 'under600', label: 'Up to ₹600' },
                  { id: '600to1000', label: '₹600–1,000' },
                  { id: 'over1000', label: 'Over ₹1,000' }
                ]}
                activeFilter={selectedPriceFilter}
                onChange={setSelectedPriceFilter}
              />
              <div className="wc-moods no-scrollbar" role="group" aria-label="Filter by mood">
                {VIBE_FILTERS.map((vf) => {
                  const isActive = selectedVibeFilter === vf.id;
                  return (
                    <button
                      key={vf.id}
                      aria-pressed={isActive}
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
                  <X className="w-3.5 h-3.5" /> Clear filters
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className={`wc-results ${showMap ? 'justify-end' : ''}`} ref={results} tabIndex={-1}>
          <DiscoverReel city={selectedLocation} />
          {showMap && (
            <button className="wc-close-map" type="button" onClick={() => setShowMap(false)}>
              <X size={16} aria-hidden="true" /> Close map
            </button>
          )}
        </div>

        <div className={`wc-feed relative grid gap-6 ${showMap ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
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
              variants={staggerContainer(Math.min(0.04, 0.35 / filtered.length))}
              initial="hidden"
              animate="show"
              key={`${selectedCategory}-${selectedPriceFilter}-${selectedVibeFilter}-${selectedLocation}-${selectedDateFilter}-${searchQuery}`}
              className={`grid gap-6 ${showMap ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'} items-stretch`}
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
                    example={false}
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
              className={isMapExpanded ? 'lg:col-span-12' : 'order-first lg:order-last lg:col-span-5 lg:sticky lg:top-[84px] lg:self-start'}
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
    </div>
  );
};
