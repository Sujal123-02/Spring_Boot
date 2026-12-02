import React from 'react';
import { PlusCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

export const Navbar = ({ currentView, onViewChange, currentUser }) => {
  const navLinks = [
    { id: 'landing', label: 'Home' },
    { id: 'discover', label: 'Discover' },
    { id: 'dashboard', label: 'Host Hub' }
  ];

  const normalizedActive = ['dashboard', 'create-experience', 'manage-sessions'].includes(currentView)
    ? 'dashboard'
    : ['landing', 'discover'].includes(currentView)
      ? currentView
      : '';

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-[#1E293B]/95 via-[#1E293B]/92 to-[#172554]/90 backdrop-blur-md border-b border-white/10 transition-colors duration-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
        {/* Left: Brand Logo (White + Aqua accent) */}
        <div onClick={() => onViewChange('landing')} className="cursor-pointer">
          <BrandLogo variant="light" size="md" />
        </div>

        {/* Center: Clean Editorial Links (No SaaS pill box) */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => {
            const isActive = normalizedActive === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onViewChange(link.id)}
                className={`relative py-1.5 text-sm font-semibold transition-colors duration-150 ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#06B6D4]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions (Slightly rounded rectangles) */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onViewChange('create-experience')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 hover:border-[#06B6D4]/60 transition-colors duration-150"
          >
            <PlusCircle className="w-4 h-4 text-[#06B6D4]" />
            Host an Experience
          </button>

          {/* User Profile / Auth Switcher */}
          <div
            onClick={() => onViewChange('auth')}
            className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg bg-white/10 border border-white/15 hover:border-[#06B6D4]/70 cursor-pointer transition-colors duration-150"
            title="Account & Role Switcher"
          >
            <div className="w-7 h-7 rounded-md bg-[#06B6D4] text-[#0F172A] font-extrabold text-[11px] flex items-center justify-center tracking-tight">
              {currentUser?.avatarInitials || 'PD'}
            </div>
            <div className="flex flex-col text-left hidden sm:flex">
              <span className="text-xs font-bold text-white leading-none">
                {currentUser?.name || 'Parth D.'}
              </span>
              <span className="text-[10px] text-slate-300 leading-none mt-0.5">
                {currentUser?.role === 'HOST' ? 'Superhost' : 'Member'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
