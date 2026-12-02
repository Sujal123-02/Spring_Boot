import React from 'react';
import { PlusCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ContinuousTabs } from './watermelon/ContinuousTabs';

export const Navbar = ({ currentView, onViewChange, currentUser }) => {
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

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[#E2E8F0] transition-colors duration-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
        {/* Left: Brand Logo (Deep Navy + Aqua) */}
        <div onClick={() => onViewChange('landing')} className="cursor-pointer">
          <BrandLogo variant="default" size="md" />
        </div>

        {/* Center: Original Watermelon UI Continuous Smooth Spring Tabs */}
        <div className="hidden md:block">
          <ContinuousTabs
            tabs={navTabs}
            activeId={normalizedActive}
            onChange={(id) => onViewChange(id)}
            layoutId="navbar-nav-pill"
          />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onViewChange('create-experience')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] hover:bg-[#ECFEFF] border border-[#E2E8F0] hover:border-[#06B6D4] transition-colors duration-150"
          >
            <PlusCircle className="w-4 h-4 text-[#06B6D4]" />
            Host an Experience
          </button>

          {/* User Profile / Auth Switcher */}
          <div
            onClick={() => onViewChange('auth')}
            className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#06B6D4] cursor-pointer transition-colors duration-150 shadow-2xs"
            title="Account & Role Switcher"
          >
            <div className="w-7 h-7 rounded-md bg-[#06B6D4] text-white font-extrabold text-[11px] flex items-center justify-center tracking-tight">
              {currentUser?.avatarInitials || 'PD'}
            </div>
            <div className="flex flex-col text-left hidden sm:flex">
              <span className="text-xs font-bold text-[#0F172A] leading-none">
                {currentUser?.name || 'Parth D.'}
              </span>
              <span className="text-[10px] text-[#64748B] leading-none mt-0.5">
                {currentUser?.role === 'HOST' ? 'Superhost' : 'Member'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
