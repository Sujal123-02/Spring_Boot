import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { ExperienceDetailPage } from './pages/ExperienceDetailPage';
import { BookingFlowPage } from './pages/BookingFlowPage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';
import { CreateExperiencePage } from './pages/CreateExperiencePage';
import { ManageSessionsPage } from './pages/ManageSessionsPage';
import { AuthPage } from './pages/AuthPage';
import { MyPassesPage } from './pages/MyPassesPage';
import { DigitalPassPage } from './pages/DigitalPassPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { HostProfile } from './pages/HostProfile';
import { HostSignupPage } from './pages/HostSignupPage';
import { CommunityPage } from './pages/CommunityPage';
import { ClubDetailPage } from './pages/ClubDetailPage';
import { EXPERIENCES } from './data/mockData';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { pageVariants } from './lib/motion';
import { PageBackdrop } from './components/PageBackdrop';
import { useAuth } from './context/AuthContext';
import { loadLiveExperiences } from './lib/backendSync';

const HOST_ONLY_VIEWS = ['dashboard', 'create-experience', 'manage-sessions'];
const AUTH_REQUIRED_VIEWS = [...HOST_ONLY_VIEWS, 'passes', 'profile', 'host-signup', 'host-status'];

const resolveRouteState = (pathname, search = '', list = EXPERIENCES) => {
  const path = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const roleParam = params.get('role');
  const resolvedRole = roleParam === 'host' ? 'HOST' : 'USER';

  const categoryParam = params.get('category') || 'all';
  const tabParam = params.get('tab');
  const resolvedPassesTab = ['upcoming', 'saved', 'past'].includes(tabParam) ? tabParam : 'upcoming';

  if (path === '/login') return { view: 'auth', authMode: 'signin', authRole: resolvedRole, exp: null };
  if (path === '/signup') return { view: 'auth', authMode: 'signup', authRole: resolvedRole, exp: null };
  if (path === '/auth') return { view: 'auth', authMode: 'signin', authRole: resolvedRole, exp: null };
  if (path === '/discover') return { view: 'discover', category: categoryParam, exp: null };
  if (path === '/community') return { view: 'community', exp: null, clubSlug: null };
  if (path.startsWith('/community/')) {
    const rawSlug = decodeURIComponent(path.replace('/community/', '')).split('/').filter(Boolean)[0] || '';
    if (rawSlug) {
      return { view: 'club-detail', exp: null, clubSlug: rawSlug };
    }
    return { view: 'community', exp: null, clubSlug: null };
  }
  if (path === '/passes' || path === '/my-passes') {
    return { view: 'passes', tab: resolvedPassesTab, exp: null };
  }
  if (path === '/profile') return { view: 'profile', exp: null };
  if (path === '/host-signup') return { view: 'host-signup', exp: null };
  if (path === '/host-status') return { view: 'host-status', exp: null };
  if (path === '/organizer') return { view: 'dashboard', exp: null };
  if (path === '/host') return { view: 'create-experience', exp: null };
  if (path === '/sessions') return { view: 'manage-sessions', exp: null };
  if (path.startsWith('/experience/')) {
    const id = decodeURIComponent(path.replace('/experience/', ''));
    const match = list.find((item) => item.id === id) || list[0];
    return { view: 'detail', exp: match };
  }
  return { view: 'landing', exp: null };
};

const getPathForView = (
  view,
  exp,
  authMode = 'signin',
  authRole = 'USER',
  discoverCategory = 'all',
  clubSlug = null,
  passesTab = 'upcoming'
) => {
  switch (view) {
    case 'discover':
      return discoverCategory && discoverCategory !== 'all'
        ? `/discover?category=${encodeURIComponent(discoverCategory)}`
        : '/discover';
    case 'community':
      return '/community';
    case 'club-detail':
      return clubSlug ? `/community/${encodeURIComponent(clubSlug)}` : '/community';
    case 'passes':
      return passesTab && passesTab !== 'upcoming'
        ? `/my-passes?tab=${encodeURIComponent(passesTab)}`
        : '/my-passes';
    case 'profile':
      return '/profile';
    case 'host-signup':
      return '/host-signup';
    case 'host-status':
      return '/host-status';
    case 'dashboard':
      return '/organizer';
    case 'create-experience':
      return '/host';
    case 'manage-sessions':
      return '/sessions';
    case 'auth': {
      return authMode === 'signup' ? '/signup' : '/login';
    }
    case 'detail':
      return exp?.id ? `/experience/${encodeURIComponent(exp.id)}` : '/discover';
    default:
      return '/';
  }
};

export function App() {
  const { user: currentUser, setAuthNotice, switchRole, logoutUser } = useAuth();
  const [experiences, setExperiences] = useState(EXPERIENCES);

  // Keep frontend session seat counts in sync after booking (-guestCount) or cancellation (+guestCount)
  const adjustSessionSeats = (experienceId, sessionId, delta) => {
    if (!experienceId || !sessionId || !delta) return;
    const patchSession = (s) => {
      if (s.id !== sessionId) return s;
      const cap = typeof s.totalCapacity === 'number' && s.totalCapacity > 0 ? s.totalCapacity : 12;
      const curAvail = typeof s.availableSpots === 'number' ? s.availableSpots : cap;
      const nextAvail = Math.max(0, Math.min(cap, curAvail + delta));
      return {
        ...s,
        availableSpots: nextAvail,
        registeredCount: Math.max(0, cap - nextAvail),
        status: nextAvail === 0 ? 'FULL' : 'OPEN'
      };
    };
    setExperiences((prev) =>
      prev.map((exp) =>
        exp.id === experienceId && Array.isArray(exp.sessions)
          ? { ...exp, sessions: exp.sessions.map(patchSession) }
          : exp
      )
    );
    setSelectedExperience((prev) =>
      prev && prev.id === experienceId && Array.isArray(prev.sessions)
        ? { ...prev, sessions: prev.sessions.map(patchSession) }
        : prev
    );
    setSelectedSession((prev) => (prev && prev.id === sessionId ? patchSession(prev) : prev));
  };

  const initialRoute = resolveRouteState(
    typeof window !== 'undefined' ? window.location.pathname : '/',
    typeof window !== 'undefined' ? window.location.search : '',
    EXPERIENCES
  );

  // Enforce logged-out route guard immediately on initial mount
  const isInitialHostRestricted = !currentUser && HOST_ONLY_VIEWS.includes(initialRoute.view);
  const isInitialAuthRestricted = !currentUser && AUTH_REQUIRED_VIEWS.includes(initialRoute.view);

  const [currentView, setCurrentView] = useState(
    isInitialAuthRestricted ? 'auth' : initialRoute.view
  );
  const [authMode, setAuthMode] = useState(
    isInitialAuthRestricted ? 'signin' : initialRoute.authMode || 'signin'
  );
  const [authRole, setAuthRole] = useState(
    isInitialHostRestricted ? 'HOST' : initialRoute.authRole || 'USER'
  );

  const [selectedExperience, setSelectedExperience] = useState(initialRoute.exp || EXPERIENCES[0]);
  const [selectedSession, setSelectedSession] = useState(() => {
    const exp = initialRoute.exp || EXPERIENCES[0];
    return exp.sessions && exp.sessions.length > 0 ? exp.sessions[0] : null;
  });
  const [selectedGuestCount, setSelectedGuestCount] = useState(1);
  const [selectedPass, setSelectedPass] = useState(null);
  const [pendingBooking, setPendingBooking] = useState(null);
  const [discoverCategory, setDiscoverCategory] = useState(initialRoute.category || 'all');
  const [selectedClubSlug, setSelectedClubSlug] = useState(initialRoute.clubSlug || null);
  const [passesInitialTab, setPassesInitialTab] = useState(initialRoute.tab || 'upcoming');
  const [hostProfileInitialTab, setHostProfileInitialTab] = useState('studio');
  const [dashboardInitialTab, setDashboardInitialTab] = useState('overview');
  const [toastMessage, setToastMessage] = useState(null);

  const isHostAccount = currentUser?.role === 'HOST';
  const [activeMode, setActiveMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('weekend_active_mode');
      if (saved === 'host' || saved === 'guest') return saved;
    }
    return 'host';
  });
  const effectiveMode = isHostAccount ? activeMode : 'guest';

  const persistMode = (mode) => {
    setActiveMode(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('weekend_active_mode', mode);
    }
  };

  useEffect(() => {
    if (isInitialHostRestricted) {
      setAuthNotice('Sign in with a Host account to access Organizer Studio');
    } else if (isInitialAuthRestricted) {
      setAuthNotice('Please sign in to access your Weekend passes and profile.');
    }
  }, [isInitialHostRestricted, isInitialAuthRestricted, setAuthNotice]);

  // Sync live experiences & sessions from Experience microservice (port 9005)
  useEffect(() => {
    let active = true;
    loadLiveExperiences()
      .then((merged) => {
        if (!active || !Array.isArray(merged) || merged.length === 0) return;
        setExperiences(merged);
        if (typeof window !== 'undefined' && window.location.pathname.startsWith('/experience/')) {
          const urlId = decodeURIComponent(window.location.pathname.replace('/experience/', ''));
          const matched = merged.find((item) => item.id === urlId);
          if (matched) {
            setSelectedExperience(matched);
            setSelectedSession(
              matched.sessions && matched.sessions.length > 0 ? matched.sessions[0] : null
            );
          }
        }
      })
      .catch(() => {
        // Backend offline locally — keep initial EXPERIENCES fallback cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync browser URL path + query cleanly with currentView
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextPath = getPathForView(
      currentView,
      selectedExperience,
      authMode,
      authRole,
      discoverCategory,
      selectedClubSlug,
      passesInitialTab
    );
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentView !== 'booking' && currentFull !== nextPath) {
      window.history.pushState({ view: currentView }, '', nextPath);
    }
  }, [currentView, selectedExperience, authMode, authRole, discoverCategory, selectedClubSlug, passesInitialTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = resolveRouteState(
        window.location.pathname,
        window.location.search,
        experiences
      );
      if (!currentUser && HOST_ONLY_VIEWS.includes(next.view)) {
        setAuthNotice('Sign in first, then switch to Host from your account menu to access Organizer Studio.');
        setAuthMode('signin');
        setAuthRole('USER');
        setCurrentView('auth');
        return;
      }
      if (!currentUser && AUTH_REQUIRED_VIEWS.includes(next.view)) {
        setAuthNotice('Please sign in to access your Weekend passes and profile.');
        setAuthMode('signin');
        setAuthRole('USER');
        setCurrentView('auth');
        return;
      }
      if (next.view === 'auth') {
        setAuthMode(next.authMode || 'signin');
        setAuthRole(next.authRole || 'USER');
      }
      if (next.view === 'discover') {
        setDiscoverCategory(next.category || 'all');
      }
      if (next.view === 'club-detail') {
        setSelectedClubSlug(next.clubSlug || null);
      }
      if (next.view === 'passes') {
        setPassesInitialTab(next.tab || 'upcoming');
        if (isHostAccount) persistMode('guest');
      }
      if (HOST_ONLY_VIEWS.includes(next.view) && isHostAccount) {
        persistMode('host');
      }
      setCurrentView(next.view);
      if (next.exp) {
        setSelectedExperience(next.exp);
        setSelectedSession(next.exp.sessions && next.exp.sessions.length > 0 ? next.exp.sessions[0] : null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [experiences, currentUser, setAuthNotice]);

  const handleUpdateExperienceSessions = (expId, nextSessions) => {
    setExperiences((prev) =>
      prev.map((exp) => (exp.id === expId ? { ...exp, sessions: nextSessions } : exp))
    );
    setSelectedExperience((prev) =>
      prev && prev.id === expId ? { ...prev, sessions: nextSessions } : prev
    );
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const openAuthView = ({ mode = 'signin', role = 'USER', notice = '' } = {}) => {
    setAuthNotice(notice);
    setAuthMode(mode);
    setAuthRole(role);
    setCurrentView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToView = (view, tab = 'overview') => {
    if (!currentUser && HOST_ONLY_VIEWS.includes(view)) {
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: 'Sign in first, then switch to Host from your account menu to access Organizer Studio.'
      });
      return;
    }
    if (!currentUser && AUTH_REQUIRED_VIEWS.includes(view)) {
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: 'Please sign in to access your Weekend passes and profile.'
      });
      return;
    }
    if (view === 'auth') {
      openAuthView({ mode: 'signin', role: 'USER' });
      return;
    }
    if (view === 'dashboard') {
      setDashboardInitialTab(tab);
    }
    if (view === 'community') {
      setSelectedClubSlug(null);
    }
    if (HOST_ONLY_VIEWS.includes(view) && isHostAccount) {
      persistMode('host');
    }
    if (view === 'passes') {
      setPassesInitialTab(tab && ['upcoming', 'saved', 'past'].includes(tab) ? tab : 'upcoming');
      if (isHostAccount) persistMode('guest');
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenClub = (clubOrSlug) => {
    const slug = typeof clubOrSlug === 'string' ? clubOrSlug : clubOrSlug?.slug || clubOrSlug?.id;
    if (!slug) return;
    setSelectedClubSlug(slug);
    setCurrentView('club-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectExperience = (exp) => {
    setSelectedExperience(exp);
    setSelectedSession(exp.sessions && exp.sessions.length > 0 ? exp.sessions[0] : null);
    setCurrentView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookSession = (exp, session, count = 1) => {
    if (!currentUser) {
      setPendingBooking({ exp, session, count });
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: `Sign in as a Guest to book "${exp.title}" and issue your pass.`
      });
      return;
    }
    setSelectedExperience(exp);
    setSelectedSession(session);
    setSelectedGuestCount(count);
    setCurrentView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExperienceCreated = (newExp) => {
    setExperiences([newExp, ...experiences]);
    setSelectedExperience(newExp);
    setSelectedSession(null);
    setCurrentView('manage-sessions');
    showToast(`"${newExp.title}" published! Add available session slots below.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (userData) => {
    showToast(
      `Signed in as ${userData.name} (${userData.role === 'HOST' ? 'Host Studio' : 'Guest'})`
    );
    if (userData.role === 'HOST') {
      setPendingBooking(null);
      persistMode('host');
      setDashboardInitialTab('overview');
      setCurrentView('dashboard');
    } else if (pendingBooking) {
      persistMode('guest');
      setSelectedExperience(pendingBooking.exp);
      setSelectedSession(pendingBooking.session);
      setSelectedGuestCount(pendingBooking.count || 1);
      setPendingBooking(null);
      setCurrentView('booking');
    } else {
      persistMode('guest');
      setCurrentView('discover');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchToHostAccount = () => {
    if (!isHostAccount) {
      switchRole('HOST');
    }
    persistMode('host');
    if (currentView !== 'profile') {
      setDashboardInitialTab('overview');
      setCurrentView('dashboard');
    }
    showToast('Switched to Host Mode — welcome to Host Studio!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrowseAsGuest = () => {
    persistMode('guest');
    if (HOST_ONLY_VIEWS.includes(currentView) || currentView === 'profile') {
      setCurrentView(currentView === 'profile' ? 'profile' : 'discover');
    } else {
      setCurrentView('discover');
    }
    showToast('Switched to Guest Mode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    logoutUser();
    setActiveMode('guest');
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('weekend_active_mode');
    }
    setAuthMode('signin');
    setAuthRole('USER');
    setCurrentView('auth');
    showToast('Signed out successfully');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderGuestOnHostGuard = () => (
    <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="bg-[#F7E7C8] rounded-[32px] p-8 sm:p-12 space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#1A1816]">
          <Sparkles className="w-3.5 h-3.5 text-[#00A8C6]" />
          <span>Host Studio Access</span>
        </div>

        <div className="space-y-3 max-w-xl">
          <h1 className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816]">
            Ready to host your own weekend cohort<span className="text-[#00A8C6]">?</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5C564E] leading-relaxed">
            You&apos;re currently signed in with a Guest account. Switch to a Host account in one click to launch experiences, schedule weekend slots, and manage guest check-ins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleSwitchToHostAccount}
            className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-6 py-3.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Switch to Host Account</span>
            <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
          </button>

          <button
            type="button"
            onClick={() => navigateToView('discover')}
            className="px-5 py-3.5 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] text-sm font-semibold transition-colors cursor-pointer"
          >
            Back to Discover
          </button>
        </div>
      </div>
    </div>
  );

  const renderPage = () => {
    if (HOST_ONLY_VIEWS.includes(currentView) && currentUser?.role !== 'HOST') {
      return renderGuestOnHostGuard();
    }

    switch (currentView) {
      case 'landing':
        return (
          <LandingPage
            onSelectExperience={handleSelectExperience}
            onSelectCategory={(catId) => {
              setDiscoverCategory(catId || 'all');
              navigateToView('discover');
            }}
            onViewChange={(view) => navigateToView(view, 'overview')}
            experiences={experiences}
          />
        );
      case 'discover':
        return (
          <DiscoverPage
            onSelectExperience={handleSelectExperience}
            experiences={experiences}
            initialCategory={discoverCategory}
            onCategoryChange={setDiscoverCategory}
            showToast={showToast}
          />
        );
      case 'community':
        return (
          <CommunityPage
            experiences={experiences}
            onSelectExperience={handleSelectExperience}
            onOpenClub={handleOpenClub}
            onOpenAuth={openAuthView}
            showToast={showToast}
          />
        );
      case 'club-detail':
        return (
          <ClubDetailPage
            clubSlug={selectedClubSlug}
            experiences={experiences}
            onBack={() => navigateToView('community')}
            onSelectExperience={handleSelectExperience}
            onBookSession={handleBookSession}
            onOpenAuth={openAuthView}
            showToast={showToast}
          />
        );
      case 'detail':
        return (
          <ExperienceDetailPage
            experience={selectedExperience}
            currentUser={currentUser}
            showToast={showToast}
            onUpdateSessions={handleUpdateExperienceSessions}
            onBack={() => navigateToView('discover')}
            onBookSession={handleBookSession}
          />
        );
      case 'booking':
        return (
          <BookingFlowPage
            experience={selectedExperience}
            session={selectedSession}
            initialGuestCount={selectedGuestCount}
            showToast={showToast}
            onBack={() => setCurrentView('detail')}
            onComplete={(passData) => {
              if (passData) {
                adjustSessionSeats(
                  passData.experienceId,
                  passData.sessionId,
                  -(passData.guestCount || 1)
                );
                setSelectedPass(passData);
                setCurrentView('digital-pass');
              } else {
                navigateToView('passes');
              }
            }}
          />
        );
      case 'digital-pass':
        return (
          <DigitalPassPage
            pass={selectedPass}
            showToast={showToast}
            onBack={() => navigateToView('passes')}
          />
        );
      case 'passes':
        return (
          <MyPassesPage
            experiences={experiences}
            initialTab={passesInitialTab}
            onTabChange={setPassesInitialTab}
            showToast={showToast}
            onExplore={() => navigateToView('discover')}
            onOpenDigitalPass={(passData) => {
              setSelectedPass(passData);
              setCurrentView('digital-pass');
            }}
            onOpenExperience={(expId) => {
              const match = experiences.find((e) => e.id === expId);
              if (match) handleSelectExperience(match);
            }}
            onBookingCancelled={(cancelledPass) => {
              if (cancelledPass) {
                adjustSessionSeats(
                  cancelledPass.experienceId,
                  cancelledPass.sessionId,
                  +(cancelledPass.guestCount || 1)
                );
              }
            }}
          />
        );
      case 'profile':
        return effectiveMode === 'host' ? (
          <HostProfile
            experiences={experiences}
            initialTab={hostProfileInitialTab}
            onOpenStudio={() => {
              persistMode('host');
              navigateToView('dashboard', 'overview');
            }}
            onCreateExperience={() => navigateToView('create-experience')}
            onSelectExperience={(exp) => {
              setSelectedExperience(exp);
              navigateToView('manage-sessions');
            }}
            onSwitchToGuest={() => {
              persistMode('guest');
              navigateToView('discover');
              showToast('Switched to Guest Mode');
            }}
            onOpenPublicDiscover={() => {
              persistMode('guest');
              navigateToView('discover');
            }}
            onStartSignup={() => navigateToView('host-signup')}
            onLogout={handleLogout}
            showToast={showToast}
          />
        ) : (
          <ProfileSettingsPage
            experiences={experiences}
            onSelectExperience={handleSelectExperience}
            onBecomeHost={() => navigateToView('host-signup')}
            onSwitchToHost={handleSwitchToHostAccount}
            onSwitchToGuest={handleBrowseAsGuest}
            onOpenPasses={(tab = 'upcoming') => navigateToView('passes', tab)}
            onOpenDiscover={() => navigateToView('discover')}
            onLogout={handleLogout}
            showToast={showToast}
          />
        );
      case 'host-signup':
        return (
          <HostSignupPage
            onBack={() => navigateToView('profile')}
            onComplete={() => {
              persistMode('host');
              setHostProfileInitialTab('payouts');
              navigateToView('profile');
            }}
            showToast={showToast}
          />
        );
      case 'host-status':
        return (
          <HostProfile
            experiences={experiences}
            initialTab="payouts"
            onOpenStudio={handleSwitchToHostAccount}
            onCreateExperience={() => navigateToView('create-experience')}
            onSelectExperience={(exp) => {
              setSelectedExperience(exp);
              navigateToView('manage-sessions');
            }}
            onSwitchToGuest={handleBrowseAsGuest}
            onOpenPublicDiscover={() => navigateToView('discover')}
            onStartSignup={() => navigateToView('host-signup')}
            onLogout={handleLogout}
            showToast={showToast}
          />
        );
      case 'dashboard':
        return (
          <OrganizerDashboardPage
            currentUser={currentUser}
            showToast={showToast}
            initialTab={dashboardInitialTab}
            onViewChange={(view) => navigateToView(view, 'overview')}
            onSelectExperience={(exp) => {
              setSelectedExperience(exp);
              navigateToView('manage-sessions');
            }}
          />
        );
      case 'create-experience':
        return (
          <CreateExperiencePage
            currentUser={currentUser}
            onBack={() => navigateToView('dashboard', 'overview')}
            onViewChange={(view) => navigateToView(view, 'overview')}
            onExperienceCreated={handleExperienceCreated}
          />
        );
      case 'manage-sessions':
        return (
          <ManageSessionsPage
            experiences={experiences}
            selectedExperience={selectedExperience}
            currentUser={currentUser}
            showToast={showToast}
            onSelectExperience={setSelectedExperience}
            onUpdateSessions={handleUpdateExperienceSessions}
            onBack={() => navigateToView('dashboard', 'overview')}
            onViewChange={(view) => navigateToView(view, 'overview')}
            onOpenCheckIn={() => navigateToView('dashboard', 'attendees')}
            onNavigateToExperience={(exp) => {
              setSelectedExperience(exp);
              setCurrentView('detail');
            }}
          />
        );
      case 'auth':
        return (
          <AuthPage
            initialRole={authRole}
            initialMode={authMode}
            onBack={() => {
              setAuthNotice('');
              setCurrentView('landing');
            }}
            onLoginSuccess={handleLoginSuccess}
            onAuthRouteSync={(nextMode, nextRole) => {
              setAuthMode(nextMode);
              setAuthRole(nextRole);
            }}
          />
        );
      default:
        return null;
    }
  };

  const isAuthView = currentView === 'auth';
  const isHostSignupView = currentView === 'host-signup';
  const hideChrome = isAuthView || isHostSignupView;
  const isLandingView = currentView === 'landing';
  const isHostDashboardActive = currentView === 'dashboard' && effectiveMode === 'host';
  const hasSandHeader = isLandingView || isHostDashboardActive || currentView === 'community' || currentView === 'club-detail';
  const backdropVariant =
    currentView === 'create-experience' || currentView === 'manage-sessions'
      ? 'host'
      : 'discover';

  return (
    <div
      className={`min-h-screen flex flex-col text-[#1A1816] relative selection:bg-[#0891B2] selection:text-white ${
        hasSandHeader ? 'bg-[#F7E7C8]' : 'bg-[#FAF9F6]'
      }`}
    >
      {/* Sunlit Editorial Craft Background System (Discover / Host) */}
      {!isAuthView && !hasSandHeader && <PageBackdrop variant={backdropVariant} />}

      {/* Toast Notification — Framer Motion enter/exit */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            className="fixed top-5 right-5 z-[110] bg-[#1A1816] text-white px-4 py-3 rounded-2xl flex items-center gap-3 text-xs sm:text-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Top Navigation (Hidden on Dedicated Auth & Host Onboarding Views) */}
      {!hideChrome && (
        <Navbar
          currentView={currentView}
          onViewChange={(view) => navigateToView(view, 'overview')}
          onOpenAuth={openAuthView}
          currentUser={currentUser}
          activeMode={effectiveMode}
          onSwitchToHost={handleSwitchToHostAccount}
          onBrowseAsGuest={handleBrowseAsGuest}
          onLogout={handleLogout}
        />
      )}

      {/* Main Page Viewport — animated page transitions */}
      <main
        className={`flex-1 ${
          hideChrome || isLandingView
            ? ''
            : currentView === 'detail' || currentView === 'booking'
              ? 'pb-0'
              : currentView === 'create-experience' || currentView === 'manage-sessions'
                ? 'pb-6'
                : isHostDashboardActive || currentView === 'community' || currentView === 'club-detail'
                  ? 'bg-[#FAF9F6] pb-0'
                  : 'pb-12'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView === 'club-detail' ? `club-detail-${selectedClubSlug}` : currentView}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Universal Footer (Hidden on Dedicated Auth & Host Onboarding Views) */}
      {!hideChrome && (
        <Footer
          onViewChange={(view) => navigateToView(view, 'overview')}
          flushTop={
            hasSandHeader ||
            currentView === 'create-experience' ||
            currentView === 'manage-sessions' ||
            currentView === 'booking'
          }
        />
      )}
    </div>
  );
}

export default App;
