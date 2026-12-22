import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

const DECK_CARDS = [
  {
    expId: 'exp-bg',
    title: 'Board Games',
    meta: 'KP · ₹399',
    day: 'SAT',
    image: '/media/real-boardgames.jpg',
    dot: '#EAB308',
  },
  {
    expId: 'exp-3',
    title: 'Wheel Pottery',
    meta: 'Aundh · ₹899',
    day: 'SUN',
    image: '/media/real-pottery.jpg',
    dot: '#E07A5F',
  },
  {
    expId: 'exp-4',
    title: 'Mulshi Kayak',
    meta: 'Mulshi · ₹1,199',
    day: 'SUN',
    image: '/media/real-kayak.jpg',
    dot: '#38BDF8',
  },
  {
    expId: 'exp-mum-2',
    title: 'Coffee Cupping',
    meta: 'Bandra · ₹449',
    day: 'SAT',
    image: '/media/real-pourover.jpg',
    dot: '#C49A6C',
  },
  {
    expId: 'exp-6',
    title: 'Supper Circle',
    meta: 'Pune · ₹599',
    day: 'SUN',
    image: '/media/real-supper.jpg',
    dot: '#0891B2',
  },
];

/**
 * Tactile, unboxed fanned card-deck animation inspired by Partiful & Luma.
 * Floats directly on the warm sand hero canvas with spring-physics cycling,
 * hover fan-spread, drag-to-flick gesture support, and direct experience links.
 */
export const HeroWeekendScene = ({ onSelectExperience }) => {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const count = DECK_CARDS.length;

  useEffect(() => {
    if (prefersReduced || isHovered) return undefined;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 3200);
    return () => clearInterval(id);
  }, [prefersReduced, isHovered, count]);

  const stepNext = () => setActiveIndex((prev) => (prev + 1) % count);
  const stepPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);

  const handleDragEnd = (_event, info) => {
    if (info.offset.x < -55 || info.velocity.x < -320) {
      stepNext();
    } else if (info.offset.x > 55 || info.velocity.x > 320) {
      stepPrev();
    }
  };

  return (
    <div
      className="relative w-full max-w-[420px] h-[168px] sm:h-[176px] select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Featured weekend passes card deck"
    >
      <div className="relative w-full h-full flex items-center justify-center">
        {DECK_CARDS.map((card, idx) => {
          // Signed shortest circular distance from active card (-2 .. +2)
          let offset = idx - activeIndex;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;

          const isCenter = offset === 0;
          const isAdjacent = Math.abs(offset) === 1;
          const isVisible = Math.abs(offset) <= 1;

          // Physical paper fan positions (expands smoothly on hover)
          const spreadX = isHovered ? 112 : 92;
          const x = isCenter ? 0 : offset * spreadX;
          const y = isCenter
            ? isHovered
              ? -6
              : -2
            : isAdjacent
            ? isHovered
              ? 8
              : 10
            : 18;
          const rotate = isCenter
            ? 0
            : offset * (isHovered ? 10 : 7);
          const scale = isCenter ? (isHovered ? 1.03 : 1) : isAdjacent ? 0.89 : 0.78;
          const zIndex = isCenter ? 30 : isAdjacent ? 20 : 10;

          return (
            <motion.div
              key={card.expId}
              className={`absolute w-[186px] sm:w-[202px] rounded-[20px] bg-white p-1.5 ring-1 ring-[#1A1816]/8 shadow-[0_18px_36px_-14px_rgba(26,24,22,0.28)] ${
                isCenter ? 'cursor-grab active:cursor-grabbing' : isVisible ? 'cursor-pointer' : 'pointer-events-none'
              }`}
              initial={false}
              animate={{
                x,
                y,
                rotate,
                scale,
                opacity: isCenter ? 1 : isAdjacent ? 0.96 : 0,
              }}
              transition={
                prefersReduced
                  ? { duration: 0.15 }
                  : { type: 'spring', stiffness: 280, damping: 26, mass: 0.9 }
              }
              style={{ zIndex, transformOrigin: 'center bottom' }}
              drag={isCenter && !prefersReduced ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.45}
              onDragEnd={isCenter ? handleDragEnd : undefined}
              whileDrag={{ scale: 1.05, rotate: -2 }}
              onClick={() => {
                if (!isCenter && isAdjacent) {
                  setActiveIndex(idx);
                }
              }}
            >
              {/* Photo Frame */}
              <div className="relative h-[106px] sm:h-[112px] w-full rounded-[15px] overflow-hidden bg-[#EFECE6]">
                <img
                  src={card.image}
                  alt={card.title}
                  draggable={false}
                  loading="eager"
                  className="w-full h-full object-cover"
                />

                {/* Day pill */}
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1A1816]/75 backdrop-blur-[2px] text-[9px] font-extrabold tracking-[0.08em] text-[#F7E7C8]">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: card.dot }}
                  />
                  {card.day}
                </span>

                {/* Open experience trigger on active card only */}
                {isCenter && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectExperience?.(card.expId);
                    }}
                    aria-label={`Open ${card.title}`}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/95 hover:bg-[#1A1816] text-[#1A1816] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Ticket-style caption strip */}
              <div className="px-2 pt-2 pb-1 flex items-center justify-between gap-2">
                <span className="font-display text-[12px] font-extrabold text-[#1A1816] truncate">
                  {card.title}
                </span>
                <span className="text-[10px] font-bold text-[#5C564E] whitespace-nowrap shrink-0">
                  {card.meta}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Subtle tactile deck indicator dots right beneath center card */}
      <div className="absolute -bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
        {DECK_CARDS.map((card, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={card.expId}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${card.title}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                active ? 'w-5 bg-[#1A1816]' : 'w-1.5 bg-[#1A1816]/20 hover:bg-[#1A1816]/40'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
