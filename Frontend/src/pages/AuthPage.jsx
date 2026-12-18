import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowRight, AlertCircle, Check, Eye, EyeOff, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
    'w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-sm text-[#1A1816] font-medium transition-colors';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF9F6] selection:bg-[#00A8C6] selection:text-white">
      {/* ================================================================= */}
      {/* LEFT COLUMN (lg:col-span-6): DYNAMIC ROLE SHOWCASE                */}
      {/* ================================================================= */}
      <div
        className={`hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 xl:p-14 overflow-hidden transition-colors duration-300 ${
          isHost ? 'bg-[#00A8C6] text-white' : 'bg-[#F7E7C8] text-[#1A1816]'
        }`}
      >
        {/* Subtle tonal sculptural W wave motif in Host Mode */}
        {isHost && (
          <svg
            aria-hidden="true"
            viewBox="0 0 640 320"
            fill="none"
            className="pointer-events-none absolute -right-12 -bottom-10 w-[560px] h-auto opacity-20"
          >
            <path
              d="M16 40C72 220 120 276 168 276C216 276 254 110 310 110C366 110 398 276 452 276C506 276 558 140 624 44"
              stroke="#FFFFFF"
              strokeWidth="62"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Top Header */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className="cursor-pointer">
            <BrandLogo variant={isHost ? 'light' : 'default'} size="lg" showSubtitle={false} />
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
              isHost ? 'bg-white/20 text-white' : 'bg-white text-[#1A1816]'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isHost ? 'bg-[#F7E7C8]' : 'bg-[#00A8C6]'}`} />
            {isHost ? 'Founding Hosts · Pune & Mumbai' : 'Pune & Mumbai'}
          </span>
        </div>

        {/* Center Photo + Headline + 3 Perks */}
        <div className="relative z-10 my-auto py-8 space-y-6 max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={role}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="space-y-6"
            >
              <div className="rounded-[28px] overflow-hidden aspect-[16/9] bg-[#EFECE6]/40">
                <img
                  src={isHost ? '/media/host-community.jpg' : '/media/exp-boardgames.jpg'}
                  alt={isHost ? 'Local host preparing a weekend table' : 'Friends laughing over weekend board games'}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3">
                <span
                  className={`inline-block text-[11px] font-bold uppercase tracking-widest ${
                    isHost ? 'text-[#F7E7C8]' : 'text-[#5C564E]'
                  }`}
                >
                  {isHost ? 'Organizer Studio' : 'Weekend Experiences'}
                </span>

                <h2 className="font-hero-display text-3xl xl:text-5xl font-extrabold leading-[1.04] tracking-tight">
                  {isHost ? (
                    <>Turn your craft into a weekend ritual.</>
                  ) : (
                    <>
                      Your weekends,{' '}
                      <span className="text-[#00A8C6]">offline &amp; real.</span>
                    </>
                  )}
                </h2>
              </div>

              <ul className="space-y-2.5 text-sm font-semibold">
                {(isHost
                  ? [
                      '₹0 platform fee for Founding Hosts',
                      'One-tap check-in & waitlist tools',
                      'Direct Monday UPI/Bank payouts'
                    ]
                  : [
                      'Small circles (8–14 guests)',
                      'Solo-friendly icebreakers',
                      'Vetted local hosts in Pune & Mumbai'
                    ]
                ).map((perk) => (
                  <li key={perk} className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        isHost ? 'bg-white text-[#00A8C6]' : 'bg-[#1A1816] text-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Honest Note */}
        <div
          className={`relative z-10 pt-5 border-t text-xs font-medium flex items-center justify-between ${
            isHost ? 'border-white/20 text-white/90' : 'border-[#1A1816]/10 text-[#5C564E]'
          }`}
        >
          <span>Every Saturday &amp; Sunday</span>
          <span>Pune &amp; Mumbai Cohorts</span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* RIGHT COLUMN (lg:col-span-6): CLEAN AUTH FORM ON #FAF9F6          */}
      {/* ================================================================= */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 min-h-screen bg-[#FAF9F6]">
        {/* Top Row: Wordmark + Back Link */}
        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className="cursor-pointer">
            <BrandLogo variant="default" size="sm" showSubtitle={false} />
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] px-3.5 py-2 rounded-full bg-[#EFECE6]/80 hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to exploring</span>
          </button>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[460px] mx-auto my-auto py-8 space-y-6">
          {/* Redirect / Route Guard Notice */}
          {authNotice && (
            <div className="bg-[#F7E7C8] rounded-2xl px-4 py-3 text-xs font-bold text-[#1A1816] flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#00A8C6] shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Header */}
          <div className="space-y-1">
            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
              {authMode === 'signin'
                ? isHost
                  ? 'Host Studio Sign In'
                  : 'Welcome Back'
                : isHost
                  ? 'Create a Host Account'
                  : 'Join Weekend'}
              <span className="text-[#00A8C6]">.</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5C564E]">
              {isHost
                ? 'Schedule cohorts, track seat fills, and run smooth check-ins.'
                : 'Book small-group Saturday & Sunday experiences near you.'}
            </p>
          </div>

          {/* Prominent Role Switcher Pill */}
          <div className="bg-[#EFECE6] rounded-full p-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleRoleSwitch('USER')}
              className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                !isHost ? 'bg-[#1A1816] text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              I want to Join (Guest)
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('HOST')}
              className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                isHost ? 'bg-[#00A8C6] text-white' : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              I want to Host (Organizer)
            </button>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-5">
            {/* Sign In / Create Account Switcher */}
            <div className="bg-[#EFECE6]/70 rounded-full p-1 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className={`py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-white text-[#1A1816]'
                    : 'text-[#5C564E] hover:text-[#1A1816]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('signup')}
                className={`py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-white text-[#1A1816]'
                    : 'text-[#5C564E] hover:text-[#1A1816]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Parth Deshmukh"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                    }}
                    className={inputClass}
                  />
                  {errors.name && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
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
                  <p className="mt-1 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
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
                  <p className="mt-1 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3.5 px-6 rounded-full text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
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
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Demo Access */}
            <div className="pt-4 border-t border-[#EFECE6] space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                <span>Quick Demo Access</span>
                <span>1-Click Role Switch</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('USER')}
                  className="py-2.5 px-4 rounded-full bg-[#F7E7C8] hover:bg-[#EED8B0] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                >
                  Demo Guest
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('HOST')}
                  className="py-2.5 px-4 rounded-full bg-[#00A8C6]/15 hover:bg-[#00A8C6]/25 text-[#007B91] text-xs font-bold transition-colors cursor-pointer"
                >
                  Demo Host
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Footnote */}
        <div className="text-center text-xs text-[#5C564E]">
          Weekend Experiences · Curated Local Cohorts in Pune &amp; Mumbai
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
