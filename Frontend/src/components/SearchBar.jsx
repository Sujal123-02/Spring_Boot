import React, { useEffect, useState } from 'react';
import { Search, MapPin, Calendar, Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import { CustomSelect } from './CustomSelect';

const LOCATION_OPTIONS = [
  { value: 'All Cities', label: 'Pune & Mumbai' },
  { value: 'Pune', label: 'Pune' },
  { value: 'Mumbai', label: 'Mumbai' }
];

const DATE_OPTIONS = [
  { value: 'This Weekend', label: 'This Weekend' },
  { value: 'Sat', label: 'Saturday' },
  { value: 'Sun', label: 'Sunday' }
];

export const SearchBar = ({ onSearch, initialQuery = '', selectedLocation, selectedDate = 'This Weekend' }) => {
  const [location, setLocation] = useState(selectedLocation || 'All Cities');
  const [date, setDate] = useState(selectedDate);
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => setQuery(initialQuery), [initialQuery]);
  useEffect(() => setDate(selectedDate), [selectedDate]);

  useEffect(() => {
    if (selectedLocation) {
      setLocation(selectedLocation);
    }
  }, [selectedLocation]);

  const triggerChange = (nextLocation, nextDate, nextQuery) => {
    if (onSearch) {
      onSearch({
        location: nextLocation,
        date: nextDate,
        query: nextQuery
      });
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    triggerChange(location, date, query);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="w-full bg-white p-1.5 sm:p-2 rounded-full flex items-center justify-between gap-2 focus-within:ring-2 focus-within:ring-[#1A1816]/20 transition-all duration-200"
    >
      <div className="flex-1 flex items-center divide-x divide-[#EFECE6] text-xs sm:text-sm min-w-0">
        {/* Location Custom Selector */}
        <div className="flex-1 min-w-0 px-1 sm:px-2">
          <CustomSelect
            ariaLabel="Filter by city"
            prefixLabel="Where"
            icon={MapPin}
            options={LOCATION_OPTIONS}
            value={location}
            onChange={(next) => {
              setLocation(next);
              triggerChange(next, date, query);
            }}
            variant="transparent"
            shape="pill"
            size="sm"
            triggerClassName="font-semibold"
            menuClassName="min-w-[230px]"
          />
        </div>

        {/* Date Custom Selector */}
        <div className="hidden sm:block flex-1 min-w-0 px-1 sm:px-2">
          <CustomSelect
            ariaLabel="Filter by weekend day"
            prefixLabel="When"
            icon={Calendar}
            options={DATE_OPTIONS}
            value={date}
            onChange={(next) => {
              setDate(next);
              triggerChange(location, next, query);
            }}
            variant="transparent"
            shape="pill"
            size="sm"
            triggerClassName="font-semibold"
            menuClassName="min-w-[220px]"
          />
        </div>

        {/* Keyword / Activity */}
        <div className="px-3 sm:px-4 py-1 flex items-center gap-2 text-[#5C564E] flex-[1.2] min-w-0">
          <Compass className="w-4 h-4 text-[#5C564E] shrink-0" />
          <input
            id="discover-search-query"
            name="q"
            type="text"
            autoComplete="off"
            aria-label="Search experiences"
            placeholder="Search activities..."
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              triggerChange(location, date, next);
            }}
            className="w-full bg-transparent focus:outline-none text-xs sm:text-sm text-[#1A1816] placeholder-[#5C564E]/70"
          />
        </div>
      </div>

      {/* Search Trigger */}
      <motion.button
        type="submit"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white flex items-center justify-center transition-colors duration-150 shrink-0 ml-1"
        aria-label="Search activities"
      >
        <Search className="w-4 h-4 sm:w-5 sm:h-5" />
      </motion.button>
    </form>
  );
};
