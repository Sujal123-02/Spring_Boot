import React, { useRef, useState, useEffect } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORIES } from '../constants/categories';

// Tactile 3D miniature icons (Airbnb-inspired) blended cleanly with mix-blend-multiply
const CATEGORY_3D_ICONS = {
  all: '/media/icons/3d-globe.png',
  boardgames: '/media/icons/3d-boardgames.png',
  sports: '/media/icons/3d-pickleball.png',
  coffee: '/media/icons/3d-coffee.png',
  crafts: '/media/icons/3d-pottery.png',
  outdoors: '/media/icons/3d-trek.png',
};

export const CategoryBar = ({ selectedCategory, onSelectCategory }) => {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const offset = direction === 'left' ? -260 : 260;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  return (
    <div className="w-full bg-[#FAF9F6] border-b border-[#1A1816]/8 sticky top-[68px] z-20">
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 relative">
        <LayoutGroup id="airbnb-3d-category-strip">
          <div className="relative flex items-center">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scroll('left')}
                className="hidden md:flex absolute -left-3 z-30 w-8 h-8 rounded-full bg-white border border-[#1A1816]/10 items-center justify-center text-[#1A1816] hover:bg-[#EFECE6] transition-colors duration-150 cursor-pointer"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div
              ref={scrollContainerRef}
              onScroll={checkScroll}
              className="flex items-center gap-6 sm:gap-8 overflow-x-auto pt-2.5 pb-1 no-scrollbar scroll-smooth w-full"
            >
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const icon3d = CATEGORY_3D_ICONS[cat.id];

                return (
                  <button
                    key={cat.id}
                    aria-pressed={isActive}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="group relative pb-3 pt-1 whitespace-nowrap outline-none shrink-0 flex items-center gap-2.5 select-none cursor-pointer"
                  >
                    <div className="relative shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-105">
                      {icon3d ? (
                        <img
                          src={icon3d}
                          alt=""
                          loading="eager"
                          className={`w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_3px_5px_rgba(26,24,22,0.14)] transition-opacity duration-150 ${
                            isActive ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
                          }`}
                        />
                      ) : cat.photo ? (
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl overflow-hidden bg-[#EFECE6] shrink-0">
                          <img
                            src={cat.photo}
                            alt=""
                            className={`w-full h-full object-cover transition-opacity duration-150 ${
                              isActive ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'
                            }`}
                            loading="lazy"
                          />
                        </div>
                      ) : null}
                    </div>

                    <span
                      className={`text-xs sm:text-[13px] transition-colors duration-150 ${
                        isActive
                          ? 'text-[#1A1816] font-extrabold'
                          : 'text-[#5C564E] font-semibold group-hover:text-[#1A1816]'
                      }`}
                    >
                      {cat.name}
                    </span>

                    {isActive && (
                      <motion.span
                        layoutId="category-active-underline"
                        transition={{
                          type: 'spring',
                          stiffness: 460,
                          damping: 36
                        }}
                        className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#1A1816]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scroll('right')}
                className="hidden md:flex absolute -right-3 z-30 w-8 h-8 rounded-full bg-white border border-[#1A1816]/10 items-center justify-center text-[#1A1816] hover:bg-[#EFECE6] transition-colors duration-150 cursor-pointer"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
};
