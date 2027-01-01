import React, { useState, useRef, useEffect } from 'react';
import {
  Menu, X, ArrowRight, ChevronDown, LogOut, Compass,
  LayoutDashboard, Ticket, Settings, Sparkles, User, Users
} from 'lucide-react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { MagneticButton } from './MagneticButton';

export const Navbar = ({
  currentView,
  consumer = false,
  onViewChange,
  onOpenAuth,
  currentUser,
  activeMode = 'host',
  onSwitchToHost,
  onBrowseAsGuest,
  onLogout
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const header = useRef(null);
  const menuRef = useRef(null);

  const isHostAccount = currentUser?.role === 'HOST';
  const isHost = isHostAccount && activeMode === 'host';

  const navTabs = !currentUser
    ? [
        { id: 'landing', label: 'Home' },
        { id: 'discover', label: 'Discover' },
        { id: 'community', label: 'Community' },
        { id: 'become-host', label: 'Become a Host' }
      ]
    : isHost
      ? [
          { id: 'dashboard', label: 'Host Studio' },
          { id: 'host-experiences', label: 'Experiences' },
          { id: 'manage-sessions', label: 'Sessions' },
          { id: 'host-polls', label: 'Polls' }
        ]
      : [
          { id: 'landing', label: 'Home' },
          { id: 'discover', label: 'Discover' },
          { id: 'community', label: 'Community' },
          { id: 'passes', label: 'My Passes' }
        ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  useEffect(() => {
    const escape = e => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (!header.current?.contains(e.target)) setMobileOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navigate = (view, tab) => {
    setMobileOpen(false);
    setMenuOpen(false);
    if (view === 'become-host') {
      onOpenAuth?.({
        mode: 'signup',
        role: 'USER',
        notice: 'Sign in or create a Weekend account first—you can switch to Host anytime from your profile.'
      });
      return;
    }
    onViewChange(view, tab);
  };

  const weekendNav = currentView === 'landing' || (consumer && !isHost);
  const showMobileNav = weekendNav || (currentUser && !isHost);
  const initials = currentUser?.name?.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const hasSandHeader =
    weekendNav ||
    ((currentView === 'dashboard' ||
      currentView === 'host-experiences' ||
      currentView === 'manage-sessions' ||
      currentView === 'host-polls') &&
      isHost) ||
    currentView === 'community';
  const hasSolidSandHeader = currentView === 'booking' || currentView === 'detail';

  const headerSurface = hasSandHeader
    ? isScrolled
      ? 'bg-[#F7E7C8]/95 backdrop-blur-md border-b border-[#1A1816]/[0.08]'
      : 'bg-transparent border-b border-transparent'
    : hasSolidSandHeader
      ? isScrolled
        ? 'bg-[#F7E7C8]/95 backdrop-blur-md border-b border-[#1A1816]/[0.08]'
        : 'bg-[#F7E7C8] border-b border-transparent'
      : isScrolled
        ? 'bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#1A1816]/[0.08]'
        : 'bg-[#FAF9F6] border-b border-[#1A1816]/[0.08]';

  return (
    <header ref={header} data-scrolled={isScrolled} className={`${weekendNav ? "we-nav" : ""} sticky top-0 z-50 transition-colors duration-200 ${headerSurface}`}>
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12 h-[68px] flex items-center justify-between gap-4">
        {/* Left: Brand Wordmark */}
        <button aria-label="Weekend home"
          onClick={() => navigate(isHost ? 'dashboard' : 'landing')}
          className={weekendNav ? "we-brand" : "cursor-pointer shrink-0"}
        >
          <BrandLogo variant="default" size="nav" showSubtitle={false} />
        </button>

        {/* Center: Role-Aware Pill Capsule with Spring Pill Glide */}
        <LayoutGroup id="navbar-tabs">
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:inline-flex items-center gap-1 bg-[#1A1816]/[0.06] rounded-full p-1.5"
          >
            {navTabs.map((tab) => {
              const isActive = currentView === tab.id;
              return (
                <button
                  key={tab.id}
                  aria-current={isActive ? "page" : undefined}
                  type="button"
                  onClick={() => navigate(tab.id)}
                  className={`relative px-4 py-1.5 rounded-full text-xs sm:text-[13px] transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'text-[#1A1816] font-bold'
                      : 'text-[#1A1816]/65 hover:text-[#1A1816] font-semibold'
                  }`}
                >
                  {isActive && !weekendNav && (
                    <motion.span
                      layoutId="navbar-tab-pill-glide"
                      transition={{ type: 'spring', stiffness: 450, damping: 32, mass: 0.75 }}
                      className="absolute inset-0 rounded-full bg-white shadow-xs border border-[#1A1816]/10"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Right: Role-Aware Account Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isHost && (
            <button
              type="button"
              onClick={() => navigate('create-experience')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>+ New Experience</span>
            </button>
          )}
          {!currentUser ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth?.({ mode: 'signin', role: 'USER' })}
                className="we-login px-4 py-2 rounded-full bg-white/85 hover:bg-white border border-[#1A1816]/10 text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
              >
                Log in
              </button>
              <MagneticButton
                type="button"
                onClick={() => onOpenAuth?.({ mode: 'signup', role: 'USER' })}
                className="we-start group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform duration-150" />
              </MagneticButton>
            </>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => { setMobileOpen(false); setMenuOpen(prev => !prev); }}
                className="flex items-center gap-2 py-1 pl-1 pr-3 rounded-full bg-white/85 hover:bg-white border border-[#1A1816]/10 transition-colors duration-150 focus:outline-none cursor-pointer"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full font-bold text-xs flex items-center justify-center tracking-tight ${
                    isHost ? 'bg-[#00A8C6] text-white' : 'bg-[#1A1816] text-[#FAF9F6]'
                  }`}
                >
                  {currentUser.avatarUrl
                      ? <img src={currentUser.avatarUrl} className="w-full h-full rounded-full object-cover" alt="" />
                      : initials || <User size={16} />}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-[#1A1816] max-w-[120px] truncate">
                  {currentUser.name}
                </span>
                <span
                  className={`hidden md:inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    isHost
                      ? 'bg-[#00A8C6]/15 text-[#00A8C6]'
                      : 'bg-[#EFECE6] text-[#5C564E]'
                  }`}
                >
                  {isHost ? 'HOST' : 'GUEST'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#5C564E] transition-transform duration-200 ${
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
                    className="we-account absolute right-0 mt-3 w-[300px] max-w-[calc(100vw-40px)] bg-white rounded-[22px] border border-[#1A1816]/10 shadow-[0_16px_48px_-12px_rgba(26,24,22,0.22)] p-2 z-50"
                  >
                    <div className="we-account-person">
                      <div>{currentUser.avatarUrl ? <img src={currentUser.avatarUrl} alt="" /> : initials || <User />}</div>
                      <span><strong>{currentUser.name}</strong>
                        <small>{currentUser.email || currentUser.phone || (isHost ? 'Host' : 'Guest')}</small>
                      </span>
                    </div>
                    {isHost ? (
                      <div className="py-1.5 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => navigate('dashboard')}
                          className="lg:hidden w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Host Studio
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('host-experiences')}
                          className="lg:hidden w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Experiences
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('manage-sessions')}
                          className="lg:hidden w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Ticket className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Sessions
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('host-polls')}
                          className="lg:hidden w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Polls
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('create-experience')}
                          className="sm:hidden w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#007B91] bg-[#00A8C6]/10 hover:bg-[#00A8C6]/15 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#00A8C6]" />
                          + New Experience
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('profile')}
                          className="w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Host Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onBrowseAsGuest?.();
                          }}
                          className="w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#1A1816] hover:bg-[#F7E7C8]/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5 text-[#00A8C6]" />
                          Switch to Guest Mode
                        </button>
                      </div>
                    ) : (
                      <div className="we-account-links">
                        {[
                          ['profile', User, 'My Profile'],
                          ['circle', Users, 'My Circle'],
                          ['settings', Settings, 'Login & Security']
                        ].map(([tab, Icon, label]) => (
                          <button type="button" key={tab} onClick={() => navigate('profile', tab)}>
                            <Icon size={18} />{label}<ArrowRight size={16} />
                          </button>
                        ))}
                        {isHostAccount && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onSwitchToHost?.();
                            }}
                            className="w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-[#007B91] bg-[#00A8C6]/10 hover:bg-[#00A8C6]/15 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <LayoutDashboard className="w-3.5 h-3.5 text-[#00A8C6]" />
                            Switch to Host Mode
                          </button>
                        )}
                      </div>
                    )}

                    {/* Sign Out */}
                    <div className="pt-1 border-t border-[#EFECE6]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout?.();
                        }}
                        className="w-full px-3 py-2 rounded-[14px] text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          {showMobileNav && (
            <button className="lg:hidden w-11 h-11 grid place-items-center" aria-expanded={mobileOpen}
              aria-label="Navigation menu" onClick={() => { setMenuOpen(false); setMobileOpen(!mobileOpen); }}>
              {mobileOpen ? <X /> : <Menu />}
            </button>
          )}
        </div>
      </div>
      {showMobileNav && mobileOpen && (
        <div className="we-menu lg:hidden bg-[#fff5df] !px-5">
          {navTabs.map(tab => <button key={tab.id} onClick={() => navigate(tab.id)}>{tab.label}</button>)}
          {!currentUser && <button onClick={() => { setMobileOpen(false); onOpenAuth?.({ mode: 'signin', role: 'USER' }); }}>Log in</button>}
        </div>
      )}
    </header>
  );
};
