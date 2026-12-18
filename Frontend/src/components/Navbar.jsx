import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowRight, ChevronDown, LogOut, Compass,
  LayoutDashboard, UserCheck, LogIn, PlusCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

export const Navbar = ({ currentView, onViewChange, currentUser, onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuRef = useRef(null);

  const navTabs = [
    { id: 'landing', label: 'Home' },
    { id: 'discover', label: 'Discover' },
    { id: 'create-experience', label: 'Host an Experience' },
    { id: 'dashboard', label: 'Organizer Hub' }
  ];

  const normalizedActive = currentView === 'manage-sessions' ? 'dashboard' : currentView;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigate = (view) => {
    setMenuOpen(false);
    onViewChange(view);
  };

  const isLanding = currentView === 'landing';
  const hasSandHeader = isLanding || currentView === 'dashboard';
  const inHostStudio = ['create-experience', 'manage-sessions', 'dashboard'].includes(currentView);
  const showExploreCta = (!isLanding || isScrolled) && !inHostStudio;

  const headerSurface = hasSandHeader
    ? isScrolled
      ? 'bg-[#F7E7C8]/95 backdrop-blur-md border-b border-[#1A1816]/[0.08]'
      : 'bg-transparent border-b border-transparent'
    : isScrolled
      ? 'bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#1A1816]/[0.08]'
      : 'bg-[#FAF9F6] border-b border-[#1A1816]/[0.08]';

  return (
    <header className={`sticky top-0 z-30 transition-colors duration-200 ${headerSurface}`}>
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 h-[68px] flex items-center justify-between gap-4">
        {/* Left: Brand Wordmark */}
        <div onClick={() => navigate('landing')} className="cursor-pointer shrink-0">
          <BrandLogo variant="default" size="nav" showSubtitle={false} />
        </div>

        {/* Center: Flat Monochromatic Pill Capsule */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:inline-flex items-center gap-1 bg-[#1A1816]/[0.06] rounded-full px-2 py-1.5"
        >
          {navTabs.map((tab) => {
            const isActive = normalizedActive === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`relative px-4 py-1.5 rounded-full text-xs sm:text-[13px] transition-colors duration-150 inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#1A1816]/10 text-[#1A1816] font-bold'
                    : 'text-[#1A1816]/65 hover:text-[#1A1816] font-semibold'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Quiet Profile Trigger (Explore Weekends shown on scroll or inner pages) */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {showExploreCta && (
            <button
              type="button"
              onClick={() => navigate('discover')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors duration-150 group"
            >
              <span>Explore Weekends</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform duration-150" />
            </button>
          )}

          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 py-1 pl-1 pr-2.5 rounded-full bg-white/85 hover:bg-white border border-[#1A1816]/10 transition-colors duration-150 focus:outline-none"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1A1816] text-[#FAF9F6] font-bold text-xs flex items-center justify-center tracking-tight">
                  {currentUser.avatarInitials || 'PD'}
                </div>
                <span className="hidden xl:inline text-xs font-semibold text-[#1A1816] max-w-[110px] truncate">
                  {currentUser.name}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-[#E5DDD0] py-2 z-50"
                  >
                    {/* User Info Header */}
                    <div className="px-4 py-2.5 border-b border-[#E5DDD0]/70">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1A1816] truncate">
                          {currentUser.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E5DDD0] text-[10px] font-semibold text-[#5C564E]">
                          {currentUser.role === 'HOST' ? 'Host' : 'Member'}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5C564E] block truncate mt-0.5">
                        {currentUser.email || 'Signed in'}
                      </span>
                    </div>

                    {/* Menu Links (Also accessible on smaller screens) */}
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => navigate('discover')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#5C564E] hover:text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2.5 transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#0891B2]" />
                        Discover Weekends
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('create-experience')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#5C564E] hover:text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2.5 transition-colors"
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-[#0891B2]" />
                        Host an Experience
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('dashboard')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#5C564E] hover:text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2.5 transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-[#0891B2]" />
                        Organizer Hub
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('auth')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#5C564E] hover:text-[#1A1816] hover:bg-[#FAF9F6] flex items-center gap-2.5 transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-[#5C564E]" />
                        Switch Account
                      </button>
                    </div>

                    {/* Logout Action */}
                    <div className="pt-1 border-t border-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout?.();
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#FAF9F6] border border-[#1A1816]/10 text-[#1A1816] text-xs font-bold transition-colors duration-150"
            >
              <LogIn className="w-3.5 h-3.5 text-[#0891B2]" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
