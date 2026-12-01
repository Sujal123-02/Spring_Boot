import React from 'react';
import { motion } from 'framer-motion';

/**
 * Ambient Studio Background
 * Adds subtle, distraction-free architectural motion to blank background spaces:
 * 1. Drifting warm studio light orbs in the outer margins
 * 2. Breathing micro-dot matrix grid
 * 3. Delicate floating geometric rings on wide desktop screens
 */
export const AppBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden -z-20 select-none">
      {/* 1. Top Studio Overhead Light */}
      <motion.div
        animate={{
          opacity: [0.65, 0.85, 0.65],
          scale: [1, 1.04, 1],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[1100px] h-[520px] blur-[100px] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(255, 255, 255, 0.95) 0%, rgba(247, 245, 240, 0) 100%)',
        }}
      />

      {/* 2. Left Margin Warm Velvet Maroon Ambient Glow */}
      <motion.div
        animate={{
          x: [0, 28, -12, 0],
          y: [0, 36, -18, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[18%] -left-32 w-[460px] h-[460px] rounded-full blur-[110px]"
        style={{
          background: 'radial-gradient(circle, rgba(255, 90, 54, 0.06) 0%, rgba(255, 90, 54, 0) 70%)',
        }}
      />

      {/* 3. Right Margin Warm Amber-Gold Ambient Glow */}
      <motion.div
        animate={{
          x: [0, -30, 14, 0],
          y: [0, -32, 22, 0],
          scale: [1, 0.94, 1.08, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[42%] -right-32 w-[500px] h-[500px] rounded-full blur-[120px]"
        style={{
          background: 'radial-gradient(circle, rgba(217, 119, 6, 0.055) 0%, rgba(217, 119, 6, 0) 70%)',
        }}
      />

      {/* 4. Subtle Floating Architectural Rings in Wide Desktop Blank Margins */}
      <motion.div
        animate={{
          y: [0, -18, 0],
          rotate: [0, 12, 0],
          opacity: [0.35, 0.6, 0.35],
        }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="hidden xl:block absolute top-44 left-8 w-28 h-28 rounded-full border border-[#FF5A36]/10"
      />
      <motion.div
        animate={{
          y: [0, 20, 0],
          rotate: [0, -15, 0],
          opacity: [0.3, 0.55, 0.3],
        }}
        transition={{
          duration: 16,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 1.5,
        }}
        className="hidden xl:block absolute bottom-32 right-10 w-36 h-36 rounded-full border border-[#D97706]/15"
      />

      {/* 5. Architectural Micro-Dot Matrix with Subtle Breathing Pulse */}
      <motion.svg
        animate={{ opacity: [0.24, 0.38, 0.24] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.18) 55%, transparent 90%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.18) 55%, transparent 90%)',
        }}
      >
        <defs>
          <pattern id="arch-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.9" fill="#9C9689" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#arch-dot-grid)" />
      </motion.svg>
    </div>
  );
};

export default AppBackground;
