import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowRight, AlertCircle, Eye, EyeOff, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export const AuthPage = ({
  initialRole = 'USER',
  initialMode = 'signin',
  onBack,
  onLoginSuccess,
  onAuthRouteSync
}) => {
  const { authNotice, authenticateWithBackend, loginAsDemo } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [role, setRole] = useState(initialRole === 'HOST' ? 'HOST' : 'USER');
  const [authMode, setAuthMode] = useState(initialMode === 'signup' ? 'signup' : 'signin');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setRole(initialRole === 'HOST' ? 'HOST' : 'USER');
  }, [initialRole]);

  useEffect(() => {
    setAuthMode(initialMode === 'signup' ? 'signup' : 'signin');
  }, [initialMode]);

  const isHost = role === 'HOST';

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setErrors({});
    onAuthRouteSync?.(authMode, nextRole);
  };

  const handleModeSwitch = (nextMode) => {
    setAuthMode(nextMode);
    setErrors({});
    onAuthRouteSync?.(nextMode, role);
  };

  const validate = () => {
    const nextErrors = {};
    if (authMode === 'signup' && (!name.trim() || name.trim().length < 2)) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const loggedInUser = await authenticateWithBackend({
        mode: authMode,
        name,
        email,
        password,
        role
      });
      onLoginSuccess?.(loggedInUser);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = (demoRole) => {
    const demoUser = loginAsDemo(demoRole);
    onLoginSuccess?.(demoUser);
  };

  const inputClass =
    'w-full bg-white border border-[#1A1816]/12 focus:border-[#1A1816] rounded-2xl px-4 py-3.5 text-sm text-[#1A1816] font-medium focus:outline-none transition-colors placeholder:text-[#5C564E]/60';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  const headlineText =
    authMode === 'signup'
      ? 'Create your account.'
      : isHost
        ? 'Enter Host Studio.'
        : 'Welcome back.';

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF9F6] selection:bg-[#00A8C6] selection:text-white">
      {/* ================================================================= */}
      {/* LEFT COLUMN (lg:col-span-6): FULL-BLEED PHOTO + COMPASS STAMP     */}
      {/* ================================================================= */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-[#1A1816] text-white">
        {/* Full-Bleed Crossfading Candid Photography */}
        <AnimatePresence mode="wait">
          <motion.img
            key={role}
            src={isHost ? '/media/host-community.jpg' : '/media/exp-boardgames.jpg'}
            alt={
              isHost
                ? 'Local host preparing a pottery and coffee workshop table'
                : 'Friends gathered over coffee and weekend board games'
            }
            initial={prefersReducedMotion ? false : { opacity: 0.45, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        </AnimatePresence>

        {/* Clean Warm Bottom-Only Scrim (Upper photo stays bright & sunlit) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/85 via-[#1A1816]/25 to-transparent pointer-events-none"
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
              className={`w-16 h-16 ${
                prefersReducedMotion ? '' : 'animate-[spin_18s_linear_infinite]'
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

            {/* Center Compass Needle (Rotates 180deg on Guest <-> Host switch) */}
            <svg
              viewBox="0 0 24 24"
              className={`w-5 h-5 absolute transition-transform duration-500 ease-out ${
                isHost ? 'rotate-180' : 'rotate-0'
              }`}
              aria-hidden="true"
            >
              <polygon points="12,3 15,12 12,10.5 9,12" fill="#00A8C6" />
              <polygon points="12,21 15,12 12,13.5 9,12" fill="#F7E7C8" />
              <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
            </svg>
          </div>
        </div>

        {/* Bottom Bold Typography */}
        <div className="relative z-10 max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={`hero-copy-${role}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <h2 className="font-hero-display text-4xl xl:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] text-white">
                {isHost ? (
                  <>
                    Turn your craft into
                    <br />
                    <span className="text-[#00A8C6]">a weekend ritual.</span>
                  </>
                ) : (
                  <>
                    Your weekends,
                    <br />
                    <span className="text-[#F7E7C8]">offline &amp; real.</span>
                  </>
                )}
              </h2>

              <div className="text-white/85 text-sm font-medium mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {isHost ? (
                  <>
                    <span>₹0 Founding fee</span>
                    <span className="text-white/40">·</span>
                    <span>1-tap check-in</span>
                    <span className="text-white/40">·</span>
                    <span>Monday UPI payouts</span>
                  </>
                ) : (
                  <>
                    <span>Small circles (8–14)</span>
                    <span className="text-white/40">·</span>
                    <span>Solo-friendly</span>
                    <span className="text-white/40">·</span>
                    <span>Vetted hosts</span>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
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
          {authNotice && (
            <div className="bg-[#F7E7C8] rounded-2xl px-4 py-3 text-xs font-bold text-[#1A1816] flex items-center gap-2.5 mb-5">
              <Sparkles className="w-4 h-4 text-[#00A8C6] shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Crossfading Headline + Subtitle */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${authMode}-${role}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="space-y-1.5 mb-6"
            >
              <h1 className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] tracking-tight">
                {headlineText}
              </h1>
              <p className="text-sm text-[#5C564E]">
                {isHost
                  ? 'Run cohorts, waitlists, and on-site check-ins in one studio.'
                  : 'Discover small-group Saturday & Sunday gatherings in your city.'}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Interactive Animated Compass Role Switcher */}
          <div
            role="tablist"
            aria-label="Account Type"
            className="bg-[#EFECE6] rounded-full p-1.5 relative grid grid-cols-2 items-center mb-7"
          >
            {/* Spring-like Sliding Active Pill */}
            <span
              aria-hidden="true"
              className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                isHost ? 'translate-x-full bg-[#00A8C6]' : 'translate-x-0 bg-[#1A1816]'
              }`}
            />

            {/* Center Rotating Compass Needle Badge */}
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none"
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isHost ? 'rotate-[135deg]' : 'rotate-[-45deg]'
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
              aria-selected={!isHost}
              onClick={() => handleRoleSwitch('USER')}
              className={`relative z-10 py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold text-center transition-colors duration-200 cursor-pointer ${
                !isHost ? 'text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              Join as Guest
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={isHost}
              onClick={() => handleRoleSwitch('HOST')}
              className={`relative z-10 py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold text-center transition-colors duration-200 cursor-pointer ${
                isHost ? 'text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              Host Studio
            </button>
          </div>

          {/* Form Fields */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  placeholder="Parth Deshmukh"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                  }}
                  className={inputClass}
                />
                {errors.name && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className={labelClass}>Email Address</label>
              <input
                type="email"
                placeholder={isHost ? 'you@studio.com' : 'you@example.com'}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                }}
                className={inputClass}
              />
              {errors.email && (
                <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                  }}
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`group w-full py-4 px-6 rounded-full text-white font-semibold text-sm sm:text-base mt-2 flex items-center justify-center gap-2 transition-colors duration-200 disabled:opacity-60 cursor-pointer ${
                isHost
                  ? 'bg-[#00A8C6] hover:bg-[#0092AD]'
                  : 'bg-[#1A1816] hover:bg-[#2C2825]'
              }`}
            >
              <span>
                {isSubmitting
                  ? 'Signing in...'
                  : isHost
                    ? 'Enter Host Studio'
                    : 'Continue as Guest'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-1 transition-transform duration-150" />
            </button>
          </form>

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
                className="px-3.5 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#00A8C6] text-xs font-medium text-[#5C564E] hover:text-[#00A8C6] transition-colors cursor-pointer"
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
