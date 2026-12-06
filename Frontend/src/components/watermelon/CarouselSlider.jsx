import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Watermelon UI - Carousel Slider
 * Natural-proportion gallery with side thumbnails on desktop so photos are never overly cropped.
 */
export const CarouselSlider = ({ images = [], title = 'Experience' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prev = () => {
    setCurrentIndex((prevIdx) => (prevIdx === 0 ? images.length - 1 : prevIdx - 1));
  };

  const next = () => {
    setCurrentIndex((prevIdx) => (prevIdx === images.length - 1 ? 0 : prevIdx + 1));
  };

  if (!images || images.length === 0) return null;

  const sideImages = images.length >= 3
    ? [
        { src: images[(currentIndex + 1) % images.length], index: (currentIndex + 1) % images.length },
        { src: images[(currentIndex + 2) % images.length], index: (currentIndex + 2) % images.length },
      ]
    : [];

  return (
    <div className={`grid gap-3 select-none ${sideImages.length > 0 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
      {/* Main Carousel */}
      <div
        className={`relative w-full h-[280px] sm:h-[400px] lg:h-[460px] rounded-3xl overflow-hidden bg-[#0F172A] shadow-sm group ${
          sideImages.length > 0 ? 'lg:col-span-8' : ''
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            className="absolute inset-0"
          >
            <img
              src={images[currentIndex]}
              alt={`${title} - view ${currentIndex + 1}`}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15 pointer-events-none" />
          </motion.div>
        </AnimatePresence>

        {/* Navigation Controls */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-90"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-90"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Pagination Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-4 right-5 flex items-center gap-1.5 z-10">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to photo ${idx + 1}`}
              />
            ))}
          </div>
        )}

        {/* Photo Counter Pill */}
        <div className="absolute bottom-3.5 left-4 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[10px] font-medium tracking-wide z-10">
          {currentIndex + 1} / {images.length} Photos
        </div>
      </div>

      {/* Right Side Clickable Preview Thumbnails (Desktop) */}
      {sideImages.length > 0 && (
        <div className="hidden lg:grid lg:col-span-4 grid-rows-2 gap-3 h-[460px]">
          {sideImages.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentIndex(item.index)}
              className="relative rounded-2xl overflow-hidden bg-[#0F172A] group cursor-pointer focus:outline-none"
            >
              <img
                src={item.src}
                alt={`${title} preview ${item.index + 1}`}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-black/15 group-hover:bg-black/0 transition-colors" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CarouselSlider;
