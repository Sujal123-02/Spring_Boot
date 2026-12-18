import React from 'react';

/**
 * Flat, sharp brand mark (Twin Peaks W + Horizon Sun on solid #06B6D4 aqua)
 */
export const BrandMark = ({ className = 'w-9 h-9 p-1.5', shape = 'rounded-full' }) => (
  <div
    className={`relative ${shape} bg-[#06B6D4] flex items-center justify-center shrink-0 ${className}`}
  >
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full text-white"
    >
      <circle cx="16" cy="7.5" r="2.6" fill="white" />
      <path
        d="M4.5 23.5L10.2 12.5L16 20.5L21.8 12.5L27.5 23.5"
        stroke="white"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="25.5" r="1.4" fill="white" />
    </svg>
  </div>
);

/**
 * Weekend Brand Logo Component
 * Flat matte #06B6D4 emblem paired with consumer lifestyle wordmark and trailing aqua dot.
 */
export const BrandLogo = ({ variant = 'default', size = 'md', showSubtitle = true, className = '' }) => {
  const sizeConfig = {
    sm: { icon: 'w-7 h-7 p-1', text: 'text-base tracking-[-0.045em]', sub: 'text-[9px]', dot: 'w-1.5 h-1.5 ml-0.5 mb-0.5' },
    md: { icon: 'w-9 h-9 p-1.5', text: 'text-xl tracking-[-0.045em]', sub: 'text-[10px]', dot: 'w-1.5 h-1.5 ml-0.5 mb-0.5' },
    nav: { icon: 'w-[42px] h-[42px] p-2', text: 'text-[26px] tracking-[-0.04em]', sub: 'text-[10px]', dot: 'w-2 h-2 ml-0.5 mb-0.5' },
    lg: { icon: 'w-11 h-11 p-1.5', text: 'text-2xl tracking-[-0.045em]', sub: 'text-xs', dot: 'w-2 h-2 ml-0.5 mb-0.5' },
  };

  const { icon, text, sub, dot } = sizeConfig[size] || sizeConfig.md;

  return (
    <div className={`flex items-center gap-3 group cursor-pointer select-none ${className}`}>
      <BrandMark
        className={`${icon} transition-transform duration-150 group-hover:scale-105`}
        shape="rounded-full"
      />

      <div className="flex flex-col">
        <div className="flex items-baseline">
          <span
            className={`${text} font-display font-extrabold ${
              variant === 'light' ? 'text-[#FAF9F6]' : 'text-[#1A1816]'
            } leading-none`}
          >
            weekend
          </span>
          <span className={`${dot} rounded-full bg-[#06B6D4] inline-block`} />
        </div>
        {showSubtitle && (
          <span
            className={`${sub} font-semibold ${
              variant === 'light' ? 'text-[#FAF9F6]/65' : 'text-[#1A1816]/55'
            } tracking-[0.14em] uppercase leading-none mt-1`}
          >
            experiences
          </span>
        )}
      </div>
    </div>
  );
};
