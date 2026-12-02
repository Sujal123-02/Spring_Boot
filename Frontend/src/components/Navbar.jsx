import React, { useState, useRef, useEffect } from 'react';
import {
  PlusCircle, ChevronDown, LogOut, Compass,
  LayoutDashboard, UserCheck, LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { ContinuousTabs } from './watermelon/ContinuousTabs';

export const Navbar = ({ currentView, onViewChange, currentUser, onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const navTabs = [
    { id: 'landing', label: 'Home' },
    { id: 'discover', label: 'Discover' },
    { id: 'dashboard', label: 'Organizer Hub' }
  ];

  const normalizedActive = ['dashboard', 'create-experience', 'manage-sessions'].includes(currentView)
    ? 'dashboard'
    : ['landing', 'discover'].includes(currentView)
      ? currentView
      : '';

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

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[#E2E8F0] transition-colors duration-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
        {/* Left: Brand Logo */}
        <div onClick={() => navigate('landing')} className="cursor-pointer">
          <BrandLogo variant="default" size="md" />
        </div>

        {/* Center: Smooth Spring Tabs */}
        <div className="hidden md:block">
          <ContinuousTabs
            tabs={navTabs}
            activeId={normalizedActive}
            onChange={(id) => navigate(id)}
            layoutId="navbar-nav-pill"
          />
        </div>

        {/* Right: Clean, Non-Boxy Actions & Account Menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('create-experience')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:bg-slate-100/80 transition-colors duration-150"
          >
            <PlusCircle className="w-4 h-4 text-[#06B6D4]" />
            Host an Experience
          </button>

          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 py-1 pl-1 pr-2.5 rounded-full hover:bg-slate-100/80 transition-colors duration-150 focus:outline-none"
                aria-expanded={menuOpen}
              >
                <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white font-bold text-xs flex items-center justify-center tracking-tight">
                  {currentUser.avatarInitials || 'PD'}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-[#0F172A] leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-[#64748B] leading-tight">
                    {currentUser.role === 'HOST' ? 'Superhost' : 'Member'}
                  </span>
                </div>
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
                    className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-[#E2E8F0] shadow-lg py-2 z-50"
                  >
                    {/* User Info Header */}
                    <div className="px-4 py-2.5 border-b border-[#F1F5F9]">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F172A] truncate">
                          {currentUser.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[10px] font-semibold text-[#475569]">
                          {currentUser.role === 'HOST' ? 'Host' : 'Member'}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748B] block truncate mt-0.5">
                        {currentUser.email || 'Signed in'}
                      </span>
                    </div>

                    {/* Menu Links */}
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => navigate('discover')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5 transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#06B6D4]" />
                        Discover Experiences
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('dashboard')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5 transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-[#06B6D4]" />
                        Organizer Hub
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('auth')}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5 transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-[#64748B]" />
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold shadow-xs transition-colors duration-150"
            >
              <LogIn className="w-3.5 h-3.5 text-[#06B6D4]" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
