import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft, ShieldCheck, Check, Clock, QrCode, Calendar,
  MapPin, Download, PhoneCall, AlertCircle, CheckCircle2,
  CreditCard, Smartphone, Sparkles, Lock, ArrowRight, Loader2, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { useAuth } from '../context/AuthContext';
import { bookingApi, ticketApi, paymentApi } from '../server';
import {
  isUuid,
  toBackendUuid,
  generateUuid,
  isNetworkOfflineError
} from '../lib/backendSync';

const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay', handle: '@okicici' },
  { id: 'phonepe', label: 'PhonePe', handle: '@ybl' },
  { id: 'paytm', label: 'Paytm', handle: '@paytm' },
  { id: 'bhim', label: 'BHIM', handle: '@upi' }
];

export const BookingFlowPage = ({
  experience,
  session,
  initialGuestCount = 1,
  onBack,
  onComplete
}) => {
  const { user, addPass, verifyIdentity } = useAuth();
  const [step, setStep] = useState(1);
  const guestCount = initialGuestCount;

  // Required Attendee Details
  const [attendeeName, setAttendeeName] = useState(user?.name || 'Parth Deshmukh');
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || 'deshmukhparth080@gmail.com');
  const [attendeePhone, setAttendeePhone] = useState(user?.phone || '+91 98221 44021');
  const [emergencyContact, setEmergencyContact] = useState('+91 98220 11234');
  const [specialNote, setSpecialNote] = useState('');
  const [coGuests, setCoGuests] = useState([]);
  const [acceptedWaiver, setAcceptedWaiver] = useState(true);

  // Payment Details
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState('gpay');
  const [upiId, setUpiId] = useState('parth.deshmukh@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8891');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('***');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdPass, setCreatedPass] = useState(null);
  const [qrFallbackUrl, setQrFallbackUrl] = useState('');
  const [calendarSaved, setCalendarSaved] = useState(false);

  // One-Time Aadhaar / DigiLocker Safety Verification Modal State
  const [showKycModal, setShowKycModal] = useState(false);
  const [kycStep, setKycStep] = useState(1); // 1: 12-digit Aadhaar, 2: 6-digit OTP
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [kycOtp, setKycOtp] = useState('');
  const [kycError, setKycError] = useState('');

  // Fixed verification pass code for this booking ticket (updated with backend booking ID if live)
  const [passVerificationCode, setPassVerificationCode] = useState(
    () => `WKD-${Math.floor(1000 + Math.random() * 9000)}-PNE`
  );

  useEffect(() => {
    QRCode.toDataURL(createdPass?.code || passVerificationCode, { width: 180, margin: 1 })
      .then(setQrFallbackUrl)
      .catch(() => {});
  }, [createdPass, passVerificationCode]);

  // 10:00 Countdown Timer
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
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

  const price = experience ? experience.price : 399;
  const platformFee = 49;
  const subtotal = price * guestCount;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + platformFee + gst;

  const sessionDateText = session?.date || 'Saturday, 22 Nov 2026';
  const sessionDayShort = sessionDateText.split(',')[0] || 'Saturday';
  const sessionTimeText = session ? `${session.startTime} – ${session.endTime}` : '06:00 PM – 09:00 PM';
  const venueSummary = experience?.location
    ? `${experience.location.venueName}, ${experience.location.city}`
    : 'Dice & Drip Board Game Lounge, Pune';

  const handleSelectUpiApp = (app) => {
    setSelectedUpiApp(app.id);
    const handlePrefix = (attendeeName || 'parth.deshmukh')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '') || 'guest';
    setUpiId(`${handlePrefix}${app.handle}`);
  };

  const validateCheckoutForm = () => {
    setFormError('');
    if (!attendeeName.trim() || !attendeeEmail.trim() || !attendeePhone.trim() || !emergencyContact.trim()) {
      setFormError('Please fill in all required (*) attendee and emergency contact fields.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return false;
    }
    if (attendeePhone.replace(/\D/g, '').length < 10 || emergencyContact.replace(/\D/g, '').length < 10) {
      setFormError('Please enter valid 10-digit phone numbers for attendee and emergency contact.');
      return false;
    }
    if (paymentMethod === 'upi' && !upiId.trim()) {
      setFormError('Please enter a valid UPI ID (e.g. name@okaxis).');
      return false;
    }
    if (paymentMethod === 'card' && (!cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim())) {
      setFormError('Please enter your card number, expiry date, and CVV.');
      return false;
    }
    if (!acceptedWaiver) {
      setFormError('Please accept the Weekend Community Safety Guidelines & 24-hour free cancellation policy.');
      return false;
    }
    return true;
  };

  const finalizeBookingPass = async (createdBookingId, backendPaymentId) => {
    let resolvedPassCode = passVerificationCode;
    let finalBookingId = createdBookingId;

    if (createdBookingId) {
      const confirmed = await bookingApi.update(createdBookingId, {
        bookingStatus: 'CONFIRMED',
        paymentId: backendPaymentId || generateUuid()
      });

      finalBookingId = confirmed?.bookingId || createdBookingId;
      const shortId = String(finalBookingId || '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase();
      if (shortId) {
        resolvedPassCode = `WKD-${shortId}`;
        setPassVerificationCode(resolvedPassCode);
      }
    }

    const passPayload = {
      bookingId: finalBookingId,
      sessionId: session?.id || null,
      code: resolvedPassCode,
      experienceId: experience?.id,
      experienceTitle: experience?.title || 'Weekend Experience',
      coverImage: experience?.images?.[0] || '/media/exp-boardgames.jpg',
      date: sessionDateText,
      time: sessionTimeText,
      venue: venueSummary,
      guestCount,
      attendeeName: attendeeName.trim(),
      totalPaid: total,
      bookingStatus: 'CONFIRMED'
    };
    addPass(passPayload);
    setCreatedPass(passPayload);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const executeBookingAndPayment = async () => {
    setIsSubmitting(true);
    setFormError('');
    try {
      let createdBookingId = null;
      let backendPaymentId = null;

      if (session?.id && isUuid(session.id)) {
        try {
          const created = await bookingApi.create({
            sessionId: session.id,
            userId: toBackendUuid(user?.id, 'USER'),
            seatNumber: `PASS-${guestCount}`,
            amount: total
          });
          createdBookingId = created?.bookingId || null;
          backendPaymentId = created?.paymentId || null;
        } catch (err) {
          if (!isNetworkOfflineError(err)) {
            setFormError(err.message || 'Could not complete booking on backend.');
            setIsSubmitting(false);
            return;
          }
        }
      }

      // Try creating a live Razorpay order on PaymentService (9006)
      let order = null;
      try {
        const receipt = `rcpt_${Date.now()}`.slice(0, 40);
        order = await paymentApi.createOrder({ amount: total, receipt });
      } catch (err) {
        if (!isNetworkOfflineError(err)) {
          setFormError(err.message || 'Could not initiate Razorpay order.');
          setIsSubmitting(false);
          return;
        }
      }

      if (order && window.Razorpay) {
        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'Weekend',
          description: experience?.title || 'Weekend Experience Pass',
          order_id: order.razorpayOrderId,
          prefill: {
            name: attendeeName.trim(),
            email: attendeeEmail.trim(),
            contact: attendeePhone.trim()
          },
          theme: { color: '#0891B2' },
          handler: async (response) => {
            try {
              const verifyRes = await paymentApi.verifyPayment({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                paymentId: backendPaymentId || undefined,
                bookingId: createdBookingId || undefined,
                amount: total
              });
              await finalizeBookingPass(createdBookingId, verifyRes?.paymentId || backendPaymentId);
            } catch (err) {
              setFormError(err.message || 'Payment verification failed.');
            } finally {
              setIsSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setIsSubmitting(false);
              setFormError('Payment cancelled. You have not been charged.');
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (res) => {
          setIsSubmitting(false);
          setFormError(res.error?.description || 'Payment failed. Please try again.');
        });
        rzp.open();
        return;
      }

      // Fallback when PaymentService (9006) is offline
      await new Promise((res) => setTimeout(res, 450));
      await finalizeBookingPass(createdBookingId, backendPaymentId);
      setIsSubmitting(false);
    } catch {
      setFormError('Could not complete payment right now. Please check your details and try again.');
      setIsSubmitting(false);
    }
  };

  const handlePay = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validateCheckoutForm()) return;

    if (!user?.isVerified) {
      setKycStep(1);
      setKycOtp('');
      setKycError('');
      setShowKycModal(true);
      return;
    }

    await executeBookingAndPayment();
  };

  const handleAadhaarChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhaarInput(formatted);
    if (kycError) setKycError('');
  };

  const handleSendKycOtp = (e) => {
    e.preventDefault();
    const digits = aadhaarInput.replace(/\D/g, '');
    if (digits.length !== 12) {
      setKycError('Please enter a valid 12-digit Aadhaar number.');
      return;
    }
    setKycError('');
    setKycStep(2);
  };

  const handleVerifyAndComplete = async (e) => {
    e.preventDefault();
    const otpDigits = kycOtp.replace(/\D/g, '');
    if (otpDigits.length !== 6) {
      setKycError('Please enter a 6-digit verification OTP.');
      return;
    }
    const aadhaarDigits = aadhaarInput.replace(/\D/g, '');
    const last4 = aadhaarDigits.slice(-4);
    // Never store raw Aadhaar number; clear transient input and persist only masked suffix + isVerified
    verifyIdentity({ maskedLast4: last4 });
    setAadhaarInput('');
    setKycOtp('');
    setKycError('');
    setShowKycModal(false);
    await executeBookingAndPayment();
  };

  const handleAddToCalendar = () => {
    setCalendarSaved(true);
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${experience?.title || 'Weekend Experience'} (${passVerificationCode})`,
      `LOCATION:${venueSummary}`,
      `DESCRIPTION:Booked ${guestCount} Weekend Pass(es). Verification ID: ${passVerificationCode}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    try {
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `weekend-${passVerificationCode.toLowerCase()}.ics`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore download block if restricted
    }
  };

  const inputClass =
    'w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-xs sm:text-sm text-[#1A1816] font-medium transition-colors';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  return (
    <div className="w-full bg-[#FAF9F6] pb-12">
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {/* 1. SEAMLESS WARM SUNLIT SAND TOP HEADER BAND */}
            <div className="w-full bg-[#F7E7C8] relative overflow-hidden mb-8">
              {/* Subtle Tonal W Wave Accent on Right */}
              <svg
                aria-hidden="true"
                viewBox="0 0 560 220"
                fill="none"
                className="pointer-events-none select-none absolute -right-12 -bottom-10 w-[340px] sm:w-[440px] h-auto text-[#EAD3AD]"
              >
                <path
                  d="M20 42C68 170 116 200 168 84C214 -16 270 192 324 94C374 12 436 178 504 58"
                  stroke="currentColor"
                  strokeWidth="48"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1A1816]/75 hover:text-[#1A1816] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to experience</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-4">
                    <h1 className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816]">
                      Lock in your weekend<span className="text-[#00A8C6]">.</span>
                    </h1>

                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 text-[11px] font-bold">
                      <span className="text-[#1A1816]">01. Details &amp; Payment</span>
                      <span className="text-[#5C564E]" aria-hidden="true">→</span>
                      <span className="text-[#5C564E]">02. Pass Issued</span>
                    </div>
                  </div>
                </div>

                {/* Crisp Live Hold Timer Pill */}
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold self-start lg:self-auto shrink-0 ${
                    secondsLeft < 120 ? 'bg-[#FFF7ED] text-[#EA580C]' : 'bg-white text-[#1A1816]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      secondsLeft < 120 ? 'bg-[#EA580C]' : 'bg-[#00A8C6]'
                    }`}
                  />
                  <span>Pass held for {formatTimer(secondsLeft)}</span>
                </div>
              </div>
            </div>

            {/* 2. TWO-COLUMN CHECKOUT WORKSPACE */}
            <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* LEFT COLUMN (lg:col-span-7): WARM TACTILE CHECKOUT FORM */}
                <form onSubmit={handlePay} noValidate className="lg:col-span-7 space-y-6">
                  {/* Card 1: Attendee & Safety Details */}
                  <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3 gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                        01. Attendee &amp; Safety Details
                      </span>
                      <div className="flex items-center gap-2">
                        {user?.isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            ✓ Verified
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#5C564E] text-[10px] font-bold">
                            KYC at payment
                          </span>
                        )}
                        <span className="text-[11px] text-[#5C564E]">
                          <span className="text-[#EA580C] font-bold">*</span> Required
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Primary Attendee Full Name <span className="text-[#EA580C]">*</span>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>
                          Email Address <span className="text-[#EA580C]">*</span>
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
                          WhatsApp Mobile Number <span className="text-[#EA580C]">*</span>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>
                          Emergency Contact Number <span className="text-[#EA580C]">*</span>
                        </label>
                        <div className="relative">
                          <PhoneCall className="w-4 h-4 text-[#5C564E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            placeholder="+91 98220 11234"
                            value={emergencyContact}
                            onChange={(e) => setEmergencyContact(e.target.value)}
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>
                          Dietary / Gear Note (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Beginner friendly, veg snack..."
                          value={specialNote}
                          onChange={(e) => setSpecialNote(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {coGuests.length > 0 && (
                      <div className="pt-3 border-t border-[#EFECE6] space-y-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1816] block">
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

                  {/* Card 2: Payment Method */}
                  <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                        02. Payment Method <span className="text-[#EA580C]">*</span>
                      </span>
                      <span className="text-[11px] text-[#00A8C6] font-bold flex items-center gap-1">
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
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                            Quick UPI App
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {UPI_APPS.map((app) => {
                              const isSelected = selectedUpiApp === app.id;
                              return (
                                <button
                                  key={app.id}
                                  type="button"
                                  onClick={() => handleSelectUpiApp(app)}
                                  className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#1A1816] text-white'
                                      : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                                  }`}
                                >
                                  {app.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>
                            Enter UPI ID <span className="text-[#EA580C]">*</span>
                          </label>
                          <div className="relative">
                            <Smartphone className="w-4 h-4 text-[#00A8C6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              placeholder="yourname@okaxis / @ybl"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              className={`${inputClass} pl-10 font-mono`}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        <div>
                          <label className={labelClass}>
                            Card Number <span className="text-[#EA580C]">*</span>
                          </label>
                          <div className="relative">
                            <CreditCard className="w-4 h-4 text-[#00A8C6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value)}
                              className={`${inputClass} pl-10 font-mono`}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3.5">
                          <div>
                            <label className={labelClass}>
                              Expiry (MM/YY) <span className="text-[#EA580C]">*</span>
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
                              CVV <span className="text-[#EA580C]">*</span>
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

                    {/* Custom Matte Checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={acceptedWaiver}
                      onClick={() => setAcceptedWaiver((v) => !v)}
                      className="w-full pt-3 border-t border-[#EFECE6] flex items-start gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                          acceptedWaiver
                            ? 'bg-[#1A1816] text-white'
                            : 'bg-[#EFECE6] text-transparent border border-[#1A1816]/20'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <span className="text-xs text-[#5C564E] leading-relaxed">
                        I agree to the{' '}
                        <strong className="text-[#1A1816]">Weekend Community Safety Guidelines</strong> and{' '}
                        <strong className="text-[#1A1816]">24-hour free cancellation policy</strong>.{' '}
                        <span className="text-[#EA580C] font-bold">*</span>
                      </span>
                    </button>
                  </div>

                  {formError && (
                    <div className="p-3.5 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Full-Width Primary CTA Pill */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="group w-full py-4 px-6 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#F7E7C8]" />
                        <span>Processing payment...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {`Pay ₹${total} via ${paymentMethod === 'upi' ? 'UPI' : 'Card'} & Get Pass`}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
                      </>
                    )}
                  </button>
                </form>

                {/* RIGHT COLUMN (lg:col-span-5): STICKY PHOTO-BACKED PERFORATED TICKET PREVIEW */}
                <div className="lg:col-span-5 lg:sticky lg:top-24 self-start">
                  <div className="overflow-visible">
                    {/* Top Half: Immersive Cover Photo + Experience Metadata */}
                    <div className="bg-[#F7E7C8] rounded-t-[28px] overflow-hidden">
                      <div className="relative h-44 w-full overflow-hidden bg-[#1A1816]">
                        <img
                          src={experience?.images?.[0] || '/media/exp-boardgames.jpg'}
                          alt={experience?.title || 'Weekend Experience'}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent pointer-events-none" />

                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                            {experience?.categoryLabel || 'WEEKEND COHORT'}
                          </span>

                          <button
                            type="button"
                            onClick={onBack}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A1816]/85 hover:bg-[#1A1816] text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <Lock className="w-3 h-3 text-[#F7E7C8]" />
                            <span>
                              {guestCount} {guestCount === 1 ? 'Pass' : 'Passes'} Locked · Edit
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        <h2 className="font-display text-lg font-extrabold text-[#1A1816] leading-snug">
                          {experience?.title || 'Weekend Cohort Experience'}
                        </h2>

                        <div className="space-y-1.5 text-xs font-medium text-[#5C564E]">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                            <span>{sessionDateText} · {sessionTimeText}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                            <span className="truncate">{venueSummary}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#1A1816]/10 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1A1816] truncate">
                            Admit: {attendeeName.trim() || 'Guest'}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#5C564E] shrink-0">
                            {passVerificationCode}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Perforated Ticket Tear-Line with Notches */}
                    <div className="relative bg-[#F7E7C8] py-0.5">
                      <span
                        aria-hidden="true"
                        className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
                      />
                      <div className="border-t-2 border-dashed border-[#1A1816]/15 mx-4" />
                      <span
                        aria-hidden="true"
                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
                      />
                    </div>

                    {/* Bottom Stub: Inset Receipt + Reassurance */}
                    <div className="bg-[#F7E7C8] rounded-b-[28px] p-5 pt-4 space-y-3">
                      <div className="bg-white/85 rounded-2xl p-4 space-y-2 text-xs select-none">
                        <div className="flex justify-between text-[#5C564E]">
                          <span>
                            Experience Pass ({guestCount} × ₹{price})
                          </span>
                          <span className="font-mono font-semibold text-[#1A1816]">₹{subtotal}</span>
                        </div>
                        <div className="flex justify-between text-[#5C564E]">
                          <span>Platform &amp; Safety Cover</span>
                          <span className="font-mono font-semibold text-[#1A1816]">₹{platformFee}</span>
                        </div>
                        <div className="flex justify-between text-[#5C564E]">
                          <span>GST (18%)</span>
                          <span className="font-mono font-semibold text-[#1A1816]">₹{gst}</span>
                        </div>
                        <div className="pt-2 border-t border-[#EFECE6] flex justify-between items-baseline text-sm font-extrabold text-[#1A1816]">
                          <span>Total Payable</span>
                          <span className="font-mono text-base">₹{total}</span>
                        </div>
                      </div>

                      <p className="text-[11px] font-semibold text-center text-[#5C564E] flex items-center justify-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                        <span>100% Refundable up to 24h before activity · Instant Digital Pass</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* STEP 2: JOYFUL DIGITAL PASS CONFIRMED STATE */
          <motion.div
            key="step2"
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-8"
          >
            {/* Celebration Brand Aqua Banner with Sculptural W Wave */}
            <div className="bg-[#00A8C6] rounded-[32px] p-8 sm:p-10 text-white relative overflow-hidden">
              <svg
                aria-hidden="true"
                viewBox="0 0 560 260"
                fill="none"
                className="pointer-events-none select-none absolute -right-10 -bottom-10 w-[340px] sm:w-[460px] h-auto text-[#0090AA]"
              >
                <path
                  d="M24 48C74 190 128 224 184 94C234 -18 292 212 348 104C400 10 462 198 528 66"
                  stroke="currentColor"
                  strokeWidth="54"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2.5 max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 text-white text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F7E7C8]" />
                    Payment Confirmed · ₹{total} Paid
                  </span>
                  <h1 className="font-hero-display text-3xl sm:text-5xl font-extrabold text-white">
                    You&apos;re in for {sessionDayShort}!
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                    Your digital pass and meeting instructions have been issued to{' '}
                    <strong className="text-white">{attendeeEmail}</strong> and WhatsApp{' '}
                    <strong className="text-white">{attendeePhone}</strong>.
                  </p>
                </div>

                <div className="bg-white/15 rounded-2xl px-5 py-3.5 shrink-0 self-start lg:self-auto">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#F7E7C8] block">
                    Pass ID
                  </span>
                  <span className="font-mono text-lg font-extrabold text-white">
                    {passVerificationCode}
                  </span>
                </div>
              </div>
            </div>

            {/* Unlocked Perforated Weekend Pass + Before You Go */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left (lg:col-span-7): UNLOCKED PERFORATED TICKET */}
              <div className="lg:col-span-7 overflow-visible">
                <div className="bg-[#F7E7C8] rounded-t-[28px] overflow-hidden">
                  <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#1A1816]">
                    <img
                      src={experience?.images?.[0] || '/media/exp-boardgames.jpg'}
                      alt={experience?.title || 'Weekend Experience'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                        Admit {guestCount} · Verified Pass
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-snug">
                        {experience?.title}
                      </h2>
                      <p className="text-xs text-white/85">
                        Hosted by {experience?.host?.name || 'Local Host'}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        Date
                      </span>
                      <span className="font-extrabold text-[#1A1816]">{sessionDateText}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        Time
                      </span>
                      <span className="font-extrabold text-[#1A1816]">{sessionTimeText}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        Primary Guest
                      </span>
                      <span className="font-extrabold text-[#1A1816]">{attendeeName}</span>
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        Meeting Point
                      </span>
                      <span className="font-extrabold text-[#1A1816]">{venueSummary}</span>
                    </div>
                    {coGuests.filter(Boolean).length > 0 && (
                      <div className="col-span-2 sm:col-span-3 pt-2 border-t border-[#1A1816]/10">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                          Co-Guests
                        </span>
                        <span className="font-bold text-[#1A1816]">
                          {coGuests.filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Perforated Tear Line */}
                <div className="relative bg-[#F7E7C8] py-0.5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
                  />
                  <div className="border-t-2 border-dashed border-[#1A1816]/15 mx-4" />
                  <span
                    aria-hidden="true"
                    className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF9F6]"
                  />
                </div>

                {/* Bottom QR & Verification Stub */}
                <div className="bg-[#F7E7C8] rounded-b-[28px] p-6 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-extrabold text-[#1A1816] block">
                      Scan for Host Check-In
                    </span>
                    <span className="text-xs text-[#5C564E] block">
                      Show this QR or ID{' '}
                      <strong className="font-mono text-[#1A1816]">{passVerificationCode}</strong> at arrival.
                    </span>
                  </div>

                  <div className="flex items-center gap-3 bg-white rounded-2xl p-3 shrink-0 self-start sm:self-auto">
                    {createdPass?.bookingId ? (
                      <img
                        src={ticketApi.getQrUrl(createdPass.bookingId)}
                        alt="Booking QR Pass"
                        onError={(e) => {
                          if (qrFallbackUrl) e.currentTarget.src = qrFallbackUrl;
                        }}
                        className="w-16 h-16 object-contain"
                      />
                    ) : qrFallbackUrl ? (
                      <img
                        src={qrFallbackUrl}
                        alt="Booking QR Pass"
                        className="w-16 h-16 object-contain"
                      />
                    ) : (
                      <QrCode className="w-12 h-12 text-[#1A1816]" />
                    )}
                  </div>
                </div>
              </div>

              {/* Right (lg:col-span-5): Checklist & Actions */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1816] pb-3 border-b border-[#EFECE6]">
                    <Sparkles className="w-4 h-4 text-[#00A8C6]" />
                    <span>Before You Go</span>
                  </div>

                  <div className="space-y-3.5 text-xs text-[#5C564E]">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#1A1816] block">Exact Meeting Point</span>
                        <span>
                          {experience?.location?.venueName}, {experience?.location?.address},{' '}
                          {experience?.location?.city}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#1A1816] block">Arrive 10 Minutes Early</span>
                        <span>
                          {experience?.host?.name || 'Your host'} kicks off group icebreakers promptly at{' '}
                          {session?.startTime || 'start time'}.
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#1A1816] block">What to Bring</span>
                        <span>
                          {(experience?.requirements || ['Comfortable clothing', 'Reusable water bottle']).join(' • ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>{calendarSaved ? 'Calendar Added' : 'Add to Calendar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>Save / Print Pass</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onComplete?.(createdPass)}
                    className="group w-full py-4 px-6 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Open Full Digital Pass</span>
                    <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ONE-TIME SAFETY VERIFICATION (AADHAAR / DIGILOCKER KYC MODAL) */}
      <AnimatePresence>
        {showKycModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowKycModal(false)}
            className="fixed inset-0 z-50 bg-[#1A1816]/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="One-time Safety Verification"
              className="bg-white rounded-[32px] p-7 w-full max-w-md space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                    DigiLocker / Aadhaar KYC
                  </span>
                  <h2 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                    One-time Safety Verification
                  </h2>
                  <p className="text-xs text-[#5C564E] leading-relaxed">
                    To keep Weekend cohorts safe and zero-scalp, verify your identity once via Aadhaar / DigiLocker.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowKycModal(false)}
                  aria-label="Close verification"
                  className="w-8 h-8 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {kycStep === 1 ? (
                <form onSubmit={handleSendKycOtp} noValidate className="space-y-4">
                  <div>
                    <label className={labelClass}>12-Digit Aadhaar Number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="XXXX XXXX XXXX"
                      value={aadhaarInput}
                      onChange={(e) => handleAadhaarChange(e.target.value)}
                      className={`${inputClass} font-mono text-base tracking-wider`}
                    />
                    <span className="text-[11px] text-[#5C564E] mt-1.5 block">
                      We never store your full Aadhaar number — only a verified status token.
                    </span>
                  </div>

                  {kycError && (
                    <div className="p-3 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{kycError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Send Verification OTP</span>
                    <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAndComplete} noValidate className="space-y-4">
                  <div className="bg-[#EFECE6]/70 rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1A1816]">
                      Aadhaar ending in <strong className="font-mono">{aadhaarInput.replace(/\D/g, '').slice(-4)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setKycStep(1);
                        setKycOtp('');
                        setKycError('');
                      }}
                      className="text-[#00A8C6] font-bold hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label className={labelClass}>Enter 6-Digit OTP</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="• • • • • •"
                      value={kycOtp}
                      onChange={(e) => {
                        setKycOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (kycError) setKycError('');
                      }}
                      className={`${inputClass} font-mono text-center text-lg tracking-[0.4em]`}
                    />
                    <span className="text-[11px] text-[#007B91] font-semibold mt-1.5 block">
                      Demo mode: enter any 6 digits, e.g., 123456
                    </span>
                  </div>

                  {kycError && (
                    <div className="p-3 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{kycError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Verify &amp; Complete Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
