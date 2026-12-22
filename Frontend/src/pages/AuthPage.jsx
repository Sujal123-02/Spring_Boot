import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowRight, AlertCircle, Sparkles, Phone, Mail, CheckCircle2, RefreshCw, X
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { BrandLogo } from '../components/BrandLogo';
import { InputOTP } from '../components/watermelon/InputOTP';
import { useAuth } from '../context/AuthContext';

const AUTH_SHOWCASE_SLIDES = [
  {
    src: '/media/real-boardgames.jpg',
    alt: 'Friends playing Azul tiles around a warm wooden table',
    label: 'Board Game Social · Sat 6:00 PM · Koregaon Park'
  },
  {
    src: '/media/real-kayak.jpg',
    alt: 'Kayaking peacefully on a calm mountain lake at golden hour',
    label: 'Mulshi Kayak & Jam · Sun 4:00 PM · Mulshi Lake'
  },
  {
    src: '/media/real-pourover.jpg',
    alt: 'Morning gooseneck kettle pour-over coffee brewing on warm wood',
    label: 'Pour-Over & Walk · Sat 7:30 AM · Kasba Peth'
  },
  {
    src: '/media/real-supper.jpg',
    alt: 'Friends gathered around a warm candlelit supper table',
    label: 'Local Supper Circle · Sun 7:00 PM · Bandra West'
  }
];

export const AuthPage = ({
  initialMode = 'signin',
  onBack,
  onLoginSuccess,
  onAuthRouteSync
}) => {
  const { authNotice, setAuthNotice, sendOtp, verifyOtp, authenticateWithGoogle, loginAsDemo } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [authMode, setAuthMode] = useState(initialMode === 'signup' ? 'signup' : 'signin');
  const [noticeVisible, setNoticeVisible] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  // Step machine: 'choose' (3 option boxes) -> 'input' (phone/email + continue) -> 'otp' (6-digit OTP + verify)
  const [step, setStep] = useState('choose');
  const [authMethod, setAuthMethod] = useState(null); // null | 'phone' | 'email'

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % AUTH_SHOWCASE_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [prefersReducedMotion]);

  // Form Fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  // Async & Resend Timer States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setAuthMode(initialMode === 'signup' ? 'signup' : 'signin');
    setStep('choose');
    setAuthMethod(null);
    setOtp('');
    setResendTimer(0);
    setErrors({});
  }, [initialMode]);

  useEffect(() => {
    if (!authNotice) {
      setNoticeVisible(false);
      return;
    }
    setNoticeVisible(false);
    const delay = prefersReducedMotion ? 0 : 320;
    const timer = setTimeout(() => setNoticeVisible(true), delay);
    return () => clearTimeout(timer);
  }, [authNotice, prefersReducedMotion]);

  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendTimer]);

  const isSignup = authMode === 'signup';

  const handleModeSwitch = (nextMode) => {
    setAuthMode(nextMode);
    setStep('choose');
    setAuthMethod(null);
    setOtp('');
    setResendTimer(0);
    setErrors({});
    onAuthRouteSync?.(nextMode, 'USER');
  };

  const handleSelectMethod = (method) => {
    setAuthMethod(method);
    setStep('input');
    setOtp('');
    setErrors({});
  };

  const handleBackToChoices = () => {
    setStep('choose');
    setAuthMethod(null);
    setOtp('');
    setResendTimer(0);
    setErrors({});
  };

  const handleGoogleAuth = async () => {
    setErrors({});
    setIsSubmitting(true);
    try {
      const loggedInUser = await authenticateWithGoogle({ role: 'USER', mode: authMode });
      onLoginSuccess?.(loggedInUser);
    } catch (err) {
      setErrors({ form: err?.message || 'Unable to start Google sign-in.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateNameField = (value, label) => {
    const trimmed = value.trim();
    if (!trimmed) return `${label} is required.`;
    if (trimmed.length < 2 || trimmed.length > 50) {
      return `${label} must be between 2 and 50 characters.`;
    }
    if (!/^[A-Za-z]+$/.test(trimmed)) {
      return `${label} must contain letters only.`;
    }
    return null;
  };

  const validatePhone = (value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) return 'Mobile number is required.';
    if (cleaned.length !== 10) return 'Enter a valid 10-digit mobile number.';
    if (/^(\d)\1{9}$/.test(cleaned)) {
      return 'Please enter a valid mobile number (repeated digits not allowed).';
    }
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      return 'Mobile number must start with 6, 7, 8, or 9.';
    }
    return null;
  };

  const validateEmail = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return 'Email address is required.';
    if (trimmed.length > 150) return 'Email address must not exceed 150 characters.';
    if (!/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed)) {
      return 'Please enter a valid email address (e.g. name@example.com).';
    }
    return null;
  };

  const validateInputStep = () => {
    const nextErrors = {};
    if (isSignup) {
      const firstErr = validateNameField(firstName, 'First name');
      if (firstErr) nextErrors.firstName = firstErr;
      const lastErr = validateNameField(lastName, 'Last name');
      if (lastErr) nextErrors.lastName = lastErr;
    }

    if (authMethod === 'phone') {
      const phoneErr = validatePhone(phone);
      if (phoneErr) nextErrors.phone = phoneErr;
    } else if (authMethod === 'email') {
      const emailErr = validateEmail(email);
      if (emailErr) nextErrors.email = emailErr;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const getChannelAndTarget = () => ({
    channel: authMethod === 'phone' ? 'SMS' : 'EMAIL',
    target: authMethod === 'phone' ? phone.replace(/\D/g, '') : email.trim().toLowerCase()
  });

  const handleContinueSubmit = async (e) => {
    e.preventDefault();
    if (!validateInputStep()) return;

    const { channel, target } = getChannelAndTarget();
    setIsSubmitting(true);
    setErrors({});
    try {
      const res = await sendOtp({
        channel,
        target,
        purpose: authMode === 'signup' ? 'REGISTER' : 'LOGIN'
      });
      setOtp('');
      setStep('otp');
      setResendTimer(res?.cooldownSeconds || 30);
    } catch (err) {
      setErrors({ form: err?.message || 'Could not send verification code. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || isSubmitting || isResending) return;
    const { channel, target } = getChannelAndTarget();
    setIsResending(true);
    setErrors({});
    try {
      const res = await sendOtp({
        channel,
        target,
        purpose: authMode === 'signup' ? 'REGISTER' : 'LOGIN'
      });
      setOtp('');
      setResendTimer(res?.cooldownSeconds || 30);
    } catch (err) {
      setErrors({ form: err?.message || 'Failed to resend verification code.' });
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      setErrors({
        otp: !otp
          ? 'Please enter the 6-digit verification code.'
          : `Enter all 6 digits (${otp.length}/6 entered).`
      });
      return;
    }

    const { channel, target } = getChannelAndTarget();
    setIsSubmitting(true);
    setErrors({});
    try {
      const loggedInUser = await verifyOtp({
        mode: authMode,
        role: 'USER',
        channel,
        target,
        otp,
        firstName: isSignup ? firstName : '',
        lastName: isSignup ? lastName : ''
      });
      onLoginSuccess?.(loggedInUser);
    } catch (err) {
      setErrors({ otp: err?.message || 'Invalid or expired verification code.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = (demoRole = 'USER') => {
    const demoUser = loginAsDemo(demoRole);
    onLoginSuccess?.(demoUser);
  };

  const inputClass = (hasErr) =>
    `w-full bg-white border rounded-2xl px-4 py-3.5 text-sm text-[#1A1816] font-medium focus:outline-none transition-colors placeholder:text-[#5C564E]/60 ${hasErr
      ? 'border-[#C53030] bg-[#FFF5F5]'
      : 'border-[#1A1816]/12 focus:border-[#1A1816]'
    }`;
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  const headlineText =
    step === 'otp'
      ? 'Verify your code.'
      : isSignup
        ? 'Create your account.'
        : 'Welcome back.';

  const subtitleText =
    step === 'otp'
      ? `Enter the 6-digit code sent to ${authMethod === 'phone' ? `+91 ${phone}` : email.trim()
      }.`
      : isSignup
        ? 'Join small-group Saturday & Sunday gatherings across Pune & Mumbai.'
        : 'Sign in to discover gatherings and access your passes.';

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF9F6] selection:bg-[#00A8C6] selection:text-white">
      {/* ================================================================= */}
      {/* LEFT COLUMN (lg:col-span-6): REAL PHOTO REEL + COMPASS STAMP       */}
      {/* ================================================================= */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-[#1A1816] text-white">
        {/* Full-Bleed Real Photography Crossfade */}
        <AnimatePresence mode="sync">
          <motion.img
            key={AUTH_SHOWCASE_SLIDES[slideIndex].src}
            src={AUTH_SHOWCASE_SLIDES[slideIndex].src}
            alt={AUTH_SHOWCASE_SLIDES[slideIndex].alt}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.9, ease: 'easeInOut' },
              scale: { duration: 5.2, ease: 'easeOut' }
            }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        </AnimatePresence>

        {/* Stronger Warm Top & Bottom Scrim (Crisp contrast on bright photos) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/92 via-[#1A1816]/40 to-[#1A1816]/45 pointer-events-none"
        />

        {/* Top Bar: Single White Brand Mark + Rotating Circular Compass Stamp */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className="cursor-pointer">
            <BrandLogo variant="light" size="lg" showSubtitle={false} />
          </button>

          {/* Rotating Circular Compass / Stamp Badge */}
          <div
            className="relative w-16 h-16 rounded-full bg-[#1A1816]/35 backdrop-blur-xs flex items-center justify-center shrink-0"
            aria-label="Pune and Mumbai Saturday and Sunday"
          >
            <svg
              viewBox="0 0 64 64"
              className={`w-16 h-16 ${prefersReducedMotion ? '' : 'animate-[spin_18s_linear_infinite]'
                }`}
              aria-hidden="true"
            >
              <defs>
                <path
                  id="weekend-compass-ring"
                  d="M 32, 32 m -23, 0 a 23,23 0 1,1 46,0 a 23,23 0 1,1 -46,0"
                />
              </defs>
              <text
                fill="rgba(255,255,255,0.9)"
                fontSize="5.8"
                fontWeight="700"
                letterSpacing="1.65"
              >
                <textPath href="#weekend-compass-ring" startOffset="0%">
                  PUNE • MUMBAI • SAT &amp; SUN •
                </textPath>
              </text>
            </svg>

            {/* Center Compass Needle */}
            <svg
              viewBox="0 0 24 24"
              className={`w-5 h-5 absolute transition-transform duration-500 ease-out ${isSignup ? 'rotate-180' : 'rotate-0'
                }`}
              aria-hidden="true"
            >
              <polygon points="12,3 15,12 12,10.5 9,12" fill="#00A8C6" />
              <polygon points="12,21 15,12 12,13.5 9,12" fill="#F7E7C8" />
              <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
            </svg>
          </div>
        </div>

        {/* Bottom Bold Typography + Live Slide Caption */}
        <div className="relative z-10 max-w-xl space-y-5">
          <div>
            <h2 className="font-hero-display text-4xl xl:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] text-white">
              Your weekends,
              <br />
              <span className="text-[#F7E7C8]">offline &amp; real.</span>
            </h2>

            <div className="text-white/85 text-sm font-medium mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>Small circles (8–14)</span>
              <span className="text-white/40">·</span>
              <span>Solo-friendly</span>
              <span className="text-white/40">·</span>
              <span>Vetted hosts</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/15">
            <span className="text-xs font-semibold text-[#F7E7C8] inline-flex items-center gap-2 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6] shrink-0" />
              <span className="truncate">{AUTH_SHOWCASE_SLIDES[slideIndex].label}</span>
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {AUTH_SHOWCASE_SLIDES.map((s, idx) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`View slide ${idx + 1}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === slideIndex ? 'w-6 bg-[#F7E7C8]' : 'w-2 bg-white/60 hover:bg-white/90'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* RIGHT COLUMN (lg:col-span-6): INTERACTIVE COMPASS SWITCH FORM     */}
      {/* ================================================================= */}
      <div className="lg:col-span-6 min-h-screen flex flex-col justify-between px-6 sm:px-12 py-8 bg-[#FAF9F6]">
        {/* Top Bar: Mobile-only logo + Back pill */}
        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className="lg:hidden cursor-pointer">
            <BrandLogo variant="default" size="sm" showSubtitle={false} />
          </button>
          <div className="hidden lg:block" />

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816] rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to exploring</span>
          </button>
        </div>

        {/* Centered Form Container */}
        <div className="w-full max-w-[420px] mx-auto my-auto py-8">
          <AnimatePresence>
            {authNotice && noticeVisible && (
              <motion.div
                key="auth-notice-banner"
                initial={prefersReducedMotion ? false : { opacity: 0, y: -14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.96 }}
                transition={{
                  opacity: { duration: 0.25 },
                  y: { type: 'spring', stiffness: 420, damping: 26 },
                  scale: { type: 'spring', stiffness: 420, damping: 26 }
                }}
                className="mb-6 rounded-2xl bg-[#F7E7C8] border border-[#F7E7C8] text-[#1A1816] px-4 py-3.5 flex items-start gap-3 focus:outline-none"
              >
                <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00A8C6]/15">
                  {!prefersReducedMotion && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00A8C6]/45" />
                  )}
                  <Sparkles className="relative w-3.5 h-3.5 text-[#00A8C6]" />
                </span>
                <div className="flex-1 text-xs leading-relaxed">
                  <span className="font-bold text-[#1A1816]">{authNotice}</span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={() => setAuthNotice('')}
                  className="text-[#5C564E] hover:text-[#1A1816] p-0.5 rounded-full transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tactile 3D Miniature Object + Crossfading Headline */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${authMode}-${step}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="space-y-3 mb-6"
            >
              <div className="flex items-center gap-3">
                <img
                  src={
                    step === 'otp'
                      ? '/media/icons/3d-envelope.jpg'
                      : isSignup
                        ? '/media/icons/3d-balloon.jpg'
                        : '/media/icons/3d-globe.jpg'
                  }
                  alt=""
                  className="w-14 h-14 object-contain mix-blend-multiply brightness-[1.05] contrast-[1.08] -ml-1 select-none pointer-events-none shrink-0"
                />
                <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#1A1816]">
                  {step === 'otp' ? 'Check Your Inbox' : isSignup ? 'New Explorer' : 'Welcome Back'}
                </span>
              </div>

              <div className="space-y-1">
                <h1 className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] tracking-tight">
                  {headlineText}
                </h1>
                <p className="text-sm text-[#5C564E] leading-relaxed">
                  {subtitleText}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Animated Sign In / Create Account Switcher */}
          <div
            role="tablist"
            aria-label="Authentication Mode"
            className="bg-[#EFECE6] rounded-full p-1.5 relative grid grid-cols-2 items-center mb-7"
          >
            <span
              aria-hidden="true"
              className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${isSignup ? 'translate-x-full bg-[#00A8C6]' : 'translate-x-0 bg-[#1A1816]'
                }`}
            />

            <span
              aria-hidden="true"
              className="w-6 h-6 rounded-full bg-white ring-2 ring-[#FAF9F6] flex items-center justify-center absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none"
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isSignup ? 'rotate-[135deg]' : 'rotate-[-45deg]'
                }`}
              >
                <polygon points="12,3 15,12 12,10.5 9,12" fill="#00A8C6" />
                <polygon points="12,21 15,12 12,13.5 9,12" fill="#1A1816" />
                <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
              </svg>
            </span>

            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              onClick={() => handleModeSwitch('signin')}
              className={`relative z-10 py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold text-center transition-colors duration-200 cursor-pointer ${!isSignup ? 'text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
                }`}
            >
              Sign In
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              onClick={() => handleModeSwitch('signup')}
              className={`relative z-10 py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold text-center transition-colors duration-200 cursor-pointer ${isSignup ? 'text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
                }`}
            >
              Create Account
            </button>
          </div>

          {errors.form && (
            <div className="mb-4 rounded-2xl border border-[#C53030]/25 bg-[#FFF5F5] px-4 py-3 text-xs font-semibold text-[#C53030] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          {/* Step-Driven Auth Flow */}
          <AnimatePresence mode="wait">
            {step === 'choose' && (
              <motion.div
                key="auth-step-choose"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="space-y-3"
              >
                {/* 1. Continue with Google */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleGoogleAuth}
                  className="group w-full bg-white border border-[#1A1816]/12 hover:border-[#1A1816]/30 hover:-translate-y-0.5 rounded-2xl px-4 py-3.5 text-sm font-semibold text-[#1A1816] flex items-center justify-between transition-all disabled:opacity-60 cursor-pointer"
                >
                  <span className="flex items-center gap-3.5">
                    <span className="w-8 h-8 rounded-xl bg-[#FAF9F6] flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                    </span>
                    <span className="flex items-center gap-2">
                      <span>Continue with Google</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[9px] font-extrabold uppercase tracking-wider text-[#1A1816]">
                        Fastest
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#5C564E] group-hover:text-[#1A1816] group-hover:translate-x-0.5 transition-all" />
                </button>

                {/* 2. Continue with Number */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSelectMethod('phone')}
                  className="group w-full bg-white border border-[#1A1816]/12 hover:border-[#1A1816]/30 hover:-translate-y-0.5 rounded-2xl px-4 py-3.5 text-sm font-semibold text-[#1A1816] flex items-center justify-between transition-all disabled:opacity-60 cursor-pointer"
                >
                  <span className="flex items-center gap-3.5">
                    <span className="w-8 h-8 rounded-xl bg-[#00A8C6]/12 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-[#00A8C6] shrink-0" />
                    </span>
                    <span>Continue with Number</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#5C564E] group-hover:text-[#1A1816] group-hover:translate-x-0.5 transition-all" />
                </button>

                {/* 3. Continue with Email */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSelectMethod('email')}
                  className="group w-full bg-white border border-[#1A1816]/12 hover:border-[#1A1816]/30 hover:-translate-y-0.5 rounded-2xl px-4 py-3.5 text-sm font-semibold text-[#1A1816] flex items-center justify-between transition-all disabled:opacity-60 cursor-pointer"
                >
                  <span className="flex items-center gap-3.5">
                    <img
                      src="/media/icons/3d-envelope.jpg"
                      alt=""
                      className="w-8 h-8 object-contain mix-blend-multiply brightness-[1.05] contrast-[1.08] shrink-0 pointer-events-none"
                    />
                    <span>Continue with Email</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#5C564E] group-hover:text-[#1A1816] group-hover:translate-x-0.5 transition-all" />
                </button>

                {/* Clean Consumer Trust Line */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#5C564E]">
                  <span>No password needed</span>
                  <span className="text-[#1A1816]/20">·</span>
                  <span>Instant 6-digit OTP</span>
                  <span className="text-[#1A1816]/20">·</span>
                  <span>Free to explore</span>
                </div>
              </motion.div>
            )}

            {step === 'input' && (
              <motion.form
                key={`auth-step-input-${authMethod}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onSubmit={handleContinueSubmit}
                noValidate
                className="space-y-4"
              >
                <button
                  type="button"
                  onClick={handleBackToChoices}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isSignup ? 'All sign-up options' : 'All sign-in options'}</span>
                </button>

                {isSignup && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>First Name</label>
                      <input
                        type="text"
                        autoFocus
                        placeholder="First name"
                        value={firstName}
                        onChange={(e) => {
                          setFirstName(e.target.value);
                          if (errors.firstName) {
                            setErrors((prev) => ({ ...prev, firstName: null }));
                          }
                        }}
                        className={inputClass(Boolean(errors.firstName))}
                      />
                      {errors.firstName && (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.firstName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Last Name</label>
                      <input
                        type="text"
                        placeholder="Last name"
                        value={lastName}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          if (errors.lastName) {
                            setErrors((prev) => ({ ...prev, lastName: null }));
                          }
                        }}
                        className={inputClass(Boolean(errors.lastName))}
                      />
                      {errors.lastName && (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.lastName}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {authMethod === 'phone' ? (
                  <div>
                    <label className={labelClass}>Mobile Number</label>
                    <div
                      className={`flex items-center rounded-2xl border bg-white overflow-hidden transition-colors ${errors.phone
                        ? 'border-[#C53030] bg-[#FFF5F5]'
                        : 'border-[#1A1816]/12 focus-within:border-[#1A1816]'
                        }`}
                    >
                      <span className="px-4 py-3.5 bg-[#EFECE6]/70 border-r border-[#1A1816]/12 text-sm font-bold text-[#1A1816] select-none">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        autoFocus={!isSignup}
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setPhone(digitsOnly);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: null }));
                        }}
                        className="w-full px-4 py-3.5 text-sm font-medium text-[#1A1816] bg-transparent focus:outline-none placeholder:text-[#5C564E]/60"
                      />
                    </div>
                    {errors.phone ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.phone}</span>
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-[#5C564E]">
                        We'll send a 6-digit verification code via SMS.
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input
                      type="email"
                      autoFocus={!isSignup}
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                      }}
                      className={inputClass(Boolean(errors.email))}
                    />
                    {errors.email ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.email}</span>
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-[#5C564E]">
                        We'll send a 6-digit verification code to your inbox.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`group w-full py-4 px-6 rounded-full text-white font-semibold text-sm sm:text-base mt-2 flex items-center justify-center gap-2 transition-colors duration-200 disabled:opacity-60 cursor-pointer ${isSignup
                    ? 'bg-[#00A8C6] hover:bg-[#0092AD]'
                    : 'bg-[#1A1816] hover:bg-[#2C2825]'
                    }`}
                >
                  <span>{isSubmitting ? 'Sending code...' : 'Continue'}</span>
                  <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
                </button>
              </motion.form>
            )}

            {step === 'otp' && (
              <motion.form
                key="auth-step-otp"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onSubmit={handleVerifySubmit}
                noValidate
                className="space-y-5"
              >
                <div className="bg-white border border-[#1A1816]/12 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#1A1816] flex items-center gap-2 truncate">
                    <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0" />
                    <span className="truncate">
                      {authMethod === 'phone' ? `+91 ${phone}` : email.trim()}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('input');
                      setOtp('');
                      setErrors({});
                    }}
                    className="text-xs font-bold text-[#1A1816] hover:text-[#00A8C6] underline underline-offset-4 shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <label className={`${labelClass} text-center mb-2.5`}>
                    6-Digit Verification Code
                  </label>
                  <InputOTP
                    length={6}
                    value={otp}
                    autoFocus
                    disabled={isSubmitting || isResending}
                    hasError={Boolean(errors.otp)}
                    onChange={(val) => {
                      setOtp(val);
                      if (errors.otp) setErrors((prev) => ({ ...prev, otp: null }));
                    }}
                  />
                  {errors.otp && (
                    <p className="mt-2.5 text-[11px] font-semibold text-[#C53030] flex items-center justify-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.otp}</span>
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-[#5C564E]">
                  {resendTimer > 0 ? (
                    <span>Resend code in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting || isResending}
                      onClick={handleResendOtp}
                      className="inline-flex items-center gap-1.5 font-bold text-[#1A1816] hover:text-[#00A8C6] underline underline-offset-4 disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                      <span>{isResending ? 'Sending code...' : 'Resend code'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isResending}
                  className={`group w-full py-4 px-6 rounded-full text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors duration-200 disabled:opacity-60 cursor-pointer ${isSignup
                    ? 'bg-[#00A8C6] hover:bg-[#0092AD]'
                    : 'bg-[#1A1816] hover:bg-[#2C2825]'
                    }`}
                >
                  <span>
                    {isSubmitting
                      ? 'Verifying...'
                      : isSignup
                        ? 'Verify & Create Account'
                        : 'Verify & Sign In'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Natural Sign In / Create Account Link */}
          <p className="text-center text-sm text-[#5C564E] mt-5">
            {authMode === 'signin' ? (
              <>
                New to Weekend?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className="font-bold text-[#1A1816] hover:text-[#00A8C6] underline underline-offset-4 cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className="font-bold text-[#1A1816] hover:text-[#00A8C6] underline underline-offset-4 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>

          {/* Subtle Demo Access */}
          <div className="border-t border-[#1A1816]/10 mt-6 pt-5 flex items-center justify-between gap-3">
            <span className="text-xs text-[#5C564E]">Quick preview:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('USER')}
                className="px-3.5 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816]/35 text-xs font-medium text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer"
              >
                Demo Guest
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('HOST')}
                className="px-3.5 py-1.5 rounded-full border border-[#00A8C6]/35 hover:border-[#00A8C6] text-xs font-medium text-[#007B91] hover:text-[#00A8C6] transition-colors cursor-pointer"
              >
                Demo Host
              </button>
            </div>
          </div>
        </div>

        {/* Clean Bottom Footer */}
        <div className="text-center text-xs text-[#5C564E]">
          Weekend Experiences · Pune &amp; Mumbai
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
