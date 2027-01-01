import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft, ShieldCheck, Check, Clock, QrCode, Calendar,
  MapPin, Download, PhoneCall, AlertCircle, CheckCircle2,
  Sparkles, Lock, ArrowRight, Loader2, X, ChevronDown, Users, UserPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { bookingApi, ticketApi, paymentApi, api, API_URLS } from '../server';
import {
  isUuid,
  generateUuid,
  isNetworkOfflineError
} from '../lib/backendSync';

const RAZORPAY_METHODS = ['UPI · GPay / PhonePe', 'Cards', 'Netbanking', 'Wallets'];
const RELATIONSHIP_OPTIONS = ['Friend', 'Partner', 'Family', 'Colleague'];
const MOBILE_REGEX = /^(?!(\d)\1{9})[6-9]\d{9}$/;

const createEmptyCoGuest = () => ({
  savedGuestId: null,
  fullName: '',
  age: '',
  mobileNumber: '',
  relationshipType: 'Friend',
  saveToProfile: false
});

const formatCoGuestLabel = (cg) => {
  if (!cg) return '';
  if (typeof cg === 'string') return cg.trim();
  const name = String(cg.fullName || cg.name || '').trim();
  if (!name) return '';
  return cg.age ? `${name} (${cg.age})` : name;
};

export const BookingFlowPage = ({
  experience,
  session,
  initialGuestCount = 1,
  showToast,
  onBack,
  onComplete
}) => {
  const { user, addPass, savedGuests, saveCircleGuest } = useAuth();
  const [step, setStep] = useState(1);
  const rawAvailable =
    typeof session?.availableSpots === 'number' && session.availableSpots > 0
      ? session.availableSpots
      : 6;
  const maxGuestsAllowed = Math.min(rawAvailable, 6);
  const [guestCount, setGuestCount] = useState(() =>
    Math.max(1, Math.min(initialGuestCount, maxGuestsAllowed))
  );

  // Required Attendee Details (minimal 3-field checkout per Luma / Airbnb best practices)
  const [attendeeName, setAttendeeName] = useState(user?.name || '');
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || '');
  const [attendeePhone, setAttendeePhone] = useState(user?.phone || '');
  // Progressive profiling: optional fields tucked inside a collapsible toggle
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState('');
  const [specialNote, setSpecialNote] = useState('');

  // RedBus-style co-traveller slots: strictly guestCount - 1 (only when guestCount > 1)
  const [coGuests, setCoGuests] = useState([]);
  const [coGuestError, setCoGuestError] = useState('');

  const [acceptedWaiver, setAcceptedWaiver] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdPass, setCreatedPass] = useState(null);
  const [qrFallbackUrl, setQrFallbackUrl] = useState('');
  const [calendarSaved, setCalendarSaved] = useState(false);

  // Fixed verification pass code for this booking ticket (updated with backend booking ID if live)
  const [passVerificationCode, setPassVerificationCode] = useState(
    () => `WKD-${Math.floor(1000 + Math.random() * 9000)}-PNE`
  );

  useEffect(() => {
    QRCode.toDataURL(createdPass?.code || passVerificationCode, { width: 180, margin: 1 })
      .then(setQrFallbackUrl)
      .catch(() => {});
  }, [createdPass, passVerificationCode]);

  // 5:00 Hold Countdown Timer — matches backend BookingServiceImpl expireAt = now + 5 min
  const HOLD_DURATION_SECONDS = 300;
  const [secondsLeft, setSecondsLeft] = useState(HOLD_DURATION_SECONDS);
  const isHoldExpired = step === 1 && secondsLeft <= 0;

  useEffect(() => {
    if (step !== 1 || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  // Automatically return to the previous experience page when checkout expires (no fake timer restart)
  useEffect(() => {
    if (step !== 1 || secondsLeft > 0) return undefined;
    showToast?.('Your checkout time expired. Please select a session to try again.', 'error');
    const timeout = setTimeout(() => {
      onBack?.();
    }, 150);
    return () => clearTimeout(timeout);
  }, [step, secondsLeft, onBack, showToast]);

  // Keep co-guest slots strictly synced with guestCount - 1 (only when booking > 1 ticket)
  useEffect(() => {
    const extraCount = Math.max(0, guestCount - 1);
    setCoGuests((prev) => {
      if (extraCount === 0) return [];
      const updated = prev.slice(0, extraCount);
      while (updated.length < extraCount) updated.push(createEmptyCoGuest());
      return updated;
    });
    setCoGuestError('');
  }, [guestCount]);

  // Derived IDs of saved Profile guests currently assigned to ticket slots
  const selectedSavedGuestIds = coGuests
    .map((cg) => cg.savedGuestId)
    .filter(Boolean);
  const filledCoGuestCount = coGuests.filter(
    (cg) => String(cg.fullName || '').trim() && cg.age !== ''
  ).length;
  const requiredCoGuestCount = Math.max(0, guestCount - 1);
  const allCoGuestSlotsFilled =
    requiredCoGuestCount > 0 && coGuests.every((cg) => String(cg.fullName || '').trim());

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins}:${remainder < 10 ? '0' : ''}${remainder}`;
  };

  const price = Number(session?.price ?? experience?.price ?? 0);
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

  const validateCheckoutForm = () => {
    setFormError('');
    if (!attendeeName.trim() || !attendeeEmail.trim() || !attendeePhone.trim()) {
      setFormError('Please enter your full name, email address, and mobile number.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return false;
    }
    if (attendeePhone.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return false;
    }
    if (emergencyContact.trim() && emergencyContact.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit emergency contact number (or leave it blank).');
      return false;
    }
    if (guestCount > 1) {
      const expected = guestCount - 1;
      for (let i = 0; i < expected; i += 1) {
        const cg = coGuests[i];
        const name = String(cg?.fullName || '').trim();
        const ageNum = Number(cg?.age);
        if (!name) {
          setCoGuestError(`Please enter full name for Guest ${i + 2}.`);
          setFormError(`Please enter full name for Guest ${i + 2}.`);
          return false;
        }
        if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
          setCoGuestError(`Please enter a valid age (1–120) for Guest ${i + 2}.`);
          setFormError(`Please enter a valid age (1–120) for Guest ${i + 2}.`);
          return false;
        }
        if (cg?.saveToProfile && !cg?.savedGuestId) {
          const digits = String(cg.mobileNumber || '').replace(/\D/g, '');
          if (!MOBILE_REGEX.test(digits)) {
            setCoGuestError(`Enter a valid 10-digit mobile number to save Guest ${i + 2} to your Profile.`);
            setFormError(`Enter a valid 10-digit mobile number to save Guest ${i + 2} to your Profile.`);
            return false;
          }
        }
      }
      setCoGuestError('');
    }
    if (!acceptedWaiver) {
      setFormError('Please accept the Weekend Community Safety Guidelines & 24-hour free cancellation policy.');
      return false;
    }
    return true;
  };

  const buildNormalizedCoGuests = () => {
    if (guestCount <= 1) return [];
    return coGuests.slice(0, guestCount - 1).map((cg) => ({
      fullName: String(cg.fullName || '').trim(),
      age: Number(cg.age),
      ...(cg.mobileNumber && String(cg.mobileNumber).trim()
        ? { mobileNumber: String(cg.mobileNumber).trim() }
        : {}),
      ...(cg.relationshipType
        ? { relationshipType: String(cg.relationshipType).trim().toUpperCase() }
        : {})
    }));
  };

  const finalizeBookingPass = async (createdBookingId, backendPaymentId) => {
    let resolvedPassCode = passVerificationCode;
    let finalBookingId = createdBookingId;

    if (createdBookingId) {
      const confirmed = await bookingApi.update(createdBookingId, {
        bookingStatus: 'CONFIRMED',
        ...(backendPaymentId ? { paymentId: backendPaymentId } : {})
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

    const normalizedCoGuests = buildNormalizedCoGuests();

    // Persist newly added co-travellers to Profile (only when user opted in)
    if (guestCount > 1 && saveCircleGuest) {
      const toSave = coGuests.filter((cg) => cg.saveToProfile && !cg.savedGuestId && cg.fullName.trim());
      for (const cg of toSave) {
        const digits = String(cg.mobileNumber || '').replace(/\D/g, '');
        if (!MOBILE_REGEX.test(digits)) continue;
        try {
          await saveCircleGuest({
            fullName: cg.fullName.trim(),
            mobileNumber: `+91 ${digits}`,
            age: Number(cg.age),
            relationship: cg.relationshipType || 'Friend'
          });
        } catch {
          // Non-blocking: booking already succeeded
        }
      }
    }

    const passPayload = {
      bookingId: finalBookingId,
      paymentId: backendPaymentId || null,
      sessionId: session?.id || null,
      code: resolvedPassCode,
      experienceId: experience?.id,
      experienceTitle: experience?.title || 'Weekend Experience',
      coverImage: experience?.images?.[0] || '/media/exp-boardgames.jpg',
      date: sessionDateText,
      time: sessionTimeText,
      startDateTime: session?.startDateTime || null,
      venue: venueSummary,
      guestCount,
      coGuests: normalizedCoGuests,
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

      // Resolve a real IdentityService UUID so demo/local accounts don't trigger a 404
      let resolvedUserId = isUuid(user?.id) ? user.id.trim() : null;
      if (!resolvedUserId && attendeeEmail.trim()) {
        try {
          const users = await api.get(API_URLS.identity, '/user');
          if (Array.isArray(users)) {
            const match = users.find(
              (u) => String(u?.email || '').toLowerCase() === attendeeEmail.trim().toLowerCase()
            );
            if (match?.userId && isUuid(match.userId)) {
              resolvedUserId = match.userId;
            }
          }
        } catch {
          // identity offline or unreachable — fall back below
        }
      }

      if (!session?.id || !isUuid(session.id)) {
        setFormError(
          'This session is no longer available. Please refresh and choose another time.'
        );
        setIsSubmitting(false);
        return;
      }

      if (!resolvedUserId) {
        setFormError(
          'Your current account is a preview profile. Please sign in with a registered Weekend account (matching your email) to create a live booking.'
        );
        setIsSubmitting(false);
        return;
      }

      try {
        const created = await bookingApi.create({
          sessionId: session.id,
          userId: resolvedUserId,
          seatNumber: `PASS-${guestCount}`,
          guestCount,
          coGuests: buildNormalizedCoGuests(),
          ...(emergencyContact.trim() ? { emergencyContact: emergencyContact.trim() } : {}),
          ...(specialNote.trim() ? { specialNote: specialNote.trim() } : {}),
          amount: total
        });
        createdBookingId = created?.bookingId || null;
        backendPaymentId = created?.paymentId || null;
      } catch (err) {
        setFormError(
          err.message || "We couldn't complete your booking right now. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      if (!createdBookingId) {
        setFormError('Booking service did not return a booking ID. Please try again.');
        setIsSubmitting(false);
        return;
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

      // Never confirm a booking without verified payment checkout
      setFormError('Unable to open payment checkout right now. You have not been charged — please try again.');
      setIsSubmitting(false);
    } catch {
      setFormError('Could not complete payment right now. Please check your details and try again.');
      setIsSubmitting(false);
    }
  };

  const handlePay = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isHoldExpired) {
      setFormError('Your checkout time expired. Returning to the experience page.');
      onBack?.();
      return;
    }
    if (!validateCheckoutForm()) return;
    await executeBookingAndPayment();
  };

  const toggleSavedCoGuest = (guest) => {
    const gid = guest.id;
    const existingIdx = coGuests.findIndex((cg) => cg.savedGuestId === gid);
    if (existingIdx !== -1) {
      setCoGuests((prev) =>
        prev.map((cg, idx) => (idx === existingIdx ? createEmptyCoGuest() : cg))
      );
      setCoGuestError('');
      return;
    }

    const emptyIdx = coGuests.findIndex((cg) => !String(cg.fullName || '').trim());
    if (emptyIdx === -1) {
      setCoGuestError(
        `All ${requiredCoGuestCount} co-traveller slot${requiredCoGuestCount === 1 ? '' : 's'} filled — add another ticket to select more.`
      );
      return;
    }

    setCoGuestError('');
    setCoGuests((prev) =>
      prev.map((cg, idx) =>
        idx === emptyIdx
          ? {
              savedGuestId: gid,
              fullName: guest.fullName || '',
              age: guest.age !== null && guest.age !== undefined && guest.age !== '' ? String(guest.age) : '',
              mobileNumber: guest.mobileNumber || '',
              relationshipType: guest.relationship || 'Friend',
              saveToProfile: false
            }
          : cg
      )
    );
  };

  const handleStepTickets = (delta) => {
    setGuestCount((prev) => Math.max(1, Math.min(maxGuestsAllowed, prev + delta)));
    setCoGuestError('');
    setFormError('');
  };

  const handleUpdateCoGuest = (idx, patch) => {
    setCoGuests((prev) =>
      prev.map((cg, i) => {
        if (i !== idx) return cg;
        const next = { ...cg, ...patch };
        if (patch.fullName !== undefined && cg.savedGuestId && patch.fullName !== cg.fullName) {
          next.savedGuestId = null;
        }
        return next;
      })
    );
    setCoGuestError('');
  };

  const handleRemoveCoGuestSlot = (idx) => {
    setCoGuests((prev) => prev.filter((_, i) => i !== idx));
    setGuestCount((c) => Math.max(1, c - 1));
    setCoGuestError('');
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

                {/* Crisp Live 5-Min Hold Timer Pill with Progress Hairline */}
                <div
                  className={`relative overflow-hidden rounded-full px-4 py-2 text-sm font-semibold self-start lg:self-auto shrink-0 transition-colors ${
                    isHoldExpired
                      ? 'bg-[#1A1816] text-[#F7E7C8]'
                      : secondsLeft < 60
                      ? 'bg-[#FFFBEB] text-[#B45309]'
                      : 'bg-white text-[#1A1816]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isHoldExpired
                          ? 'bg-[#E07A5F]'
                          : secondsLeft < 60
                          ? 'bg-[#D97706] animate-pulse'
                          : 'bg-[#0891B2]'
                      }`}
                    />
                    <span>
                      {isHoldExpired
                        ? 'Checkout expired'
                        : `Complete checkout in ${formatTimer(secondsLeft)}`}
                    </span>
                  </div>
                  {!isHoldExpired && (
                    <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#1A1816]/8">
                      <div
                        className={`h-full transition-all duration-1000 linear ${
                          secondsLeft < 60 ? 'bg-[#D97706]' : 'bg-[#0891B2]'
                        }`}
                        style={{
                          width: `${Math.max(0, (secondsLeft / HOLD_DURATION_SECONDS) * 100)}%`
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. TWO-COLUMN CHECKOUT WORKSPACE */}
            <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* LEFT COLUMN (lg:col-span-7): WARM TACTILE CHECKOUT FORM */}
                <form onSubmit={handlePay} noValidate className="lg:col-span-7 space-y-6">
                  {/* Card 1: Minimal Attendee Details (3 required fields + optional collapsible extras) */}
                  <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3 gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                        01. Your Pass Details
                      </span>
                      <div className="flex items-center gap-2">
                        {user?.isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#5C564E] text-[10px] font-bold">
                            Takes 30 sec
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="checkout-name" className={labelClass}>
                        Full Name <span className="text-[#0891B2]">*</span>
                      </label>
                      <input
                        id="checkout-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        placeholder="e.g. Parth Deshmukh"
                        value={attendeeName}
                        onChange={(e) => setAttendeeName(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="checkout-email" className={labelClass}>
                          Email (for your QR pass) <span className="text-[#0891B2]">*</span>
                        </label>
                        <input
                          id="checkout-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          required
                          placeholder="you@example.com"
                          value={attendeeEmail}
                          onChange={(e) => setAttendeeEmail(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-phone" className={labelClass}>
                          Mobile / WhatsApp <span className="text-[#0891B2]">*</span>
                        </label>
                        <input
                          id="checkout-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          required
                          placeholder="+91 98221 44021"
                          value={attendeePhone}
                          onChange={(e) => setAttendeePhone(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* Tickets Stepper — controls whether Co-Travellers unlock */}
                    <div className="pt-3 border-t border-[#EFECE6]">
                      {maxGuestsAllowed <= 1 ? (
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#EFECE6]/60 px-4 py-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#1A1816]">
                            <Users className="w-4 h-4 text-[#0891B2]" />
                            <span>1 ticket remaining — solo pass</span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#5C564E]">
                            Max 1
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EFECE6]/60 px-4 py-3">
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1A1816]">
                              <Users className="w-4 h-4 text-[#0891B2]" />
                              <span>Tickets ({guestCount} of {maxGuestsAllowed} available)</span>
                            </span>
                            <p className="text-[11px] font-medium text-[#5C564E]">
                              {guestCount === 1
                                ? 'Add a ticket to select saved co-travellers'
                                : `You + ${guestCount - 1} co-traveller${guestCount - 1 === 1 ? '' : 's'}`}
                            </p>
                          </div>

                          <div className="inline-flex items-center gap-2 bg-white rounded-full p-1">
                            <button
                              type="button"
                              onClick={() => handleStepTickets(-1)}
                              disabled={guestCount <= 1}
                              aria-label="Decrease tickets"
                              className="w-8 h-8 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] font-extrabold text-base flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              −
                            </button>
                            <span className="w-7 text-center font-mono text-sm font-extrabold text-[#1A1816]">
                              {guestCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStepTickets(1)}
                              disabled={guestCount >= maxGuestsAllowed}
                              aria-label="Increase tickets"
                              className="w-8 h-8 rounded-full bg-[#1A1816] hover:bg-[#0891B2] text-white font-extrabold text-base flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Optional Extras Accordion (keeps solo checkout fast & calm) */}
                    <div className="pt-2 border-t border-[#EFECE6]">
                      <button
                        type="button"
                        onClick={() => setShowOptionalDetails((v) => !v)}
                        className="w-full flex items-center justify-between text-xs font-bold text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer py-1"
                      >
                        <span>+ Add emergency contact or host note (optional)</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            showOptionalDetails ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {showOptionalDetails && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                              <div>
                                <label htmlFor="checkout-emergency" className={labelClass}>
                                  Emergency Contact (Optional)
                                </label>
                                <div className="relative">
                                  <PhoneCall className="w-4 h-4 text-[#5C564E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                  <input
                                    id="checkout-emergency"
                                    name="emergencyContact"
                                    type="tel"
                                    placeholder="+91 98220 11234"
                                    value={emergencyContact}
                                    onChange={(e) => setEmergencyContact(e.target.value)}
                                    className={`${inputClass} pl-10`}
                                  />
                                </div>
                              </div>
                              <div>
                                <label htmlFor="checkout-note" className={labelClass}>
                                  Dietary / Gear Note (Optional)
                                </label>
                                <input
                                  id="checkout-note"
                                  name="specialNote"
                                  type="text"
                                  placeholder="e.g. Beginner friendly, veg snack..."
                                  value={specialNote}
                                  onChange={(e) => setSpecialNote(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Co-Travellers Section — RedBus-style: ONLY rendered when guestCount > 1 */}
                    <AnimatePresence initial={false}>
                      {guestCount > 1 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-4 border-t border-[#EFECE6] space-y-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1A1816]">
                                <Users className="w-3.5 h-3.5 text-[#0891B2]" />
                                Co-Travellers ({filledCoGuestCount}/{requiredCoGuestCount})
                              </span>
                              <span className="text-[11px] font-semibold text-[#5C564E]">
                                Required: Name &amp; Age
                              </span>
                            </div>

                            {/* RedBus 1-Tap Saved Co-Travellers from Profile */}
                            {savedGuests.length > 0 && (
                              <div className="space-y-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                  Saved in your Profile — tap to fill
                                </span>
                                <div className="flex flex-wrap gap-2">
                                  {savedGuests.map((sg) => {
                                    const gid = sg.id;
                                    const isPicked = selectedSavedGuestIds.includes(gid);
                                    const isDisabled = !isPicked && allCoGuestSlotsFilled;
                                    return (
                                      <button
                                        key={gid}
                                        type="button"
                                        disabled={isDisabled}
                                        onClick={() => toggleSavedCoGuest(sg)}
                                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                                          isPicked
                                            ? 'bg-[#1A1816] text-white cursor-pointer'
                                            : isDisabled
                                            ? 'bg-[#EFECE6]/60 text-[#5C564E]/60 cursor-not-allowed'
                                            : 'bg-[#F7E7C8]/80 hover:bg-[#F7E7C8] text-[#1A1816] cursor-pointer'
                                        }`}
                                      >
                                        <span
                                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                            isPicked ? 'bg-[#0891B2] text-white' : 'bg-white text-transparent'
                                          }`}
                                        >
                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        </span>
                                        <span>{sg.fullName}</span>
                                        {sg.age ? (
                                          <span className={`text-[10px] font-semibold ${isPicked ? 'text-white/80' : 'text-[#5C564E]'}`}>
                                            · {sg.age}
                                          </span>
                                        ) : null}
                                        {sg.relationship && (
                                          <span className={`text-[10px] font-semibold uppercase ${isPicked ? 'text-[#F7E7C8]' : 'text-[#5C564E]'}`}>
                                            {sg.relationship}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {coGuestError && (
                              <p className="text-[11px] font-semibold text-[#B45309] flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{coGuestError}</span>
                              </p>
                            )}

                            {/* Exact guestCount - 1 Co-Traveller Slot Cards */}
                            <div className="space-y-3">
                              {coGuests.map((cg, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-2xl bg-[#FAF9F6] p-4 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1816]">
                                        Guest {idx + 2}
                                      </span>
                                      {cg.savedGuestId && (
                                        <span className="px-2 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold">
                                          From Profile
                                        </span>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCoGuestSlot(idx)}
                                      className="text-[11px] font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                                      aria-label={`Remove guest ${idx + 2}`}
                                    >
                                      Remove ticket
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                                    <div className="sm:col-span-8">
                                      <label
                                        htmlFor={`co-guest-name-${idx}`}
                                        className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1"
                                      >
                                        Full Name <span className="text-[#0891B2]">*</span>
                                      </label>
                                      <input
                                        id={`co-guest-name-${idx}`}
                                        type="text"
                                        required
                                        placeholder={`Name of Guest ${idx + 2}`}
                                        value={cg.fullName}
                                        onChange={(e) =>
                                          handleUpdateCoGuest(idx, { fullName: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1A1816]/10 focus:border-[#1A1816]/35 focus:outline-none text-xs sm:text-sm font-medium text-[#1A1816]"
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label
                                        htmlFor={`co-guest-age-${idx}`}
                                        className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1"
                                      >
                                        Age <span className="text-[#0891B2]">*</span>
                                      </label>
                                      <input
                                        id={`co-guest-age-${idx}`}
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={120}
                                        required
                                        placeholder="e.g. 24"
                                        value={cg.age}
                                        onChange={(e) =>
                                          handleUpdateCoGuest(idx, {
                                            age: e.target.value.replace(/\D/g, '').slice(0, 3)
                                          })
                                        }
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1A1816]/10 focus:border-[#1A1816]/35 focus:outline-none text-xs sm:text-sm font-medium text-[#1A1816]"
                                      />
                                    </div>
                                  </div>

                                  {/* Only offer "Save to Profile" for guests not already in Profile */}
                                  {!cg.savedGuestId && (
                                    <div className="space-y-2.5 pt-1">
                                      <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={Boolean(cg.saveToProfile)}
                                        onClick={() =>
                                          handleUpdateCoGuest(idx, { saveToProfile: !cg.saveToProfile })
                                        }
                                        className="inline-flex items-center gap-2 text-[11px] font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                                      >
                                        <span
                                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors ${
                                            cg.saveToProfile
                                              ? 'bg-[#0891B2] text-white'
                                              : 'bg-white border border-[#1A1816]/20 text-transparent'
                                          }`}
                                        >
                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        </span>
                                        <UserPlus className="w-3.5 h-3.5 text-[#0891B2]" />
                                        <span>Save to Profile for next time</span>
                                      </button>

                                      {cg.saveToProfile && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                          <div className="flex items-center rounded-xl bg-white border border-[#1A1816]/10 overflow-hidden focus-within:border-[#1A1816]/35">
                                            <span className="px-2.5 py-2 bg-[#EFECE6]/70 text-[11px] font-bold text-[#1A1816]">
                                              +91
                                            </span>
                                            <input
                                              type="tel"
                                              inputMode="numeric"
                                              maxLength={10}
                                              placeholder="10-digit mobile *"
                                              value={String(cg.mobileNumber || '').replace(/^\+91\s*/, '').replace(/\D/g, '')}
                                              onChange={(e) =>
                                                handleUpdateCoGuest(idx, {
                                                  mobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10)
                                                })
                                              }
                                              className="flex-1 px-3 py-2 text-xs font-medium text-[#1A1816] focus:outline-none"
                                            />
                                          </div>
                                          <div className="flex flex-wrap gap-1.5 items-center">
                                            {RELATIONSHIP_OPTIONS.map((rel) => (
                                              <button
                                                key={rel}
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateCoGuest(idx, { relationshipType: rel })
                                                }
                                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                                                  cg.relationshipType === rel
                                                    ? 'bg-[#1A1816] text-white'
                                                    : 'bg-white text-[#5C564E] hover:text-[#1A1816]'
                                                }`}
                                              >
                                                {rel}
                                              </button>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Card 2: Secure Payment via Razorpay (Zero Duplicate Fake Forms) */}
                  <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3 gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                        02. Secure Checkout
                      </span>
                      <span className="text-[11px] text-[#0891B2] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Powered by Razorpay
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#EFECE6]/55 p-4 space-y-3">
                      <p className="text-xs sm:text-sm font-medium text-[#1A1816] leading-relaxed">
                        Click below to open Razorpay’s secure checkout popup and pay with whichever method you prefer—no need to enter card or UPI details twice.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {RAZORPAY_METHODS.map((method) => (
                          <span
                            key={method}
                            className="px-3 py-1 rounded-full bg-white text-[11px] font-bold text-[#1A1816]"
                          >
                            {method}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Custom Matte Checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={acceptedWaiver}
                      onClick={() => setAcceptedWaiver((v) => !v)}
                      className="w-full pt-2 flex items-start gap-3 text-left cursor-pointer"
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
                        <span className="text-[#0891B2] font-bold">*</span>
                      </span>
                    </button>
                  </div>

                  {formError && (
                    <div className="p-3.5 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Full-Width Primary CTA Pill (locks gracefully if 5-min hold expires) */}
                  {isHoldExpired ? (
                    <div className="rounded-[24px] bg-[#F7E7C8] p-5 flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-[#1A1816]">
                        Checkout time expired. Taking you back to the experience...
                      </p>
                      <button
                        type="button"
                        onClick={() => onBack?.()}
                        className="px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                      >
                        Go Back
                      </button>
                    </div>
                  ) : (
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
                            {`Pay ₹${total} & Get Pass`}
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
                        </>
                      )}
                    </button>
                  )}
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

                        <div className="pt-2 border-t border-[#1A1816]/10 flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#1A1816] truncate">
                            Admit:{' '}
                            {[
                              attendeeName.trim() || 'Guest',
                              ...coGuests.map(formatCoGuestLabel).filter(Boolean)
                            ].join(', ')}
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
                    {coGuests.map(formatCoGuestLabel).filter(Boolean).length > 0 && (
                      <div className="col-span-2 sm:col-span-3 pt-2 border-t border-[#1A1816]/10">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                          Co-Travellers
                        </span>
                        <span className="font-bold text-[#1A1816]">
                          {coGuests.map(formatCoGuestLabel).filter(Boolean).join(', ')}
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
    </div>
  );
};
