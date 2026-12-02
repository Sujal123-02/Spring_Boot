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
    <header className="sticky top-0 z-30 bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-800 transition-[border-color] duration-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
        {/* Left: Brand Logo (White + Aqua) */}
        <div onClick={() => onViewChange('landing')} className="cursor-pointer">
          <BrandLogo variant="light" size="md" />
        </div>

        {/* Center: Watermelon UI Continuous Smooth Spring Tabs */}
        <div className="hidden md:block">
          <ContinuousTabs
            tabs={navTabs}
            activeId={normalizedActive}
            onChange={(id) => onViewChange(id)}
            layoutId="navbar-nav-pill"
            className="!bg-slate-800/90 !border-slate-700"
            pillColor="bg-[#06B6D4]"
            activeTextColor="text-[#0F172A] font-bold"
            inactiveTextColor="text-slate-300 hover:!text-white"
          />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onViewChange('create-experience')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 border border-slate-700/80 hover:border-[#06B6D4]/60 transition-colors duration-150"
          >
            <PlusCircle className="w-4 h-4 text-[#06B6D4]" />
            Host an Experience
          </button>

          {/* User Profile / Auth Toggle */}
          <div
            onClick={() => onViewChange('auth')}
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl bg-slate-800/90 border border-slate-700 hover:border-[#06B6D4] cursor-pointer transition-colors duration-150 shadow-xs"
            title="Account & Role Switcher"
          >
            <div className="w-7 h-7 rounded-lg bg-[#06B6D4] text-[#0F172A] font-extrabold text-[11px] flex items-center justify-center tracking-tight">
              {currentUser?.avatarInitials || 'PD'}
            </div>
            <div className="flex flex-col text-left hidden sm:flex">
              <span className="text-xs font-bold text-white leading-none">
                {currentUser?.name || 'Parth D.'}
              </span>
              <span className="text-[10px] text-slate-400 leading-none mt-0.5">
                {currentUser?.role === 'HOST' ? 'Superhost' : 'Member'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
