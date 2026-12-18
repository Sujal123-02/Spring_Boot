import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';

/**
 * Watermelon UI - Carousel Slider + Lightbox Viewer
 * Natural-proportion gallery with side thumbnails on desktop and full-screen lightbox viewer.
 */
export const CarouselSlider = ({ images = [], title = 'Experience' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const prev = useCallback(() => {
    setCurrentIndex((prevIdx) => (prevIdx === 0 ? images.length - 1 : prevIdx - 1));
  }, [images.length]);

  const next = useCallback(() => {
    setCurrentIndex((prevIdx) => (prevIdx === images.length - 1 ? 0 : prevIdx + 1));
  }, [images.length]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, prev, next]);

  if (!images || images.length === 0) return null;

  const sideImages =
    images.length >= 3
      ? [
          { src: images[(currentIndex + 1) % images.length], index: (currentIndex + 1) % images.length },
          { src: images[(currentIndex + 2) % images.length], index: (currentIndex + 2) % images.length }
        ]
      : [];

  return (
    <>
      <div
        className={`grid gap-3 select-none ${
          sideImages.length > 0 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Main Carousel */}
        <div
          className={`relative w-full h-[280px] sm:h-[400px] lg:h-[460px] rounded-[28px] overflow-hidden bg-[#1A1816] group ${
            sideImages.length > 0 ? 'lg:col-span-8' : ''
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              onClick={() => setLightboxOpen(true)}
              className="absolute inset-0 cursor-zoom-in"
            >
              <img
                src={images[currentIndex]}
                alt={`${title} - view ${currentIndex + 1}`}
                className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15 pointer-events-none" />
            </motion.div>
          </AnimatePresence>

          {/* Navigation Controls */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-95 z-10 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-95 z-10 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Top-right expand button */}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open photo gallery lightbox"
            className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-full bg-black/55 hover:bg-black/80 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors z-10 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Gallery</span>
          </button>

          {/* Pagination Dots */}
          {images.length > 1 && (
            <div className="absolute bottom-4 right-5 flex items-center gap-1.5 z-10">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === currentIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                  }`}
                  aria-label={`Go to photo ${idx + 1}`}
                />
              ))}
            </div>
          )}

          {/* Photo Counter Pill */}
          <div className="absolute bottom-3.5 left-4 px-3 py-1 rounded-full bg-black/55 text-white text-[11px] font-semibold tracking-wide z-10">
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
                onClick={() => {
                  setCurrentIndex(item.index);
                  setLightboxOpen(true);
                }}
                className="relative rounded-[24px] overflow-hidden bg-[#1A1816] group cursor-pointer focus:outline-none"
              >
                <img
                  src={item.src}
                  alt={`${title} preview ${item.index + 1}`}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/15 group-hover:bg-black/0 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Viewer Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-[#1A1816]/92 backdrop-blur-xs flex flex-col justify-between p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={`${title} gallery viewer`}
          >
            {/* Lightbox Header */}
            <div className="flex items-center justify-between gap-4 text-white">
              <div className="flex items-center gap-3">
                <span className="px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-bold">
                  {currentIndex + 1} / {images.length}
                </span>
                <span className="text-sm font-semibold text-white/85 truncate max-w-md hidden sm:inline">
                  {title}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close gallery"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Lightbox Image */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex-1 flex items-center justify-center my-4 max-h-[75vh]"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentIndex}
                  src={images[currentIndex]}
                  alt={`${title} fullscreen ${currentIndex + 1}`}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="max-h-[75vh] max-w-full rounded-[24px] object-contain"
                />
              </AnimatePresence>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prev}
                    aria-label="Previous image"
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    aria-label="Next image"
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-center gap-2.5 overflow-x-auto pb-1"
              >
                {images.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-16 h-12 rounded-xl overflow-hidden shrink-0 transition-all cursor-pointer ${
                      idx === currentIndex ? 'ring-2 ring-[#00A8C6] opacity-100' : 'opacity-50 hover:opacity-85'
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default CarouselSlider;
