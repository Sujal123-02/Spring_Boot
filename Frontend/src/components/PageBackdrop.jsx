import React from 'react';

/**
 * PageBackdrop — "Sunlit Editorial Craft" background system
 * Variants:
 *  - home: Directional morning light wash (sunlit apricot + coastal teal) + masked topographic contours
 *  - discover: 95% clean warm paper base with faint top-edge sunlit teal/cream fade
 *  - organizer / host: Calm studio base with ultra-faint architectural dot-grid + subtle cool-teal top wash
 */
export const PageBackdrop = ({ variant = 'discover' }) => {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden -z-20 select-none bg-[#FAF9F6]"
      aria-hidden="true"
    >
      {/* Subtle Paper Grain / Fractal Noise Overlay (All Pages) */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.025]" xmlns="http://www.w3.org/2000/svg">
        <filter id="weekend-paper-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#weekend-paper-grain)" />
      </svg>

      {/* HOME VARIANT: Morning Light Washes + Topographic Trail Contours */}
      {variant === 'home' && (
        <>
          {/* Top-Left Sunlit Apricot / Sand Wash */}
          <div
            className="absolute -top-36 -left-28 w-[640px] h-[520px] rounded-full blur-[110px] opacity-[0.09] morning-drift-a"
            style={{ background: 'radial-gradient(circle, #FDE6C4 0%, transparent 70%)' }}
          />

          {/* Top-Right Soft Coastal Teal Wash */}
          <div
            className="absolute -top-28 -right-24 w-[620px] h-[500px] rounded-full blur-[110px] opacity-[0.08] morning-drift-b"
            style={{ background: 'radial-gradient(circle, #67E8F9 0%, transparent 70%)' }}
          />

          {/* Upper-Edge Warm Sunlit Wash (away from center headline) */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[220px] blur-[110px] opacity-[0.06]"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, #FDE6C4 0%, transparent 75%)' }}
          />

          {/* Signature Topographic Contours (Masked out completely in center behind headline & search) */}
          <svg
            className="absolute inset-x-0 top-0 w-full h-[680px]"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              maskImage:
                'radial-gradient(ellipse 68% 58% at 50% 42%, transparent 28%, rgba(0,0,0,0.85) 75%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 68% 58% at 50% 42%, transparent 28%, rgba(0,0,0,0.85) 75%, transparent 100%)',
            }}
          >
            <defs>
              <pattern id="topo-contours" width="320" height="320" patternUnits="userSpaceOnUse">
                <path
                  d="M-40 60 C 40 20, 120 110, 200 70 C 260 40, 300 90, 360 60"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeOpacity="0.04"
                />
                <path
                  d="M-40 120 C 50 85, 110 175, 210 130 C 275 100, 310 155, 360 125"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeOpacity="0.04"
                />
                <path
                  d="M-40 190 C 60 155, 130 240, 220 195 C 280 165, 315 215, 360 190"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeOpacity="0.035"
                />
                <path
                  d="M-40 265 C 45 230, 135 295, 215 260 C 270 235, 310 275, 360 255"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeOpacity="0.035"
                />
                <ellipse
                  cx="160"
                  cy="160"
                  rx="75"
                  ry="42"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="1"
                  strokeOpacity="0.03"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#topo-contours)" />
          </svg>
        </>
      )}

      {/* DISCOVER VARIANT: Clean warm paper + faint top sunlit teal/cream edge */}
      {variant === 'discover' && (
        <div
          className="absolute inset-x-0 top-0 h-[280px] opacity-[0.05]"
          style={{
            background:
              'linear-gradient(180deg, #67E8F9 0%, #FDE6C4 55%, transparent 100%)',
          }}
        />
      )}

      {/* ORGANIZER & HOST VARIANTS: Calm studio dot-grid + cool teal top wash */}
      {(variant === 'organizer' || variant === 'host') && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[260px] opacity-[0.05]"
            style={{
              background: 'linear-gradient(180deg, #67E8F9 0%, transparent 100%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 90%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 90%)',
            }}
          >
            <defs>
              <pattern id="studio-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#0F172A" fillOpacity="0.04" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#studio-dot-grid)" />
          </svg>
        </>
      )}
    </div>
  );
};

export default PageBackdrop;
