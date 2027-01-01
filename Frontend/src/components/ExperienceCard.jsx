import React from 'react';
import { Users, MapPin, Calendar } from 'lucide-react';
import { SaveButton } from './watermelon/SaveButton';
import { useWishlist } from '../context/WishlistContext';

export const ExperienceCard = ({ experience, onSelect, showToast, example = false }) => {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(experience.id);
  const {
    title,
    images,
    categoryLabel,
    groupSize,
    price,
    location,
    host,
    urgencyBadge,
    vibeTags,
    sessions
  } = experience;

  const nextSession = example ? null : sessions?.[0];
  const tags = (vibeTags || []).filter(tag => !example || !String(tag).includes('%'));
  const spotsLeft = nextSession?.availableSpots;

  return (
    <div
      className="wc-card group relative bg-white rounded-[28px] overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_18px_36px_-10px_rgba(26,24,22,0.14)] cursor-pointer flex flex-col h-full transform-gpu p-3 pb-0"
    >
      {/* Inset Rounded Cover Photo */}
      <div className="relative aspect-[16/10] rounded-[22px] overflow-hidden bg-[#EFECE6]">
        <img
          src={images[0]}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
          loading="lazy"
        />

        {/* Top-Left: Session Tag */}
        {(example || urgencyBadge) && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-white/95 text-[11px] font-bold text-[#1A1816] tracking-wide">
            {example ? 'Example experience' : urgencyBadge}
          </div>
        )}

        {/* Top-Right: Save Toggle */}
        <div className="absolute top-3 right-3 z-20">
          <SaveButton
            saved={saved}
            onToggle={() => {
              const nowSaved = toggleWishlist(experience.id);
              showToast?.(nowSaved ? 'Saved to My Passes' : 'Removed from Saved');
            }}
          />
        </div>
      </div>

      {/* Card Body */}
      <div className="wc-card-content px-2.5 sm:px-3 py-4 sm:py-5 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-2">
          {/* Metadata Row: Category • Group Size • Neighborhood/City */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="wc-type text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] truncate">
                {categoryLabel}
              </span>
              {groupSize && (
                <>
                  <span className="text-[#1A1816]/25">•</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C564E] shrink-0">
                    <Users className="w-3 h-3 text-[#5C564E]" />
                    {groupSize}
                  </span>
                </>
              )}
            </div>

            <span className="flex items-center gap-1 text-[11px] text-[#5C564E] font-medium truncate max-w-[130px] shrink-0">
              <MapPin className="w-3 h-3 text-[#5C564E] shrink-0" />
              {location.city}
            </span>
          </div>

          {/* Title */}
          <h3 className="font-display font-extrabold text-base sm:text-[17px] text-[#1A1816] leading-snug min-h-[2.5rem] sm:min-h-[2.75rem] group-hover:text-[#00A8C6] transition-colors duration-200">
            <button
              type="button"
              onClick={() => onSelect?.(experience)}
              className="text-left after:absolute after:inset-0 after:z-10 focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-[#00758a]"
            >
              {title}
            </button>
          </h3>

          {/* Meaningful Vibe Tags (max 2) */}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full bg-[#EFECE6]/75 text-[#5C564E] text-[10px] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Session Timing & Live Spots Left Pill */}
          {nextSession && (
            <div className="wc-time flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C564E] pt-0.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                <span className="font-medium text-[#1A1816]">
                  {nextSession.date}
                </span>
                {nextSession.startTime && <span>· {nextSession.startTime}</span>}
              </div>
              {spotsLeft != null && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    spotsLeft <= 2
                      ? 'bg-[#F7E7C8] text-[#1A1816]'
                      : 'bg-[#EFECE6] text-[#1A1816]'
                  }`}
                >
                  {spotsLeft === 0 ? 'Full' : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer: Host & Pricing */}
        <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={host.avatar}
              alt={host.name}
              className="w-6 h-6 rounded-full object-cover shrink-0"
            />
            <span className="text-xs text-[#5C564E] font-medium truncate max-w-[130px]">
              {host.name}
            </span>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] text-[#5C564E] uppercase tracking-wider block leading-none">Per pass</span>
            <span className="font-display text-base font-extrabold text-[#1A1816]">
              ₹{price}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
