import React, { useState, useRef, useEffect } from 'react';
import { Clock, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const pad2 = (n) => String(n).padStart(2, '0');

const parseTime24 = (time24 = '07:00') => {
  const [hStr, mStr] = String(time24).split(':');
  const hh = Math.min(23, Math.max(0, parseInt(hStr, 10) || 0));
  const mm = Math.min(59, Math.max(0, parseInt(mStr, 10) || 0));
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return { hh, mm, hour12, period };
};

const toTime24 = (hour12, mm, period) => {
  const clampedH = Math.min(12, Math.max(1, Number(hour12) || 12));
  const clampedM = Math.min(59, Math.max(0, Number(mm) || 0));
  let hh24 = clampedH % 12;
  if (period === 'PM') hh24 += 12;
  return `${pad2(hh24)}:${pad2(clampedM)}`;
};

export const formatTime12hLabel = (time24) => {
  if (!time24 || !String(time24).includes(':')) return time24;
  const { hour12, mm, period } = parseTime24(time24);
  return `${pad2(hour12)}:${pad2(mm)} ${period}`;
};

const FULL_DAY_30M_SLOTS = (() => {
  const slots = [];
  for (let h = 0; h < 24; h += 1) {
    for (let m = 0; m < 60; m += 30) {
      const val = `${pad2(h)}:${pad2(m)}`;
      slots.push({ value: val, label: formatTime12hLabel(val) });
    }
  }
  return slots;
})();

/**
 * Theme-matched custom 24-hour minute-precise time picker popover.
 * Allows typing/stepping ANY exact minute (e.g. 11:46 PM) or quick-selecting any 30-min slot across 24 hours.
 */
export const TimePickerField = ({
  value = '07:00',
  onChange,
  ariaLabel = 'Select time',
  direction = 'auto', // 'auto' | 'up' | 'down'
  align = 'right',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [resolvedDir, setResolvedDir] = useState(direction === 'up' ? 'up' : 'down');
  const containerRef = useRef(null);
  const hourFocusedRef = useRef(false);
  const minFocusedRef = useRef(false);

  const { hour12, mm, period } = parseTime24(value);
  const [hourDraft, setHourDraft] = useState(pad2(hour12));
  const [minDraft, setMinDraft] = useState(pad2(mm));

  useEffect(() => {
    const parsed = parseTime24(value);
    if (!hourFocusedRef.current) {
      setHourDraft(pad2(parsed.hour12));
    }
    if (!minFocusedRef.current) {
      setMinDraft(pad2(parsed.mm));
    }
  }, [value]);

  useEffect(() => {
    if (!isOpen) {
      hourFocusedRef.current = false;
      minFocusedRef.current = false;
      const parsed = parseTime24(value);
      setHourDraft(pad2(parsed.hour12));
      setMinDraft(pad2(parsed.mm));
    }
  }, [isOpen, value]);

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

  const commitTime = (nextH12, nextMin, nextPeriod) => {
    onChange?.(toTime24(nextH12, nextMin, nextPeriod));
  };

  const stepHour = (delta) => {
    const next = ((hour12 - 1 + delta + 12) % 12) + 1;
    commitTime(next, mm, period);
  };

  const stepMinute = (delta) => {
    const next = (mm + delta + 60) % 60;
    commitTime(hour12, next, period);
  };

  const handleHourInputChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setHourDraft(digits);
    const num = parseInt(digits, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= 12) {
      commitTime(num, mm, period);
    }
  };

  const handleHourBlur = () => {
    hourFocusedRef.current = false;
    const num = parseInt(hourDraft, 10);
    if (!Number.isNaN(num) && num >= 1) {
      const clamped = Math.min(12, num);
      commitTime(clamped, mm, period);
      setHourDraft(pad2(clamped));
    } else {
      setHourDraft(pad2(hour12));
    }
  };

  const handleMinInputChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setMinDraft(digits);
    const num = parseInt(digits, 10);
    if (!Number.isNaN(num) && num >= 0 && num <= 59) {
      commitTime(hour12, num, period);
    }
  };

  const handleMinBlur = () => {
    minFocusedRef.current = false;
    const num = parseInt(minDraft, 10);
    if (!Number.isNaN(num) && num >= 0) {
      const clamped = Math.min(59, num);
      commitTime(hour12, clamped, period);
      setMinDraft(pad2(clamped));
    } else {
      setMinDraft(pad2(mm));
    }
  };

  const isUpward = resolvedDir === 'up';
  const positionClass = isUpward ? 'bottom-full mb-2' : 'top-full mt-2';
  const alignClass = align === 'right' ? 'right-0' : 'left-0';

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
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
          <span className="tabular-nums">{formatTime12hLabel(value)}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#5C564E] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#1A1816]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: isUpward ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isUpward ? 4 : -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute ${alignClass} ${positionClass} w-[264px] bg-white rounded-[22px] p-3 border border-[#1A1816]/12 shadow-[0_14px_34px_-8px_rgba(26,24,22,0.18)] z-50 space-y-3`}
          >
            {/* Custom Exact Minute Entry (supports any time, e.g. 11:46 PM) */}
            <div className="bg-[#FAF9F6] rounded-2xl p-2.5 space-y-1.5 border border-[#EFECE6]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                Exact Time (Any Minute)
              </span>
              <div className="flex items-center gap-1.5">
                {/* Hour */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => stepHour(1)}
                    className="p-0.5 text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                    aria-label="Increase hour"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Hour"
                    value={hourDraft}
                    onFocus={(e) => {
                      hourFocusedRef.current = true;
                      e.target.select();
                    }}
                    onChange={(e) => handleHourInputChange(e.target.value)}
                    onBlur={handleHourBlur}
                    className="w-10 text-center py-1 rounded-lg bg-white border border-[#1A1816]/12 text-xs font-extrabold text-[#1A1816] tabular-nums focus:outline-none focus:border-[#1A1816]"
                  />
                  <button
                    type="button"
                    onClick={() => stepHour(-1)}
                    className="p-0.5 text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                    aria-label="Decrease hour"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-sm font-extrabold text-[#1A1816]">:</span>

                {/* Minute */}
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => stepMinute(1)}
                    className="p-0.5 text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                    aria-label="Increase minute"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Minute"
                    value={minDraft}
                    onFocus={(e) => {
                      minFocusedRef.current = true;
                      e.target.select();
                    }}
                    onChange={(e) => handleMinInputChange(e.target.value)}
                    onBlur={handleMinBlur}
                    className="w-10 text-center py-1 rounded-lg bg-white border border-[#1A1816]/12 text-xs font-extrabold text-[#1A1816] tabular-nums focus:outline-none focus:border-[#1A1816]"
                  />
                  <button
                    type="button"
                    onClick={() => stepMinute(-1)}
                    className="p-0.5 text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                    aria-label="Decrease minute"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* AM / PM */}
                <div className="flex-1 flex flex-col gap-1 ml-1">
                  {['AM', 'PM'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => commitTime(hour12, mm, p)}
                      className={`py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        period === p
                          ? 'bg-[#1A1816] text-white'
                          : 'bg-white border border-[#1A1816]/10 text-[#5C564E] hover:text-[#1A1816]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick 24h Slot List */}
            <div className="max-h-44 overflow-y-auto space-y-0.5 pr-0.5">
              {FULL_DAY_30M_SLOTS.map((slot) => {
                const isSelected = slot.value === value;
                return (
                  <button
                    key={slot.value}
                    type="button"
                    onClick={() => {
                      onChange?.(slot.value);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-1.5 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F7E7C8] text-[#1A1816] font-bold'
                        : 'text-[#1A1816] hover:bg-[#F7E7C8]/60'
                    }`}
                  >
                    <span className="tabular-nums">{slot.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#00A8C6]" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TimePickerField;
