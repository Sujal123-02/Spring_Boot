import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Custom matte dropdown component replacing native <select> elements.
 * Supports standard form options, rich thumbnail + subtitle rows, and transparent pill triggers.
 */
export const CustomSelect = ({
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  icon: Icon = null,
  prefixLabel = '',
  variant = 'field', // 'field' | 'white' | 'transparent'
  shape = 'field', // 'field' (rounded-2xl) | 'pill' (rounded-full)
  size = 'md', // 'sm' | 'md' | 'lg'
  align = 'left', // 'left' | 'right'
  direction = 'auto', // 'auto' | 'up' | 'down'
  className = '',
  triggerClassName = '',
  menuClassName = '',
  ariaLabel
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [resolvedDirection, setResolvedDirection] = useState(direction === 'up' ? 'up' : 'down');
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const shapeClass = shape === 'pill' ? 'rounded-full' : 'rounded-2xl';

  const variantClass =
    variant === 'white'
      ? `bg-white hover:bg-white/95 border border-transparent ${
          isOpen ? 'border-[#1A1816]/25' : ''
        }`
      : variant === 'transparent'
        ? 'bg-transparent border border-transparent'
        : `bg-[#EFECE6]/70 hover:bg-[#EFECE6] border border-transparent ${
            isOpen ? 'bg-white border-[#1A1816]/30' : ''
          }`;

  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs sm:text-sm'
      : size === 'lg'
        ? 'px-4 py-3 text-sm sm:text-base font-extrabold'
        : 'px-4 py-3 text-xs sm:text-sm font-medium';

  const alignClass = align === 'right' ? 'right-0' : 'left-0';

  const handleToggle = () => {
    if (!isOpen) {
      if (direction === 'up' || direction === 'down') {
        setResolvedDirection(direction);
      } else if (containerRef.current && typeof window !== 'undefined') {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setResolvedDirection(spaceBelow < 290 && spaceAbove > spaceBelow ? 'up' : 'down');
      } else {
        setResolvedDirection('down');
      }
    }
    setIsOpen((prev) => !prev);
  };

  const isUpward = resolvedDirection === 'up';
  const positionClass = isUpward ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel || placeholder}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2.5 text-left text-[#1A1816] focus:outline-none transition-colors cursor-pointer ${shapeClass} ${variantClass} ${sizeClass} ${triggerClassName}`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {Icon && <Icon className="w-4 h-4 text-[#00A8C6] shrink-0" />}
          <div className="min-w-0 flex-1">
            {prefixLabel && (
              <span className="block text-[10px] text-[#5C564E] uppercase tracking-wider font-semibold leading-tight">
                {prefixLabel}
              </span>
            )}
            <span className="block truncate">
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-[#5C564E] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#1A1816]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: isUpward ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isUpward ? 4 : -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute ${alignClass} ${positionClass} w-full min-w-[210px] bg-white rounded-[22px] p-2 border border-[#1A1816]/10 shadow-[0_12px_32px_-8px_rgba(26,24,22,0.12)] max-h-72 overflow-y-auto z-50 ${menuClassName}`}
          >
            <div className="space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                const isRich = Boolean(opt.image || opt.subtitle);

                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      if (onChange) onChange(opt.value, opt);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left rounded-[14px] px-3.5 py-2.5 text-sm text-[#1A1816] cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#F7E7C8] font-semibold'
                        : 'font-medium hover:bg-[#F7E7C8]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {opt.image && (
                        <img
                          src={opt.image}
                          alt={opt.label}
                          className="w-9 h-9 rounded-xl object-cover shrink-0 bg-[#EFECE6]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span className={`block truncate ${isRich ? 'font-bold text-[#1A1816]' : ''}`}>
                          {opt.label}
                        </span>
                        {opt.subtitle && (
                          <span className="block text-xs text-[#5C564E] truncate mt-0.5">
                            {opt.subtitle}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && <Check className="w-4 h-4 text-[#00A8C6] shrink-0" />}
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

export default CustomSelect;
