import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowRight, ShieldCheck, Sparkles, Check, MapPin } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { EASE_OUT_EXPO } from '../lib/motion';

/**
 * Editorial Grounding Footer
 * Rich roasted espresso canvas (#151311) creating an architectural contrast against the dune linen page.
 * Elevated with delicate hairline borders, velvet maroon drop input, and city presence pills.
 */
export const Footer = ({ onViewChange, home: onHome = false, consumer = false, flushTop = false }) => {
  const home = onHome || consumer;
  const [dropEmail, setDropEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!dropEmail || !dropEmail.includes('@')) return;
    setSubscribed(true);
    setTimeout(() => {
      setDropEmail('');
      setSubscribed(false);
    }, 4000);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return (
    <footer
      className={`${home ? "we-footer" : ""} relative bg-[#151311] text-[#A8A29E] pt-16 pb-0 overflow-hidden border-t border-[#292420] ${
        flushTop ? 'mt-0' : 'mt-24'
      }`}
    >
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 relative z-10">
        {/* Main Grid: Brand + Navigation + Weekly Drop Invite */}
        <div className={`we-columns grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 ${home ? 'mb-8' : 'mb-14'}`}>
          {/* Column 1: Brand & Manifesto (5 cols on lg) */}
          <div className="md:col-span-5 space-y-4">
            <button type="button" aria-label="Weekend home" onClick={() => onHome ? scrollToTop() : onViewChange('landing')} className="cursor-pointer inline-block text-left">
              <BrandLogo variant="light" size={home ? "md" : "sm"} showSubtitle={!home} />
            </button>

            <p className="text-xs sm:text-sm text-[#8F8A84] leading-relaxed max-w-sm">
              {home ? "Small-group experiences in Pune and Mumbai. Come solo or bring a friend." : "Weekend is an antidote to routine workweeks and passive screens. We curate intimate outdoor sports, craft ateliers, cupping labs, and tabletop socials led by passionate locals."}
            </p>

            {!home && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1F1A17] border border-[#302824] text-[11px] font-semibold text-[#F8FAFC]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4]" />
              <span>Small-Group Cohorts • Vetted Local Hosts</span>
            </div>)}
          </div>

          {/* Column 2: Explore (2 cols) */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
              Explore
            </h4>
            {home ? (
              <ul>
                <li><button onClick={() => onViewChange('discover')}>Experiences</button></li>
                <li><button onClick={() => onViewChange('community')}>Community</button></li>
                <li><button onClick={() => onViewChange('passes')}>My Passes</button></li>
              </ul>
            ) : <ul className="space-y-2.5 text-xs text-[#8F8A84]">
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('discover')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Board Games & Socials
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('discover')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Sunrise Bouldering
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('discover')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Terracotta Pottery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('discover')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Pashan Lake Birding
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('discover')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Heritage Misal Crawls
                </button>
              </li>
            </ul>}
          </div>

          {/* Column 3: Hosting (2 cols) */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
              Host
            </h4>
            <ul className={home ? '' : 'space-y-2.5 text-xs text-[#8F8A84]'}>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('dashboard')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Host Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onViewChange('create-experience')}
                  className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left"
                >
                  Publish Experience
                </button>
              </li>
              {consumer ? <li><button onClick={() => onViewChange('host-signup')}>Become a host</button></li> : home ? <li><a href="#weekend-host">Become a host</a></li> : (
                <li>
                  <button type="button" onClick={() => onViewChange('dashboard')}
                    className="hover:text-white hover:translate-x-0.5 transition-all duration-150 inline-block text-left">
                    Cohort Check-In
                  </button>
                </li>
              )}
            </ul>
          </div>

          {consumer ? (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Account</h4>
              <ul>
                <li><button onClick={() => onViewChange('profile')}>My profile</button></li>
                <li><button onClick={() => onViewChange('profile', 'circle')}>My Circle</button></li>
                <li><button onClick={() => onViewChange('profile', 'settings')}>Login &amp; security</button></li>
              </ul>
            </div>
          ) : home ? (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">First time here?</h4>
              <ul>
                <li><a href="#we-solo-title">Coming solo</a></li>
                <li><a href="#weekend-game">Play pool to pick a plan</a></li>
                <li><a href="#weekend-clubs">Find a local club</a></li>
              </ul>
            </div>
          ) : (
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#06B6D4]" />
              The Thursday Drop
            </h4>
            <p className="text-xs text-[#8F8A84] leading-relaxed">
              New small-group experiences added weekly in Pune &amp; Mumbai. Never spam.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2 pt-1">
              <div className="relative">
                <input
                  id="footer-drop-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={dropEmail}
                  onChange={(e) => setDropEmail(e.target.value)}
                  aria-label="Email address"
                  placeholder="Your email address"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1E1A17] border border-[#332C26] text-xs text-[#F8FAFC] placeholder-[#665F58] focus:border-[#06B6D4] focus:outline-none focus:ring-1 focus:ring-[#06B6D4] transition-all duration-150"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  disabled={subscribed}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-white text-xs font-bold transition-all duration-150 flex items-center gap-1 shadow-xs"
                >
                  {subscribed ? <Check className="w-3.5 h-3.5 text-[#F8FAFC]" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
              {subscribed && (
                <span className="text-[11px] font-semibold text-[#F8FAFC] block animate-fadeIn">
                  You’re on this week’s drop list!
                </span>
              )}
            </form>
          </div>
          )}
        </div>

        {/* City Hubs Strip */}
        <div className="py-4 border-t border-[#24201D] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#6B655F] text-[11px] font-semibold uppercase tracking-wider">
              {home ? 'Cities' : 'Active Hubs:'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1E1A17] border border-[#2E2823] text-xs font-semibold text-[#F8FAFC]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4]" />
              Pune
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1E1A17] border border-[#2E2823] text-xs font-medium text-[#FAF9F6]/80">
              Mumbai
            </span>
          </div>

          {/* Smooth Scroll To Top Pill */}
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1A17] hover:bg-[#28221E] border border-[#2E2823] hover:border-[#3D352F] text-xs font-semibold text-[#8F8A84] hover:text-[#F8FAFC] transition-all duration-150 shadow-2xs"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3 h-3 text-[#06B6D4]" />
          </button>
        </div>

        {/* Bottom Legal Copyright */}
        <div className="pt-6 border-t border-[#201D1A] flex flex-col sm:flex-row items-center justify-between text-xs text-[#6B655F] gap-3">
          {home ? <p>© {new Date().getFullYear()} weekend.</p> : <>
          <p>© 2026 Weekend Technologies Inc. Designed with precision for craft urban hobbies.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="hover:text-[#A8A29E] cursor-pointer transition-colors duration-150">Terms</span>
            <span>•</span>
            <span className="hover:text-[#A8A29E] cursor-pointer transition-colors duration-150">Privacy Policy</span>
            <span>•</span>
            <span className="hover:text-[#A8A29E] cursor-pointer transition-colors duration-150">Zero-Scalp Fair Pass Guarantee</span>
          </div>
          </>}
        </div>
      </div>

      {/* Discord-inspired Giant Colorful Cursive Brand Wordmark */}
      <motion.div
        initial={home ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
        aria-hidden="true"
        className={`w-full max-w-[1800px] mx-auto px-3 sm:px-6 lg:px-10 select-none overflow-hidden ${
          home ? 'pt-3 sm:pt-5 pb-5 sm:pb-8' : 'pt-8 sm:pt-12'
        }`}
      >
        <div
          className={`font-cursive normal-case text-center tracking-[-0.02em] flex items-center justify-center ${
            home
              ? 'leading-[1.08] text-[clamp(4.4rem,16vw,15.5rem)]'
              : 'leading-[0.88] text-[clamp(4.8rem,19vw,19rem)] translate-y-[0.06em]'
          }`}
        >
          {home ? <span className="we-signature">Weekend<span>.</span></span> : <>
          <span className="text-[#06B6D4]">W</span>
          <span className="text-[#F7E7C8]">e</span>
          <span className="text-[#F97316]">e</span>
          <span className="text-[#38BDF8]">k</span>
          <span className="text-[#FBBF24]">e</span>
          <span className="text-[#34D399]">n</span>
          <span className="text-[#FB7185]">d</span>
          </>}
        </div>
      </motion.div>
    </footer>
  );
};
