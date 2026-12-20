import React from 'react';
import { ArrowRight, ShieldCheck, Users, Sparkles, Compass, CheckCircle2, Flame } from 'lucide-react';
import { motion } from 'framer-motion';
import { EXPERIENCES } from '../data/mockData';
import { EASE_OUT_EXPO } from '../lib/motion';
import { MagneticButton } from '../components/MagneticButton';

const MASK_REVEAL = {
  initial: { clipPath: 'inset(14% 0% 0% 0% round 28px)', opacity: 0, y: 20 },
  whileInView: { clipPath: 'inset(0% 0% 0% 0% round 28px)', opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
};

const MARQUEE_ROW_ONE = [
  {
    expId: 'exp-1',
    title: 'Sunrise Bouldering',
    tag: 'Sat · 06:30 AM · ARAI Hills',
    image: 'https://images.unsplash.com/photo-1658262433636-29f7e64ab144?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-bg',
    title: 'KP Board Game Social',
    tag: 'Sat · 06:00 PM · Koregaon Park',
    image: 'https://images.unsplash.com/photo-1585038021831-8afd9f9ab27f?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-3',
    title: 'Terracotta Pottery',
    tag: 'Sun · 10:30 AM · Aundh Studio',
    image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-4',
    title: 'Mulshi Kayak & Jam',
    tag: 'Sun · 04:00 PM · Mulshi Lake',
    image: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=900&q=80',
  },
];

const MARQUEE_ROW_TWO = [
  {
    expId: 'exp-5',
    title: 'Baner Sunset Pickleball',
    tag: 'Sat · 05:00 PM · Baner Courts',
    image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-2',
    title: 'Pashan Birding',
    tag: 'Sun · 06:15 AM · Pashan Lake',
    image: 'https://images.unsplash.com/photo-1764820062431-4c9221ea8c4e?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-6',
    title: 'Pour-Over & Heritage Walk',
    tag: 'Sat · 07:30 AM · Kasba Peth',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
  },
  {
    expId: 'exp-1',
    title: 'Local Supper & Story Circle',
    tag: 'Sun · 07:00 PM · Bandra West',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Pick your vibe',
    copy: 'Browse curated Saturday & Sunday cohorts in Pune & Mumbai—from pottery studios to sunrise bouldering.',
  },
  {
    num: '02',
    title: 'Grab a pass',
    copy: 'Zero-scalp fair pricing, capped at 8–14 guests so every circle stays warm and personal.',
  },
  {
    num: '03',
    title: 'Show up solo or with friends',
    copy: 'Hosts break the ice in the first 5 minutes so you belong from the moment you arrive.',
  },
];

const EXPERIENCE_PILLARS = [
  {
    tag: '8–12 Guests · Icebreaker-Led',
    category: 'Neighborhood Tables',
    categoryId: 'boardgames',
    title: 'Board Games & Socials',
    copy: 'Strategy games, supper tables, and evening mixers set inside neighborhood cafés so conversation flows naturally.',
    image: 'https://images.unsplash.com/photo-1585038021831-8afd9f9ab27f?auto=format&fit=crop&w=900&q=80',
  },
  {
    tag: '8–14 Guests · Gear Provided',
    category: 'Outdoors & Courts',
    categoryId: 'outdoors',
    title: 'Sunrise Trails & Sports',
    copy: 'Early morning ridge climbs, beginner pickleball rallies, and lake paddles led by local outdoor enthusiasts.',
    image: 'https://images.unsplash.com/photo-1658262433636-29f7e64ab144?auto=format&fit=crop&w=900&q=80',
  },
  {
    tag: '8–10 Guests · Beginner Friendly',
    category: 'Tactile Workshops',
    categoryId: 'crafts',
    title: 'Slow Craft & Coffee Labs',
    copy: 'Unhurried wheel pottery mornings and small-batch pour-over tasting flights designed for learning with your hands.',
    image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=900&q=80',
  },
];

export const LandingPage = ({ onSelectExperience, onSelectCategory, onViewChange, experiences = EXPERIENCES }) => {
  const resolveExperience = (expId, fallbackIdx = 0) =>
    experiences.find((item) => item.id === expId) || experiences[fallbackIdx] || EXPERIENCES[0];

  const renderMarqueeCard = (card, keyPrefix, idx) => {
    const targetExp = resolveExperience(card.expId, idx);
    return (
      <button
        key={`${keyPrefix}-${idx}`}
        type="button"
        onClick={() => onSelectExperience?.(targetExp)}
        className="group/card relative w-[290px] sm:w-[330px] lg:w-[360px] shrink-0 aspect-[16/10] rounded-2xl overflow-hidden ring-1 ring-[#1A1816]/10 bg-[#1A1816] text-left focus:outline-none"
      >
        <img
          src={card.image}
          alt={card.title}
          loading="eager"
          className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500 ease-out"
        />
        {/* Bottom-only scrim so faces stay bright while title pops at full contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/80 via-black/35 to-transparent"
        />
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <span className="block text-[11px] font-medium uppercase tracking-wider text-white/85 truncate">
              {card.tag}
            </span>
            <span className="block font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate">
              {card.title}
            </span>
          </div>
          <span className="w-8 h-8 rounded-full bg-[#1A1816]/75 border border-white/25 text-white flex items-center justify-center shrink-0 group-hover/card:bg-[#0891B2] group-hover/card:border-[#0891B2] transition-colors duration-200">
            <ArrowRight className="w-4 h-4 group-hover/card:translate-x-0.5 transition-transform duration-150" />
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* ===================================================================== */}
      {/* SECTION 1: WARM PRINT-EDITORIAL HERO (#F7E7C8) + FULL-BLEED MARQUEE   */}
      {/* ===================================================================== */}
      <section className="relative bg-[#F7E7C8] border-b border-[#1A1816]/10 min-h-[calc(100svh-68px)] flex flex-col justify-between pt-4 md:pt-6 pb-5 overflow-hidden">
        {/* Warm Orange Ambient Sunset Lighting (Landing Test) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-[560px] h-[560px] rounded-full bg-[#F97316]/35 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 -left-28 w-[440px] h-[440px] rounded-full bg-[#FB923C]/30 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 w-[520px] h-[240px] rounded-full bg-[#F97316]/20 blur-[100px]"
        />
        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12">
          {/* Top Half: Wide 7 / 5 12-Col Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
            {/* Left Column (7 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7"
            >
              {/* Clean Unboxed Editorial Eyebrow (No Square Marker) */}
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C564E]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0891B2] shrink-0" />
                <span>THIS SATURDAY &amp; SUNDAY · PUNE &amp; MUMBAI</span>
              </div>

              <h1 className="mt-3.5 font-hero-display text-[clamp(3.3rem,5.7vw,5.65rem)] tracking-[-0.04em] leading-[0.95] text-[#1A1816]">
                Real weekends
                <br />
                with real people,
                <br />
                <span className="text-[#0891B2]">every Sat &amp; Sun.</span>
              </h1>
            </motion.div>

            {/* Right Column (5 cols — bottom-aligned to headline baseline) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5 flex flex-col justify-end space-y-6"
            >
              <p className="text-[18px] lg:text-[19px] font-medium leading-[1.4] text-[#1A1816] max-w-lg">
                Small-group board game nights, sunrise bouldering, pottery socials, and pour-over coffee labs hosted by vetted locals.
              </p>

              <MagneticButton
                type="button"
                wrapperClassName="w-full max-w-[390px]"
                onClick={() => onViewChange?.('discover')}
                className="group relative w-full h-[68px] lg:h-[74px] rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white flex items-center justify-between pl-8 pr-2.5 transition-colors transition-shadow duration-200 cursor-pointer shadow-[0_14px_38px_-6px_rgba(249,115,22,0.45)] hover:shadow-[0_18px_44px_-4px_rgba(249,115,22,0.65)]"
              >
                <span className="text-[18px] font-semibold">Explore this weekend</span>
                <span className="w-[52px] h-[52px] lg:w-[56px] lg:h-[56px] rounded-full bg-[#F97316] text-white flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(249,115,22,0.55)]">
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform duration-200" />
                </span>
              </MagneticButton>
            </motion.div>
          </div>
        </div>

        {/* Bottom Half: Tightly Pulled-Up Edge-to-Edge Dual-Row Visual Marquee */}
        <div className="w-full overflow-hidden space-y-3.5 mt-8 md:mt-10">
          <div className="marquee-row w-full overflow-hidden">
            <div className="marquee-track-left gap-4">
              {MARQUEE_ROW_ONE.map((card, i) => renderMarqueeCard(card, 'r1-a', i))}
              {MARQUEE_ROW_ONE.map((card, i) => renderMarqueeCard(card, 'r1-b', i))}
            </div>
          </div>

          <div className="marquee-row w-full overflow-hidden">
            <div className="marquee-track-right gap-4">
              {MARQUEE_ROW_TWO.map((card, i) => renderMarqueeCard(card, 'r2-a', i))}
              {MARQUEE_ROW_TWO.map((card, i) => renderMarqueeCard(card, 'r2-b', i))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: DAY-1 PROMISE STRIP                                        */}
      {/* ===================================================================== */}
      <section className="bg-[#FAF9F6] border-b border-[#E5DDD0]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 py-5 sm:py-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5C564E] shrink-0">
              Our Promise
            </span>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-sm font-bold text-[#1A1816]">
              <span className="inline-flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#F97316]" />
                Pune &amp; Mumbai
              </span>
              <span className="text-[#1A1816]/20 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-[#F97316]" />
                Small Groups (8–14)
              </span>
              <span className="text-[#1A1816]/20 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#F97316]" />
                Vetted Local Hosts
              </span>
              <span className="text-[#1A1816]/20 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F97316]" />
                Zero-Scalp Fair Pricing
              </span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: THE WEEKEND STANDARD — WARM EDITORIAL 12-COL BENTO GRID    */}
      {/* ===================================================================== */}
      <section className="bg-[#FAF9F6] py-12 md:py-16">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5C564E]">
                Why Weekend
              </span>
              <h2 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
                The Weekend Standard<span className="text-[#0891B2]">.</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onViewChange?.('discover')}
              className="self-start sm:self-auto inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors duration-200 group"
            >
              <span>Browse Discover</span>
              <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform duration-150" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Card 01: Full-Bleed Sunlit Photo Feature (6 cols) */}
            <motion.div
              {...MASK_REVEAL}
              transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 min-h-[380px] lg:min-h-[420px] rounded-[28px] overflow-hidden relative group bg-[#1A1816] hover:-translate-y-1 transition-transform duration-300"
            >
              <img
                src="https://images.unsplash.com/photo-1585038021831-8afd9f9ab27f?auto=format&fit=crop&w=1200&q=80"
                alt="Solo guests connecting over a neighborhood board game table"
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#1A1816]/85 via-[#1A1816]/40 to-transparent"
              />

              {/* Subtle Translucent Dark-Charcoal Eyebrow Pill (Zero Cyan Dot) */}
              <div className="absolute top-5 left-5">
                <span className="inline-block px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur-sm text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                  01 / Built for Solo Arrivals
                </span>
              </div>

              {/* Bottom-Left Narrative & Calm Matching Chips */}
              <div className="absolute bottom-6 left-6 right-6 space-y-3">
                <h3 className="font-hero-display text-2xl sm:text-3xl text-white lg:whitespace-nowrap">
                  Solo-Friendly by Design
                </h3>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-lg">
                  Showing up alone feels natural, with host-led icebreakers in the first 5 minutes.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="px-3.5 py-1 rounded-full bg-white/90 text-xs font-semibold text-[#1A1816]">
                    Pull up solo
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-white/90 text-xs font-semibold text-[#1A1816]">
                    Zero cliques
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-white/90 text-xs font-semibold text-[#1A1816]">
                    No small talk
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Right Column (6 cols — Two Warm Magazine-Style Cards) */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              {/* Card 02: Clean Tactile Warm White Paper Card */}
              <motion.div
                {...MASK_REVEAL}
                transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
                className="bg-white rounded-[28px] p-7 lg:p-8 flex-1 flex flex-col justify-between gap-6 hover:-translate-y-1 transition-transform duration-300"
              >
                <div className="space-y-2.5">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E]">
                    02 / Capped Cohort Sizes
                  </span>
                  <h3 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] lg:whitespace-nowrap">
                    Small Circles (8–14)
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C564E] leading-relaxed max-w-md">
                    Strictly capped so every hangout stays warm, personal, and easy to join.
                  </p>
                </div>

                {/* Editorial Typographic Visual */}
                <div className="pt-4 border-t border-[#E5DDD0] flex items-baseline gap-3">
                  <span className="font-hero-display text-4xl sm:text-5xl text-[#1A1816] leading-none">
                    8–14
                  </span>
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#5C564E]">
                    guests max per cohort
                  </span>
                </div>
              </motion.div>

              {/* Card 03: Warm Sand Card (#F7E7C8) with Orange Glow */}
              <motion.div
                {...MASK_REVEAL}
                transition={{ duration: 0.65, delay: 0.16, ease: EASE_OUT_EXPO }}
                className="relative overflow-hidden bg-[#F7E7C8] rounded-[28px] p-7 lg:p-8 flex-1 flex flex-col justify-between gap-6 hover:-translate-y-1 transition-transform duration-300 shadow-[0_12px_36px_-12px_rgba(249,115,22,0.28)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-[#F97316]/25 blur-[60px]"
                />
                <div className="space-y-2.5">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E]">
                    03 / Guaranteed Formats
                  </span>
                  <h3 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] lg:whitespace-nowrap">
                    No Flaky Plans
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C564E] leading-relaxed max-w-md">
                    Confirmed venues, vetted local hosts, and transparent passes. Just book and show up.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#1A1816]">
                    Confirmed Venues
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#1A1816]">
                    Vetted Hosts
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#1A1816]">
                    Transparent Passes
                  </span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: THREE STEPS AWAY FROM A BETTER WEEKEND — #FAF9F6           */}
      {/* ===================================================================== */}
      <section className="bg-[#FAF9F6] py-12 md:py-16 border-t border-[#E5DDD0]">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.14em] text-[#5C564E]">
              How Weekend Works
            </span>
            <h2 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
              Three steps away from a better weekend<span className="text-[#0891B2]">.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((step, idx) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                className={`rounded-[28px] p-7 lg:p-8 space-y-3 ${
                  idx === 1 ? 'bg-[#EFECE6]' : 'bg-white'
                }`}
              >
                <span className="font-hero-display block text-5xl sm:text-6xl text-[#1A1816]/20">
                  {step.num}
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                  {step.title}
                </h3>
                <p className="text-sm sm:text-base text-[#5C564E] leading-relaxed">
                  {step.copy}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4.5: WEEKEND ENERGY & MOTIVATION — ENTHUSIASM BLOCK           */}
      {/* ===================================================================== */}
      <section className="bg-[#FAF9F6] pb-12 md:pb-16">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12">
          <motion.div
            {...MASK_REVEAL}
            transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
            className="relative rounded-[32px] bg-[#1A1816] text-[#FAF9F6] px-7 sm:px-12 py-12 md:py-16 overflow-hidden shadow-[0_24px_60px_-16px_rgba(249,115,22,0.35)]"
          >
            {/* Glowing Orange Studio Lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-16 w-[440px] h-[440px] rounded-full bg-[#F97316]/35 blur-[110px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/4 w-[380px] h-[380px] rounded-full bg-[#FB923C]/25 blur-[100px]"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F97316]/15 border border-[#F97316]/40 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FB923C]">
                  <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Break the Weekday Loop</span>
                </div>

                <h2 className="font-hero-display text-3xl sm:text-5xl lg:text-[54px] text-white leading-[1.03]">
                  Your best stories won&apos;t happen in a{' '}
                  <span className="text-[#FB923C]">group chat.</span>
                </h2>

                <p className="text-sm sm:text-base text-[#C4BDB3] max-w-xl leading-relaxed">
                  Trade another Friday scroll for a Saturday morning you&apos;ll actually talk about on Monday—real tables, real trails, and people who showed up just like you.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5">
                {[
                  { title: 'Close the laptop. Meet the city.', sub: '52 weekends a year—make this one count.' },
                  { title: 'Arrive solo, leave with a crew.', sub: '70% of guests join alone and click in 5 minutes.' },
                  { title: 'One Saturday resets your whole month.', sub: 'Zero small talk, pure shared momentum.' },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.45, delay: i * 0.08, ease: EASE_OUT_EXPO }}
                    className="rounded-2xl bg-white/[0.06] border border-white/10 hover:border-[#F97316]/50 px-5 py-3.5 transition-colors duration-200"
                  >
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="text-xs text-[#C4BDB3] mt-0.5">{item.sub}</p>
                  </motion.div>
                ))}

                <div className="pt-1">
                  <MagneticButton
                    type="button"
                    onClick={() => onViewChange?.('discover')}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors duration-200 cursor-pointer shadow-[0_12px_32px_-4px_rgba(249,115,22,0.55)]"
                  >
                    <span>Claim your Saturday</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-150" />
                  </MagneticButton>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 5: FOUNDING HOSTS SPOTLIGHT (#1A1816 Warm Charcoal)           */}
      {/* ===================================================================== */}
      <section className="relative bg-[#1A1816] text-[#FAF9F6] py-14 md:py-20 overflow-hidden">
        {/* Warm Orange Ambient Lighting on Dark Charcoal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-[#F97316]/30 blur-[130px]"
        />
        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E7D3B8]">
                <Sparkles className="w-3.5 h-3.5 text-[#E7D3B8]" />
                <span>Become a Founding Host</span>
              </div>
              <h2 className="font-hero-display text-3xl sm:text-5xl text-[#FAF9F6]">
                Crafted by local enthusiasts, not tour guides<span className="text-[#0891B2]">.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#C4BDB3] max-w-xl leading-relaxed">
                Bring your craft, trail route, or board game table to small cohorts of curious locals across Pune &amp; Mumbai.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onViewChange?.('create-experience')}
              className="self-start lg:self-auto inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold transition-all duration-200 group shrink-0 shadow-[0_10px_30px_-4px_rgba(249,115,22,0.5)]"
            >
              <span>Become a Founding Host</span>
              <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform duration-150" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EXPERIENCE_PILLARS.map((pillar, idx) => (
                <motion.div
                  key={pillar.title}
                  {...MASK_REVEAL}
                  transition={{ duration: 0.65, delay: idx * 0.1, ease: EASE_OUT_EXPO }}
                  onClick={() =>
                    onSelectCategory
                      ? onSelectCategory(pillar.categoryId)
                      : onViewChange?.('discover')
                  }
                  className="group cursor-pointer rounded-[28px] bg-[#24211E] hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden flex flex-col"
                >
                <div className="p-2.5 pb-0">
                  <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#1A1816]">
                    <img
                      src={pillar.image}
                      alt={pillar.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                    />
                    <span className="absolute bottom-3 left-3 text-[11px] font-semibold uppercase tracking-wider text-white/90">
                      {pillar.tag}
                    </span>
                  </div>
                </div>

                <div className="p-6 pt-5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#E7D3B8]">
                      {pillar.category}
                    </span>
                    <h3 className="font-display text-xl sm:text-[22px] font-extrabold text-[#FAF9F6] tracking-[-0.02em]">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="text-sm text-[#C4BDB3] leading-relaxed pt-1">
                    {pillar.copy}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 6: BOLD BRAND AQUA CLOSING BANNER (#00A8C6) ON #FAF9F6       */}
      {/* ===================================================================== */}
      <section className="bg-[#FAF9F6] py-12 md:py-16">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12">
          <motion.div
            {...MASK_REVEAL}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            className="bg-[#00A8C6] rounded-[32px] px-7 sm:px-12 py-14 md:py-20 relative overflow-hidden shadow-[0_24px_60px_-16px_rgba(249,115,22,0.3)]"
          >
            {/* Warm Orange Corner Glow on Aqua Banner */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -left-20 w-[380px] h-[380px] rounded-full bg-[#F97316]/35 blur-[100px]"
            />
            {/* Sculptural Oversized W Wave Ribbon SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 560 280"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="pointer-events-none select-none absolute -right-10 -bottom-10 w-[340px] sm:w-[480px] h-auto text-[#0090AA]"
            >
              <path
                d="M24 52C74 198 130 232 186 96C236 -20 294 220 350 108C402 10 464 204 532 68"
                stroke="currentColor"
                strokeWidth="56"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-10 max-w-2xl space-y-5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-white/85">
                EVERY SATURDAY &amp; SUNDAY
              </span>
              <h2 className="font-hero-display text-3xl sm:text-5xl lg:text-6xl text-white">
                Your weekend, upgraded.
                <span className="block text-[#F7E7C8] mt-1">New drops weekly.</span>
              </h2>
              <p className="text-base sm:text-lg text-white/90 max-w-lg">
                Small groups. Vetted hosts. Zero awkwardness.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                  Touch grass IRL
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                  Pull up solo
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                  Zero gatekeeping
                </span>
              </div>
              <div className="pt-2">
                <MagneticButton
                  type="button"
                  wrapperClassName="w-full max-w-[390px]"
                  onClick={() => onViewChange?.('discover')}
                  className="group w-full h-[68px] lg:h-[74px] rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white flex items-center justify-between pl-8 pr-2.5 transition-colors duration-200 cursor-pointer"
                >
                  <span className="text-[18px] font-semibold">Explore this weekend</span>
                  <span className="w-[52px] h-[52px] lg:w-[56px] lg:h-[56px] rounded-full bg-[#F7E7C8] text-[#1A1816] flex items-center justify-center shrink-0">
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform duration-200" />
                  </span>
                </MagneticButton>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
