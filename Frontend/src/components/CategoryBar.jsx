import React, { useRef, useState, useEffect } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORIES } from '../data/mockData';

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
    <div className="w-full bg-[#FAF9F6]/95 sticky top-[68px] z-20 backdrop-blur-md">
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 relative">
        <LayoutGroup id="watermelon-category-strip">
          <div className="relative flex items-center">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scroll('left')}
                className="hidden md:flex absolute -left-3 z-30 w-8 h-8 rounded-full bg-white items-center justify-center text-[#1A1816] hover:bg-[#EFECE6] transition-colors duration-150"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div
              ref={scrollContainerRef}
              onScroll={checkScroll}
              className="flex items-center gap-2 overflow-x-auto py-3 no-scrollbar scroll-smooth w-full"
            >
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`group relative px-3.5 py-2 sm:px-4 rounded-full text-xs font-semibold whitespace-nowrap outline-none transition-colors duration-150 shrink-0 flex items-center gap-2 sm:gap-2.5 select-none ${
                      isActive ? '' : 'bg-[#EFECE6] hover:bg-white text-[#1A1816]'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="watermelon-category-active-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                          mass: 0.8
                        }}
                        className="absolute inset-0 rounded-full bg-[#1A1816] pointer-events-none"
                      />
                    )}

                    <div className="relative z-10 shrink-0">
                      {cat.photo ? (
                        <div
                          className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden aspect-square shrink-0 ${
                            isActive ? 'ring-1 ring-white/40' : ''
                          }`}
                        >
                          <img
                            src={cat.photo}
                            alt={cat.name}
                            className="w-full h-full object-cover rounded-full block"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center aspect-square shrink-0 ${
                            isActive ? 'bg-white/20 text-white' : 'bg-[#F7E7C8] text-[#1A1816]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </div>
                      )}
                    </div>

                    <span
                      className={`relative z-10 font-medium transition-colors duration-200 ${
                        isActive ? 'text-white font-bold' : 'text-[#1A1816]'
                      }`}
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scroll('right')}
                className="hidden md:flex absolute -right-3 z-30 w-8 h-8 rounded-full bg-white items-center justify-center text-[#1A1816] hover:bg-[#EFECE6] transition-colors duration-150"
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

export default CategoryBar;
