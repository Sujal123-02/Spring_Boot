import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ShieldCheck, Check, Clock, QrCode, Calendar,
  MapPin, Download, Users, PhoneCall, AlertCircle, CheckCircle2,
  CreditCard, Smartphone, Sparkles, Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { PopStepper } from '../components/watermelon/PopStepper';
import { PricingWidget } from '../components/watermelon/PricingWidget';
import { MorphingButton } from '../components/watermelon/MorphingButton';
import { InlineToast } from '../components/watermelon/InlineToast';

export const BookingFlowPage = ({ experience, session, initialGuestCount = 1, onBack, onComplete }) => {
  const [step, setStep] = useState(1);
  const guestCount = initialGuestCount;

  // Required Attendee Details
  const [attendeeName, setAttendeeName] = useState('Parth Deshmukh');
  const [attendeeEmail, setAttendeeEmail] = useState('deshmukhparth080@gmail.com');
  const [attendeePhone, setAttendeePhone] = useState('+91 98221 44021');
  const [emergencyContact, setEmergencyContact] = useState('+91 98220 11234');
  const [specialNote, setSpecialNote] = useState('');
  const [coGuests, setCoGuests] = useState([]);
  const [acceptedWaiver, setAcceptedWaiver] = useState(true);

  // Payment Details
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('parth.deshmukh@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8891');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('***');

  const [formError, setFormError] = useState('');

  // Fixed verification pass code for this booking ticket
  const [passVerificationCode] = useState(() => `WKD-${Math.floor(1000 + Math.random() * 9000)}-PNE`);

  // 10:00 Countdown Timer
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  // Keep co-guest array synced with guestCount - 1
  useEffect(() => {
    const extraCount = Math.max(0, guestCount - 1);
    setCoGuests((prev) => {
      const updated = [...prev];
      while (updated.length < extraCount) updated.push('');
      return updated.slice(0, extraCount);
    });
  }, [guestCount]);

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins}:${remainder < 10 ? '0' : ''}${remainder}`;
  };

  const handlePay = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError('');

    if (!attendeeName.trim() || !attendeeEmail.trim() || !attendeePhone.trim() || !emergencyContact.trim()) {
      setFormError('Please fill in all required (*) attendee and emergency contact fields.');
      throw new Error('Validation failed');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      setFormError('Please enter a valid email address.');
      throw new Error('Validation failed');
    }
    if (attendeePhone.replace(/\D/g, '').length < 10 || emergencyContact.replace(/\D/g, '').length < 10) {
      setFormError('Please enter valid 10-digit phone numbers for attendee and emergency contact.');
      throw new Error('Validation failed');
    }
    if (paymentMethod === 'upi' && !upiId.trim()) {
      setFormError('Please enter a valid UPI ID (e.g. name@okaxis).');
      throw new Error('Validation failed');
    }
    if (paymentMethod === 'card' && (!cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim())) {
      setFormError('Please enter your card number, expiry date, and CVV.');
      throw new Error('Validation failed');
    }
    if (!acceptedWaiver) {
      setFormError('Please accept the Weekend Safety Rules & 24h Cancellation Policy to continue.');
      throw new Error('Validation failed');
    }

    await new Promise((res) => setTimeout(res, 750));
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const price = experience ? experience.price : 799;
  const platformFee = 49;
  const subtotal = price * guestCount;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + platformFee + gst;

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E2E8F0] focus:border-[#06B6D4] focus:ring-1 focus:ring-[#06B6D4] focus:outline-none text-xs sm:text-sm text-[#0F172A] font-medium transition-all duration-150';
  const labelClass = 'block text-[11px] font-semibold text-[#475569] mb-1.5';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 lg:px-10 py-8 space-y-6">
      {/* Top Navigation & Watermelon Pop Stepper */}
      <div className={`flex flex-col sm:flex-row sm:items-center gap-4 ${step === 1 ? 'justify-between' : 'justify-center'}`}>
        {step === 1 && (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors duration-150"
          >
            <ArrowLeft className="w-4 h-4" /> Back to experience
          </button>
        )}

        <PopStepper currentStep={step} steps={['Reservation & Passes', 'Digital Pass Confirmed']} />
      </div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  Review & Confirm Booking
                </h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                  Fields marked with <span className="text-[#F97316] font-bold">*</span> are required to issue your digital pass.
                </p>
              </div>

              {/* Live Timer Pill */}
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-mono font-bold self-start sm:self-auto transition-colors duration-300 ${
                  secondsLeft < 120
                    ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#EA580C]'
                    : 'bg-white border-[#E2E8F0] text-[#0F172A] shadow-2xs'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
                <span>Pass held for {formatTimer(secondsLeft)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Complete Checkout Form */}
              <div className="lg:col-span-7 space-y-6">
                {/* Selected Activity Card with Thumbnail & Locked Pass Count */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row gap-4">
                  {/* Activity Cover Image */}
                  <div className="w-full sm:w-32 h-36 sm:h-28 rounded-xl overflow-hidden bg-[#F1F5F9] shrink-0 border border-[#E2E8F0]">
                    <img
                      src={experience.images?.[0]}
                      alt={experience.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Activity & Locked Pass Summary */}
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#06B6D4]">
                        {experience.categoryLabel}
                      </span>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
                        <Lock className="w-3 h-3 text-[#06B6D4]" />
                        <span>{guestCount} {guestCount === 1 ? 'Pass' : 'Passes'} Locked</span>
                        <button
                          type="button"
                          onClick={onBack}
                          className="ml-1 text-[10px] font-semibold text-[#06B6D4] hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    <h3 className="font-bold text-base text-[#0F172A] leading-snug">{experience.title}</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#475569] pt-2 border-t border-[#F1F5F9]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                        <span>{session ? session.date : 'Saturday, 22 Nov 2026'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                        <span>{session ? `${session.startTime} – ${session.endTime}` : '06:30 AM – 10:00 AM'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                        <span className="truncate">{experience.location.venueName}, {experience.location.city}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Attendee & Safety Form */}
                <form onSubmit={handlePay} className="space-y-6">
                  {/* Card 1: Primary Attendee & Safety Info */}
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E2E8F0] space-y-4 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                        1. Attendee & Safety Details
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        <span className="text-[#F97316] font-bold">*</span> Required
                      </span>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Primary Attendee Full Name <span className="text-[#F97316]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Parth Deshmukh"
                        value={attendeeName}
                        onChange={(e) => setAttendeeName(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className={labelClass}>
                          Email Address (For Digital Pass) <span className="text-[#F97316]">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="you@example.com"
                          value={attendeeEmail}
                          onChange={(e) => setAttendeeEmail(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          WhatsApp Mobile Number <span className="text-[#F97316]">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="+91 98221 44021"
                          value={attendeePhone}
                          onChange={(e) => setAttendeePhone(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className={labelClass}>
                          Emergency Contact Number <span className="text-[#F97316]">*</span>
                        </label>
                        <div className="relative">
                          <PhoneCall className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            placeholder="+91 98220 11234"
                            value={emergencyContact}
                            onChange={(e) => setEmergencyContact(e.target.value)}
                            className={`${inputClass} pl-9`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>
                          Dietary / Gear / Experience Note (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Beginner climber, veg snack..."
                          value={specialNote}
                          onChange={(e) => setSpecialNote(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* Dynamic Co-Guest Names if booking 2+ passes */}
                    {coGuests.length > 0 && (
                      <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] block">
                          Additional Guest Names ({coGuests.length})
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {coGuests.map((guestVal, idx) => (
                            <div key={idx}>
                              <label className={labelClass}>Guest {idx + 2} Full Name</label>
                              <input
                                type="text"
                                placeholder={`Name of Guest ${idx + 2}`}
                                value={guestVal}
                                onChange={(e) => {
                                  const next = [...coGuests];
                                  next[idx] = e.target.value;
                                  setCoGuests(next);
                                }}
                                className={inputClass}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card 2: Payment Method & Details */}
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E2E8F0] space-y-4 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                        2. Payment Method <span className="text-[#F97316]">*</span>
                      </span>
                      <span className="text-[11px] text-[#10B981] font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> 256-bit Encrypted
                      </span>
                    </div>

                    <ContinuousTabs
                      tabs={[
                        { id: 'upi', label: 'Instant UPI' },
                        { id: 'card', label: 'Credit / Debit Card' }
                      ]}
                      activeId={paymentMethod}
                      onChange={setPaymentMethod}
                      layoutId="checkout-payment-tabs"
                    />

                    {paymentMethod === 'upi' ? (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className={labelClass}>
                            Enter UPI ID <span className="text-[#F97316]">*</span>
                          </label>
                          <div className="relative">
                            <Smartphone className="w-4 h-4 text-[#06B6D4] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              placeholder="yourname@okaxis / @ybl"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              className={`${inputClass} pl-9 font-mono`}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                            <button
                              key={app}
                              type="button"
                              onClick={() => setUpiId(`parth@${app.toLowerCase().replace(/\s/g, '')}`)}
                              className="px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:border-[#06B6D4] hover:text-[#0F172A] font-medium transition-colors"
                            >
                              {app}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className={labelClass}>
                            Card Number <span className="text-[#F97316]">*</span>
                          </label>
                          <div className="relative">
                            <CreditCard className="w-4 h-4 text-[#06B6D4] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value)}
                              className={`${inputClass} pl-9 font-mono`}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>
                              Expiry (MM/YY) <span className="text-[#F97316]">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              className={`${inputClass} font-mono`}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>
                              CVV <span className="text-[#F97316]">*</span>
                            </label>
                            <input
                              type="password"
                              required
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) => setCardCvv(e.target.value)}
                              className={`${inputClass} font-mono`}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Meaningful Safety & Refund Policy Consent */}
                    <label className="flex items-start gap-2.5 pt-2 border-t border-[#F1F5F9] text-xs text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedWaiver}
                        onChange={(e) => setAcceptedWaiver(e.target.checked)}
                        className="mt-0.5 rounded border-[#CBD5E1] text-[#06B6D4] focus:ring-[#06B6D4]"
                      />
                      <span>
                        I agree to the <strong className="text-[#0F172A]">Weekend Community Safety Guidelines</strong> and <strong className="text-[#0F172A]">24-hour free cancellation policy</strong>. <span className="text-[#F97316] font-bold">*</span>
                      </span>
                    </label>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Aqua Morphing Button for Payment */}
                  <div className="pt-1">
                    <MorphingButton
                      onClick={handlePay}
                      variant="primary"
                      className="w-full"
                      successText="Pass Confirmed! Opening Ticket..."
                    >
                      Pay ₹{total} via {paymentMethod === 'upi' ? 'UPI' : 'Card'} & Get Pass →
                    </MorphingButton>
                  </div>
                </form>
              </div>

              {/* Right Column: Sticky Pricing Breakdown */}
              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <PricingWidget
                  unitPrice={price}
                  guestCount={guestCount}
                  platformFee={platformFee}
                />
              </div>
            </div>
          </motion.div>
        ) : (
          /* STEP 2: COMPLETE BOOKING CONFIRMATION PAGE */
          <motion.div
            key="step2"
            initial={{ opacity: 0, scale: 0.98, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            {/* Confirmation Header */}
            <div className="max-w-xl mx-auto text-center space-y-3">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.1 }}
                className="w-14 h-14 rounded-full bg-[#10B981]/10 text-[#10B981] flex items-center justify-center mx-auto border-2 border-[#10B981]/30"
              >
                <Check className="w-7 h-7 text-[#10B981]" strokeWidth={2.5} />
              </motion.div>

              <div>
                <Badge variant="success" size="sm" className="mb-2">
                  Payment Confirmed • ₹{total} Paid
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  You're all set for the weekend!
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                  Your digital pass and meeting instructions were sent to{' '}
                  <span className="font-bold text-[#0F172A]">{attendeeEmail}</span> and WhatsApp{' '}
                  <span className="font-bold text-[#0F172A]">{attendeePhone}</span>.
                </p>
              </div>

              <InlineToast
                code={passVerificationCode}
                label="Instant Pass Verification ID"
              />
            </div>

            {/* 2-Column Pass + Before You Go Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left (7 cols): THE DIGITAL ENTRY PASS */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-md text-left">
                <div className="p-6 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#172554] text-white space-y-1.5 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold tracking-widest text-[#06B6D4] uppercase">
                      Weekend Pass • {guestCount} {guestCount === 1 ? 'Spot' : 'Spots'} Confirmed
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-mono font-semibold text-white">
                      {passVerificationCode}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold leading-snug">{experience.title}</h3>
                  <p className="text-xs text-slate-300">Hosted by {experience.host.name}</p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Date</span>
                      <span className="font-bold text-[#0F172A]">{session ? session.date : 'Saturday, 22 Nov 2026'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Time</span>
                      <span className="font-bold text-[#0F172A]">{session ? `${session.startTime} – ${session.endTime}` : '06:30 AM'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Admission</span>
                      <span className="font-bold text-[#10B981]">Passes ×{guestCount} (Verified)</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Primary Attendee</span>
                      <span className="font-bold text-[#0F172A]">{attendeeName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Emergency Contact</span>
                      <span className="font-bold text-[#0F172A]">{emergencyContact}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block">Meeting Point</span>
                      <span className="font-bold text-[#0F172A]">{experience.location.venueName}</span>
                    </div>
                  </div>

                  {coGuests.filter(Boolean).length > 0 && (
                    <div className="pt-3 border-t border-[#F1F5F9] text-xs">
                      <span className="text-[10px] uppercase font-bold text-[#64748B] block mb-1">Co-Guests</span>
                      <span className="font-semibold text-[#0F172A]">
                        {coGuests.filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )}

                  {/* QR Check-In Box */}
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-[#0F172A] block">Scan for Venue Check-In</span>
                      <span className="text-[11px] text-[#64748B] block">
                        Show this QR code or share ID <strong className="font-mono text-[#0F172A]">{passVerificationCode}</strong> at {experience.location.venueName}.
                      </span>
                    </div>
                    <div className="w-16 h-16 bg-white p-1.5 rounded-lg border border-[#E2E8F0] flex items-center justify-center shrink-0">
                      <QrCode className="w-12 h-12 text-[#0F172A]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right (5 cols): Before You Go & Next Steps */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs text-left">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A] pb-2 border-b border-[#F1F5F9]">
                    <Sparkles className="w-4 h-4 text-[#06B6D4]" />
                    Before You Go
                  </div>

                  <div className="space-y-3 text-xs text-[#475569]">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#0F172A] block">Exact Meeting Point</span>
                        <span>{experience.location.venueName}, {experience.location.address}, {experience.location.city}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#0F172A] block">Arrive 10 Minutes Early</span>
                        <span>Your host {experience.host.name} starts group icebreakers promptly at {session ? session.startTime : '06:30 AM'}.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#0F172A] block">What to Bring</span>
                        <span>{(experience.requirements || ['Comfortable clothing', 'Water bottle']).join(' • ')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      size="md"
                      icon={Download}
                      onClick={() => window.print()}
                    >
                      Save / Print Pass
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      icon={Calendar}
                      onClick={() => alert('Calendar invite (.ics) downloaded!')}
                    >
                      Add to Calendar
                    </Button>
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={onComplete}
                  >
                    Back to Home
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
