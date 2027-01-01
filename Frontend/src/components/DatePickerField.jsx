import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CALENDAR_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const pad2 = (n) => String(n).padStart(2, '0');

const fromIsoDate = (isoStr) => {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
};

const toIsoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const formatShortPickerDate = (isoStr) => {
  const d = fromIsoDate(isoStr);
  if (!d) return isoStr;
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${pad2(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

/**
 * Compact Calendar Popover trigger enforcing minIso / maxIso bounds visually.
 */
export const DatePickerField = ({
  value,
  onChange,
  minIso,
  maxIso,
  ariaLabel = 'Pick date',
  direction = 'auto', // 'auto' | 'up' | 'down'
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [resolvedDir, setResolvedDir] = useState(direction === 'up' ? 'up' : 'down');
  const containerRef = useRef(null);

  const selectedObj = fromIsoDate(value) || new Date();
  const [viewMonth, setViewMonth] = useState({
    year: selectedObj.getFullYear(),
    month: selectedObj.getMonth()
  });

  useEffect(() => {
    const d = fromIsoDate(value);
    if (d) setViewMonth({ year: d.getFullYear(), month: d.getMonth() });
  }, [value]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen) {
      if (direction === 'up' || direction === 'down') {
        setResolvedDir(direction);
      } else if (containerRef.current && typeof window !== 'undefined') {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setResolvedDir(spaceBelow < 320 && spaceAbove > spaceBelow ? 'up' : 'down');
      } else {
        setResolvedDir('down');
      }
    }
    setIsOpen((prev) => !prev);
  };

  const days = useMemo(() => {
    const { year, month } = viewMonth;
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) {
      const d = new Date(year, month, day, 12, 0, 0);
      const isoStr = toIsoDate(d);
      const isDisabled =
        (minIso && isoStr < minIso) || (maxIso && isoStr > maxIso);
      const weekday = d.getDay();
      cells.push({
        day,
        isoStr,
        isDisabled,
        isWeekend: weekday === 0 || weekday === 6
      });
    }
    return cells;
  }, [viewMonth, minIso, maxIso]);

  const isUpward = resolvedDir === 'up';
  const positionClass = isUpward ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white border text-xs sm:text-sm font-bold text-[#1A1816] transition-colors cursor-pointer ${
          isOpen ? 'border-[#1A1816]' : 'border-[#1A1816]/15 hover:border-[#1A1816]/40'
        }`}
      >
        <span className="truncate">{formatShortPickerDate(value)}</span>
        <CalendarIcon className="w-4 h-4 text-[#00A8C6] shrink-0" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: isUpward ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isUpward ? 4 : -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute left-0 ${positionClass} w-[280px] bg-white rounded-[22px] p-3.5 border border-[#1A1816]/12 shadow-[0_14px_34px_-8px_rgba(26,24,22,0.18)] z-50 space-y-2.5`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1A1816]">
                {MONTHS_FULL[viewMonth.month]} {viewMonth.year}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setViewMonth((prev) => {
                      const n = new Date(prev.year, prev.month - 1, 1, 12);
                      return { year: n.getFullYear(), month: n.getMonth() };
                    })
                  }
                  className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#1A1816] cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setViewMonth((prev) => {
                      const n = new Date(prev.year, prev.month + 1, 1, 12);
                      return { year: n.getFullYear(), month: n.getMonth() };
                    })
                  }
                  className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#1A1816] cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#5C564E]">
              {CALENDAR_HEADERS.map((h) => (
                <div key={h}>{h}</div>
              ))}
              {days.map((cell, idx) =>
                cell ? (
                  <button
                    key={cell.isoStr}
                    type="button"
                    disabled={cell.isDisabled}
                    onClick={() => {
                      onChange?.(cell.isoStr);
                      setIsOpen(false);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      cell.isDisabled
                        ? 'text-[#5C564E]/30 cursor-not-allowed'
                        : value === cell.isoStr
                          ? 'bg-[#1A1816] text-white cursor-pointer'
                          : cell.isWeekend
                            ? 'bg-[#F7E7C8]/65 text-[#1A1816] hover:bg-[#F7E7C8] cursor-pointer'
                            : 'text-[#1A1816] hover:bg-[#EFECE6] cursor-pointer'
                    }`}
                  >
                    {cell.day}
                  </button>
                ) : (
                  <div key={`empty-${idx}`} />
                )
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DatePickerField;
