import React, { useState } from 'react';
import { Search, MapPin, Calendar, Compass } from 'lucide-react';
import { motion } from 'framer-motion';

export const SearchBar = ({ onSearch, initialQuery = '' }) => {
  const [location, setLocation] = useState('All Cities');
  const [date, setDate] = useState('This Weekend');
  const [query, setQuery] = useState(initialQuery);

  const triggerChange = (nextLocation, nextDate, nextQuery) => {
    if (onSearch) {
      onSearch({
        location: nextLocation,
        date: nextDate,
        query: nextQuery,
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
        {/* Location selector */}
        <label className="px-3 sm:px-4 py-1 flex items-center gap-2 text-[#1A1816] font-medium flex-1 min-w-0 cursor-pointer">
          <MapPin className="w-4 h-4 text-[#00A8C6] shrink-0" />
          <div className="text-left min-w-0 flex-1">
            <span className="block text-[10px] text-[#5C564E] uppercase tracking-wider font-semibold">Where</span>
            <select
              value={location}
              onChange={(e) => {
                const next = e.target.value;
                setLocation(next);
                triggerChange(next, date, query);
              }}
              aria-label="Filter by city"
              className="w-full bg-transparent font-semibold text-xs sm:text-sm text-[#1A1816] focus:outline-none cursor-pointer truncate"
            >
              <option value="All Cities">Pune &amp; Mumbai</option>
              <option value="Pune">Pune, Maharashtra</option>
              <option value="Mumbai">Mumbai, Maharashtra</option>
            </select>
          </div>
        </label>

        {/* Date selector */}
        <label className="px-3 sm:px-4 py-1 hidden sm:flex items-center gap-2 text-[#1A1816] font-medium flex-1 min-w-0 cursor-pointer">
          <Calendar className="w-4 h-4 text-[#00A8C6] shrink-0" />
          <div className="text-left min-w-0 flex-1">
            <span className="block text-[10px] text-[#5C564E] uppercase tracking-wider font-semibold">When</span>
            <select
              value={date}
              onChange={(e) => {
                const next = e.target.value;
                setDate(next);
                triggerChange(location, next, query);
              }}
              aria-label="Filter by weekend day"
              className="w-full bg-transparent font-semibold text-xs sm:text-sm text-[#1A1816] focus:outline-none cursor-pointer truncate"
            >
              <option value="This Weekend">This Weekend</option>
              <option value="Sat">Saturday Slots</option>
              <option value="Sun">Sunday Slots</option>
            </select>
          </div>
        </label>

        {/* Keyword / Activity */}
        <div className="px-3 sm:px-4 py-1 flex items-center gap-2 text-[#5C564E] flex-[1.2] min-w-0">
          <Compass className="w-4 h-4 text-[#5C564E] shrink-0" />
          <input
            type="text"
            placeholder="Search board games, pottery, treks..."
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
