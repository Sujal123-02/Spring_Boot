import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, ShieldCheck, Users, Award, Star, Sparkles, MapPin, Coffee, Compass } from 'lucide-react';
import { motion, useInView, useMotionValue, useTransform, animate } from 'framer-motion';
import { SearchBar } from '../components/SearchBar';
import { CategoryBar } from '../components/CategoryBar';
import { ExperienceCard } from '../components/ExperienceCard';
import { Button } from '../components/Button';
import { ShimmerButton } from '../components/watermelon/ShimmerButton';
import { EXPERIENCES } from '../data/mockData';
import { staggerContainer, staggerItem, EASE_OUT_EXPO } from '../lib/motion';

/** Animated count-up number using Framer Motion */
function CountUp({ to, duration = 1.4, decimals = 0, prefix = '', suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState('0');

  useEffect(() => {
    if (!inView) return;
    const controls = animate(motionVal, to, {
      duration,
      ease: [0.33, 1, 0.68, 1],
      onUpdate: (v) => setDisplay(decimals > 0 ? v.toFixed(decimals) : Math.round(v).toString()),
    });
    return controls.stop;
  }, [inView, to, duration, decimals, motionVal]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}{display}{suffix}
    </span>
  );
}

export const LandingPage = ({ onSelectExperience, onViewChange, experiences = EXPERIENCES }) => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredExperiences = selectedCategory === 'all'
    ? experiences
    : experiences.filter((exp) => exp.category === selectedCategory);

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* HERO SECTION — Dribbble-Grade Atmospheric Composition */}
      <section className="relative pt-10 sm:pt-16 pb-12 sm:pb-16 overflow-hidden">
        {/* Left Floating Experience Capsule (Dribbble-Style Hero Framing with Interactive Hover Lift) */}
        {experiences[0] && (
          <div className="hidden xl:block absolute left-3 2xl:left-10 top-16 z-20 select-none hero-float-left">
            <div
              onClick={() => onSelectExperience(experiences[0])}
              className="w-60 p-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#E2E8F0] shadow-[0_12px_32px_rgba(26,25,23,0.08)] hover:shadow-[0_24px_48px_rgba(28,25,23,0.18)] hover:border-[#06B6D4]/50 transition-all duration-300 ease-out cursor-pointer hover:scale-105 hover:-translate-y-2 group"
            >
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden mb-2 bg-[#F1F5F9]">
                <img
                  src={experiences[0].images[0]}
                  alt={experiences[0].title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
                <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-semibold text-white">
                  Sat • 06:30 AM
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block group-hover:text-[#06B6D4] transition-colors">
                  {experiences[0].categoryLabel}
                </span>
                <h4 className="font-bold text-xs text-[#0F172A] line-clamp-1 leading-snug group-hover:text-[#06B6D4] transition-colors">
                  {experiences[0].title}
                </h4>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#F1F5F9] text-[#64748B]">
                  <span>Pune Local</span>
                  <span className="font-bold text-[#0F172A]">₹{experiences[0].price}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Floating Experience Capsule (Dribbble-Style Hero Framing with Interactive Hover Lift) */}
        {experiences[2] && (
          <div className="hidden xl:block absolute right-3 2xl:right-10 top-24 z-20 select-none hero-float-right">
            <div
              onClick={() => onSelectExperience(experiences[2])}
              className="w-60 p-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#E2E8F0] shadow-[0_12px_32px_rgba(26,25,23,0.08)] hover:shadow-[0_24px_48px_rgba(28,25,23,0.18)] hover:border-[#06B6D4]/50 transition-all duration-300 ease-out cursor-pointer hover:scale-105 hover:-translate-y-2 group"
            >
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden mb-2 bg-[#F1F5F9]">
                <img
                  src={experiences[2].images[0]}
                  alt={experiences[2].title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-bold text-white flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-[#D97706] text-[#D97706]" />
                  ★ 4.98
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#F97316] block block group-hover:text-[#EA580C] transition-colors">
                  {experiences[2].categoryLabel}
                </span>
                <h4 className="font-bold text-xs text-[#0F172A] line-clamp-1 leading-snug group-hover:text-[#06B6D4] transition-colors">
                  {experiences[2].title}
                </h4>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#F1F5F9] text-[#64748B]">
                  <span>Artisan Cohort</span>
                  <span className="font-bold text-[#0F172A]">₹{experiences[2].price}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-5 sm:space-y-6">

            {/* Live Status Pill with Mini Host Avatar Stack */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05, ease: EASE_OUT_EXPO }}
              className="flex justify-center"
            >
              <div className="inline-flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E2E8F0] shadow-xs text-xs font-semibold text-[#0F172A] hover:border-[#06B6D4]/50 transition-colors duration-150">
                <div className="flex -space-x-2 items-center">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80"
                    alt="Host"
                    className="w-5 h-5 rounded-full border-2 border-white object-cover"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80"
                    alt="Host"
                    className="w-5 h-5 rounded-full border-2 border-white object-cover"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
                    alt="Host"
                    className="w-5 h-5 rounded-full border-2 border-white object-cover"
                  />
                </div>
                <span className="text-[#0F172A]">Pune & Mumbai</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[11px] font-bold text-[#EA580C]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F97316] animate-pulse"></span>
                  6 hangouts this weekend
                </span>
              </div>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: EASE_OUT_EXPO }}
              className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#1E293B] tracking-[-0.03em] leading-[1.12]"
            >
              Break the routine.<br />
              <span className="text-[#06B6D4]">Make real weekend memories.</span>
            </motion.h1>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, ease: EASE_OUT_EXPO }}
              className="text-sm sm:text-lg text-[#475569] max-w-2xl mx-auto leading-relaxed"
            >
              Skip crowded malls and endless scrolling. Join warm, small-group board game nights, sunrise treks, pour-over coffee labs, and pottery socials led by friendly locals.
            </motion.p>

            {/* Universal Search Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: EASE_OUT_EXPO }}
              className="pt-3 sm:pt-4 flex justify-center"
            >
              <SearchBar onSearch={() => onViewChange('discover')} />
            </motion.div>

            {/* Trust Metrics Ribbon with Watermelon CountUp */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: EASE_OUT_EXPO }}
              className="pt-4 sm:pt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-[#64748B] font-medium"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                <span className="font-bold text-[#0F172A]"><CountUp to={100} suffix="%" /></span> Vetted Local Hosts
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#06B6D4]" />
                Capped Groups (Max <span className="font-bold text-[#0F172A]"><CountUp to={12} /></span> Guests)
              </span>
              <span className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#D97706]" />
                <span className="font-bold text-[#0F172A]"><CountUp to={4.95} decimals={2} /></span> Avg Guest Score
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CATEGORY BAR — Clean Sticky Positioning */}
      <section className="relative z-20">
        <CategoryBar
          selectedCategory={selectedCategory}
          onSelectCategory={(id) => setSelectedCategory(id)}
        />
      </section>

      {/* TRENDING EXPERIENCES SECTION */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 gap-4"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[11px] font-bold uppercase tracking-wider text-[#EA580C] mb-2">
              <Sparkles className="w-3 h-3" /> Popular This Weekend
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E293B] tracking-tight">
              Trending for this Saturday & Sunday
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              {selectedCategory === 'all'
                ? 'Top-rated experiences with verified local hosts in Pune.'
                : `Showing top ${filteredExperiences.length} curated sessions in this category.`}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewChange('discover')}
            className="text-[#0F172A] hover:text-[#475569] font-semibold"
          >
            Explore all 34 activities <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>

        {/* Experience Cards Grid with Fluid Staggered Scroll-Reveal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {filteredExperiences.length > 0 ? (
            filteredExperiences.slice(0, 6).map((exp, idx) => (
              <motion.div
                key={exp.id}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.55,
                  delay: (idx % 3) * 0.1,
                  ease: EASE_OUT_EXPO
                }}
                className="h-full flex flex-col"
              >
                <ExperienceCard
                  experience={exp}
                  onSelect={onSelectExperience}
                />
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-[#E2E8F0] space-y-3">
              <p className="text-sm font-semibold text-[#0F172A]">No sessions scheduled for this category yet</p>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-bold text-[#06B6D4] hover:underline"
              >
                View all activities
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CURATED EDITORIAL COLLECTION - High-Craft Magazine Spotlight */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
          className="rounded-3xl bg-[#F8FAFC]/95 backdrop-blur-md border border-[#E2E8F0] shadow-[0_8px_32px_rgba(28,25,23,0.06)] p-6 sm:p-10 lg:p-12 overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Rich Editorial Storytelling */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F97316] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                  <Sparkles className="w-3 h-3 text-white" />
                  Featured Hangout
                </span>
                <span className="text-xs font-bold text-[#64748B]">
                  Outdoor Adventure • ★ 4.96 (42 verified reviews)
                </span>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-2xl sm:text-4xl font-black text-[#0F172A] tracking-tight leading-tight">
                  Sunrise Bouldering & Araku Chemex Pour-Over Lab
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  Scale the Sahyadri volcanic rock formations at dawn with expert spotters, then hand-grind single-estate Araku beans under a 100-year-old banyan tree. No climbing experience needed.
                </p>
              </div>

              {/* Curated Inclusions - Professional Vector Badges (No raw emojis) */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] font-semibold text-[#0F172A] shadow-2xs">
                  <Compass className="w-3.5 h-3.5 text-[#06B6D4]" />
                  Shoes & Crash Pads Included
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] font-semibold text-[#0F172A] shadow-2xs">
                  <Coffee className="w-3.5 h-3.5 text-[#B45309]" />
                  Chemex Brew Lab & Warm Poha
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] font-semibold text-[#0F172A] shadow-2xs">
                  <Users className="w-3.5 h-3.5 text-[#10B981]" />
                  Small Cohort (Max 10)
                </span>
              </div>

              {/* Host Attribution */}
              <div className="flex items-center gap-3 pt-1 border-t border-[#EDE7DB]">
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
                  alt="Anand Kulkarni"
                  className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0] shadow-2xs"
                />
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">Led by Anand Kulkarni</div>
                  <div className="text-[11px] text-[#64748B]">Certified Mountaineer & Q-Grader • 88 Cohorts Hosted</div>
                </div>
              </div>

              {/* CTA Action Bar - Clean High-Craft Velvet Maroon & Beach Style */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <ShimmerButton
                  variant="primary"
                  size="md"
                  onClick={() => onSelectExperience(EXPERIENCES.find(e => e.id === 'exp-1') || EXPERIENCES[0])}
                  className="shadow-sm font-bold text-xs sm:text-sm"
                >
                  View Experience & Book — ₹799
                </ShimmerButton>

                {/* Verified Cohort Capacity Pill */}
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#FED7AA] text-xs font-semibold text-[#1E293B] shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#F97316] animate-pulse"></span>
                  <span className="font-bold text-[#1E293B]">8 of 10 Going</span>
                  <span className="text-[#CBD5E1]">•</span>
                  <span className="text-[#EA580C] text-[11px] font-bold">Only 2 spots left!</span>
                </div>
              </div>
            </div>

            {/* Right Column: Framed Photo Showcase — Perfectly Contained & Proportional */}
            <div className="lg:col-span-5 w-full min-w-0">
              <div className="relative rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-md group aspect-[16/11] w-full min-w-0 bg-[#0F172A]">
                <img
                  src="https://images.unsplash.com/photo-1522163182402-834f871fd851?auto=format&fit=crop&w=1000&q=80"
                  alt="Climber on rock at sunrise"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

                {/* Floating Overlay Badge: Date & Time - Safely Inset */}
                <div className="absolute top-3.5 left-3.5 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/40 shadow-sm text-[11px] font-bold text-[#0F172A]">
                  Saturday • 06:30 AM
                </div>

                {/* Bottom Bar: Safely Inset Frosted Glass Strip */}
                <div className="absolute bottom-3 left-3 right-3 p-2.5 sm:p-3 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-between text-white shadow-sm min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold truncate min-w-0 pr-2">
                    <MapPin className="w-3.5 h-3.5 text-[#E8A5AF] shrink-0" />
                    <span className="truncate">ARAI Hills Trailhead, Pune</span>
                  </div>
                  <span className="text-xs font-black text-white shrink-0 whitespace-nowrap">
                    ₹799 <span className="font-normal text-[10px] text-white/80">/ pass</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* COMMUNITY HOST SHOWCASE */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="text-center max-w-2xl mx-auto mb-12 space-y-2"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
            Verified Community
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Led by passionate masters, not tour guides
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Every Weekend host is vetted for safety, deep craft passion, and hospitality.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer(0.12)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          {EXPERIENCES.slice(0, 3).map((exp) => (
            <motion.div
              key={exp.host.id}
              variants={staggerItem}
              className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs hover:border-[#06B6D4]/30 hover:shadow-md transition-all duration-300 space-y-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={exp.host.avatar}
                  alt={exp.host.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[#E2E8F0]"
                />
                <div>
                  <h4 className="font-bold text-sm text-[#0F172A]">{exp.host.name}</h4>
                  <p className="text-xs text-[#64748B]">{exp.host.title}</p>
                </div>
              </div>
              <p className="text-xs text-[#666257] leading-relaxed italic">
                "{exp.host.bio}"
              </p>
              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
                <span className="font-semibold text-[#0F172A]">{exp.host.experiencesHosted} Hosted</span>
                <span className="flex items-center gap-1 text-[#D97706] font-semibold">
                  <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                  {exp.rating}
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>
    </div>
  );
};

