import React, { useState } from 'react';
import {
  Clock, Users, MapPin, ShieldCheck, ArrowLeft,
  CheckCircle2, PackageCheck, Sparkles, Check, ArrowRight
} from 'lucide-react';
import { Stepper } from '../components/watermelon/Stepper';
import { CarouselSlider } from '../components/watermelon/CarouselSlider';
import { CalendarWidget } from '../components/watermelon/CalendarWidget';
import { SaveButton } from '../components/watermelon/SaveButton';

export const ExperienceDetailPage = ({ experience, onBack, onBookSession }) => {
  if (!experience) return null;

  const [selectedSession, setSelectedSession] = useState(
    experience.sessions && experience.sessions.length > 0 ? experience.sessions[0] : null
  );
  const [guestCount, setGuestCount] = useState(1);

  const maxSpots = selectedSession?.availableSpots || 6;
  const platformFeePerGuest = 49;
  const passSubtotal = experience.price * guestCount;
  const platformTotal = platformFeePerGuest * guestCount;
  const grandTotal = passSubtotal + platformTotal;

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" /> Back to experiences
        </button>

        <div className="flex items-center gap-2">
          <SaveButton />
        </div>
      </div>

      {/* Header & Title Section */}
      <div className="space-y-3 pb-2">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C564E]">
          <span className="font-bold uppercase tracking-wider text-[#00A8C6]">
            {experience.categoryLabel}
          </span>
          <span>•</span>
          <span className="font-medium text-[#1A1816]">
            {experience.difficulty}
          </span>
          <span>•</span>
          <span className="font-bold text-[#1A1816]">
            {experience.groupSize}
          </span>
          <span>•</span>
          <span className="font-medium text-[#5C564E]">
            {experience.duration}
          </span>
        </div>

        <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816]">
          {experience.title}
        </h1>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#5C564E]">
          <p className="flex items-center gap-1.5 font-semibold text-[#1A1816]">
            <MapPin className="w-4 h-4 text-[#00A8C6] shrink-0" />
            {experience.location.venueName}, {experience.location.city}
          </p>
          <span className="text-xs sm:text-sm text-[#5C564E]">
            {experience.tagline}
          </span>
        </div>
      </div>

      {/* Gallery Showcase */}
      <CarouselSlider images={experience.images} title={experience.title} />

      {/* TWO-COLUMN EDITORIAL LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Alternating Borderless White & Warm Stone Blocks */}
        <div className="lg:col-span-7 space-y-6">

          {/* 1. Meet Your Host (bg-white borderless rounded-[28px]) */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-white space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={experience.host.avatar}
                  alt={experience.host.name}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover"
                />
                <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#00A8C6] text-white flex items-center justify-center ring-2 ring-white">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block w-full">
                    Meet Your Host
                  </span>
                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1A1816]">
                    Hosted by {experience.host.name}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
                    Vetted Host
                  </span>
                </div>
                <p className="text-xs text-[#5C564E]">{experience.host.title} • {experience.location.city} host community</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed italic pt-3 border-t border-[#EFECE6]">
              "{experience.host.bio}"
            </p>
          </div>

          {/* 2. Solo-Friendly Guarantee (bg-[#EFECE6] borderless rounded-[28px]) */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-[#EFECE6] flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-white text-[#1A1816] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#00A8C6]" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] block">
                Solo-Friendly Guarantee
              </span>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1A1816]">
                Coming alone? You’ll feel right at home in the first 5 minutes.
              </h3>
              <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                Most attendees arrive solo. Your host greets everyone personally and leads an easy, zero-awkwardness icebreaker before things kick off.
              </p>
            </div>
          </div>

          {/* 3. Session Highlights (bg-white borderless rounded-[28px]) */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-white space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C564E]">
              Session Highlights
            </h3>

            <div className="divide-y divide-[#EFECE6]">
              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    {experience.duration} total duration
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Paced intentionally with welcome refreshments, guided activities, and social breaks.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    Small group ({experience.groupSize})
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Capped for genuine table interaction and personalized guidance from hosts.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    Everything provided
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    Gear, materials, tastings, and table accessories are covered in your pass.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#1A1816] shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#1A1816]">
                    {experience.difficulty}
                  </h4>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    No prior background required. Hosts guide every step so beginners feel welcome.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4. What to Expect (bg-[#EFECE6] borderless rounded-[28px]) */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-[#EFECE6] space-y-3">
            <h3 className="font-display text-xl font-extrabold text-[#1A1816] tracking-tight">
              What to expect
            </h3>
            <div className="text-xs sm:text-sm text-[#5C564E] leading-relaxed space-y-3 whitespace-pre-line">
              {experience.description}
            </div>
          </div>

          {/* 5. Curated Itinerary (bg-white borderless rounded-[28px]) */}
          {experience.itinerary && experience.itinerary.length > 0 && (
            <div className="bg-white p-6 sm:p-7 rounded-[28px] space-y-4">
              <h3 className="font-display text-xl font-extrabold text-[#1A1816] tracking-tight">
                Activity Itinerary
              </h3>
              <div className="space-y-4">
                {experience.itinerary.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-4 text-xs sm:text-sm">
                    <span className="font-mono font-bold text-[#00A8C6] text-xs pt-0.5 w-16 shrink-0">
                      {step.time}
                    </span>
                    <div className="space-y-0.5 border-l-2 border-[#EFECE6] pl-3.5 pb-1">
                      <h4 className="font-bold text-[#1A1816]">{step.title}</h4>
                      <p className="text-xs text-[#5C564E]">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. What's Included & Good to Know (Alternating Stone & White) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="p-6 rounded-[28px] bg-[#EFECE6] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#00A8C6]" />
                What&apos;s included
              </h4>
              <ul className="space-y-2 text-xs text-[#5C564E]">
                {experience.location.amenities.map((item, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 rounded-[28px] bg-white space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
                Good to know
              </h4>
              <ul className="space-y-2 text-xs text-[#5C564E]">
                {experience.requirements.map((req, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 7. Location & Timing (bg-white borderless rounded-[28px]) */}
          <div className="p-6 sm:p-7 rounded-[28px] bg-white space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-[#1A1816]">
              <MapPin className="w-4 h-4 text-[#00A8C6]" />
              <span>Location &amp; Timing</span>
            </div>
            <div className="pl-6 space-y-1 text-xs sm:text-sm">
              <p className="font-bold text-[#1A1816]">{experience.location.venueName}</p>
              <p className="text-[#5C564E]">{experience.location.address}, {experience.location.city}</p>
            </div>
          </div>
        </div>

        {/* Right Column: Borderless Warm Sunlit Sand Booking Card (#F7E7C8) */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 bg-[#F7E7C8] rounded-[32px] p-7 space-y-6">
            {/* Header: Price & Trust */}
            <div className="flex items-baseline justify-between pb-4 border-b border-[#1A1816]/12">
              <div>
                <span className="text-[11px] text-[#5C564E] block uppercase font-bold tracking-wider">
                  Price per guest
                </span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="font-hero-display text-3xl sm:text-4xl text-[#1A1816]">
                    ₹{experience.price}
                  </span>
                  <span className="text-xs text-[#5C564E] font-medium">all-inclusive</span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                Zero-scalp pricing
              </span>
            </div>

            {/* Session Selector */}
            <CalendarWidget
              sessions={experience.sessions}
              selectedSessionId={selectedSession?.id}
              onSelectSession={setSelectedSession}
            />

            {/* Guest Count Stepper */}
            {selectedSession && (
              <div className="flex items-center justify-between py-3.5 border-y border-[#1A1816]/12">
                <div>
                  <span className="text-xs font-bold text-[#1A1816] block">Guest Count</span>
                  <span className="text-[11px] text-[#5C564E] font-medium">
                    {selectedSession.availableSpots} of {selectedSession.totalCapacity} spots left
                  </span>
                </div>
                <Stepper
                  value={guestCount}
                  min={1}
                  max={Math.min(maxSpots, 6)}
                  onChange={setGuestCount}
                  label={guestCount === 1 ? 'Guest' : 'Guests'}
                />
              </div>
            )}

            {/* Price Breakdown */}
            {selectedSession && (
              <div className="p-4 rounded-[22px] bg-white text-xs space-y-2 select-none">
                <div className="flex justify-between text-[#5C564E]">
                  <span>{guestCount}× Weekend Pass (₹{experience.price} ea)</span>
                  <span className="font-mono text-[#1A1816] font-semibold">₹{passSubtotal}.00</span>
                </div>
                <div className="flex justify-between text-[#5C564E]">
                  <span>Platform &amp; safety cover</span>
                  <span className="font-mono text-[#1A1816] font-semibold">₹{platformTotal}.00</span>
                </div>
                <div className="pt-2 border-t border-[#EFECE6] flex justify-between items-baseline font-bold text-sm text-[#1A1816]">
                  <span>Total Due</span>
                  <span className="font-mono text-base font-extrabold text-[#1A1816]">₹{grandTotal}.00</span>
                </div>
              </div>
            )}

            {/* Primary Action CTA */}
            <button
              type="button"
              onClick={() => onBookSession?.(experience, selectedSession, guestCount)}
              className="group w-full h-[60px] rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
            >
              <span>Book Your Spot — ₹{grandTotal}</span>
              <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Reassurance Micro-Copy */}
            <div className="space-y-1 text-center text-[11px] text-[#5C564E]">
              <p className="flex items-center justify-center gap-1.5 font-semibold text-[#1A1816]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                Instant confirmation · Free cancellation up to 24h prior
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExperienceDetailPage;
