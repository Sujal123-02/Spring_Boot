import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';

/**
 * Spring-animated Save / Wishlist heart toggle.
 * Supports controlled (`saved`) or uncontrolled (`initialSaved`) usage.
 */
export const SaveButton = ({
  saved: controlledSaved,
  initialSaved = false,
  onToggle,
  className = ''
}) => {
  const [internalSaved, setInternalSaved] = useState(initialSaved);
  const isControlled = typeof controlledSaved === 'boolean';
  const saved = isControlled ? controlledSaved : internalSaved;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !saved;
    if (!isControlled) setInternalSaved(next);
    if (onToggle) onToggle(next);
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      animate={saved ? { scale: [1, 1.2, 1] } : { scale: 1 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      aria-label={saved ? 'Remove from saved' : 'Save experience'}
      aria-pressed={saved}
      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors bg-white/95 hover:bg-white cursor-pointer ${className}`}
    >
      <Heart
        className={`w-4 h-4 transition-all duration-200 ${
          saved
            ? 'fill-[#00A8C6] text-[#00A8C6]'
            : 'text-[#1A1816]/60 fill-transparent'
        }`}
      />
    </motion.button>
  );
};

export default SaveButton;
