import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { ExperienceDetailPage } from './pages/ExperienceDetailPage';
import { BookingFlowPage } from './pages/BookingFlowPage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';
import { HostExperiencesPage } from './pages/HostExperiencesPage';
import { CreateExperiencePage } from './pages/CreateExperiencePage';
import { ManageSessionsPage } from './pages/ManageSessionsPage';
import { SessionCheckInPage } from './pages/SessionCheckInPage';
import { AuthPage } from './pages/AuthPage';
import { MyPassesPage } from './pages/MyPassesPage';
import { DigitalPassPage } from './pages/DigitalPassPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { HostProfile } from './pages/HostProfile';
import { StaffCheckInPage } from './pages/StaffCheckInPage';
import { HostSignupPage } from './pages/HostSignupPage';
import { CommunityPage } from './pages/CommunityPage';
import { ClubDetailPage } from './pages/ClubDetailPage';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import { pageVariants } from './lib/motion';
import { PageBackdrop } from './components/PageBackdrop';
import './pages/weekend-consumer.css';
import { useAuth } from './context/AuthContext';
import {
  loadLiveExperiences,
  getCachedLiveExperiences,
  saveCachedLiveExperiences,
} from './lib/backendSync';

const HOST_ONLY_VIEWS = [
  'dashboard',
  'host-experiences',
  'create-experience',
  'manage-sessions',
  'session-checkin',
  'host-polls'
];
const AUTH_REQUIRED_VIEWS = [
  ...HOST_ONLY_VIEWS,
  'discover',
  'detail',
  'booking',
  'community',
  'club-detail',
  'passes',
  'profile',
  'host-signup',
  'host-status'
];

const resolveRouteState = (pathname, search = '', list = []) => {
  const path = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const roleParam = params.get('role');
  const resolvedRole = roleParam === 'host' ? 'HOST' : 'USER';

  const categoryParam = params.get('category') || 'all';
  const tabParam = params.get('tab');
  const sessionIdParam = params.get('sessionId') || '';
  const resolvedPassesTab = ['upcoming', 'saved', 'past'].includes(tabParam) ? tabParam : 'upcoming';
  const resolvedDashboardTab =
    tabParam === 'checkin' || tabParam === 'attendees'
      ? 'attendees'
      : ['overview', 'sessions', 'polls'].includes(tabParam)
        ? tabParam
        : 'overview';

  if (path === '/checkin-staff') {
    return { view: 'staff-checkin', shareToken: params.get('token') || '', exp: null };
  }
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
  const hostCheckInMatch = path.match(/^\/host\/sessions\/([^/]+)\/checkin$/);
  if (hostCheckInMatch) {
    return {
      view: 'session-checkin',
      sessionId: decodeURIComponent(hostCheckInMatch[1]),
      exp: null
    };
  }
  if (path === '/host/experiences') return { view: 'host-experiences', exp: null };
  if (path === '/host/experiences/new' || path === '/createexperience') {
    return { view: 'create-experience', exp: null };
  }
  if (path === '/host/sessions' || path === '/sessions') {
    return {
      view: 'manage-sessions',
      experienceId: params.get('experienceId') || 'all',
      exp: null
    };
  }
  if (path === '/host/polls') return { view: 'host-polls', exp: null };
  if (
    path === '/host' ||
    path === '/host/studio' ||
    path === '/host/hoststudio' ||
    path === '/hoststudio' ||
    path === '/organizer'
  ) {
    if ((resolvedDashboardTab === 'attendees' || tabParam === 'checkin') && sessionIdParam) {
      return { view: 'session-checkin', sessionId: sessionIdParam, exp: null };
    }
    if (resolvedDashboardTab === 'sessions') {
      return {
        view: 'manage-sessions',
        experienceId: params.get('experienceId') || 'all',
        exp: null
      };
    }
    if (resolvedDashboardTab === 'polls') {
      return { view: 'host-polls', exp: null };
    }
    return { view: 'dashboard', tab: 'overview', sessionId: sessionIdParam, exp: null };
  }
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
  passesTab = 'upcoming',
  dashboardTab = 'overview',
  dashboardSessionId = '',
  staffShareToken = '',
  sessionsFilterExperienceId = 'all',
  activeCheckInSessionId = ''
) => {
  switch (view) {
    case 'staff-checkin':
      return staffShareToken
        ? `/checkin-staff?token=${encodeURIComponent(staffShareToken)}`
        : '/checkin-staff';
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
      return '/host/studio';
    case 'host-experiences':
      return '/host/experiences';
    case 'create-experience':
      return '/host/experiences/new';
    case 'manage-sessions':
      return sessionsFilterExperienceId && sessionsFilterExperienceId !== 'all'
        ? `/host/sessions?experienceId=${encodeURIComponent(sessionsFilterExperienceId)}`
        : '/host/sessions';
    case 'session-checkin':
      return activeCheckInSessionId
        ? `/host/sessions/${encodeURIComponent(activeCheckInSessionId)}/checkin`
        : '/host/sessions';
    case 'host-polls':
      return '/host/polls';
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
  const initialCachedExperiences = React.useMemo(() => getCachedLiveExperiences(), []);
  const [experiences, setExperiences] = useState(() => initialCachedExperiences || []);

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
    setExperiences((prev) => {
      const updated = prev.map((exp) =>
        exp.id === experienceId && Array.isArray(exp.sessions)
          ? { ...exp, sessions: exp.sessions.map(patchSession) }
          : exp
      );
      saveCachedLiveExperiences(updated);
      return updated;
    });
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
    initialCachedExperiences || []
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

  const [selectedExperience, setSelectedExperience] = useState(
    initialRoute.exp || (initialCachedExperiences && initialCachedExperiences[0]) || null
  );
  const [selectedSession, setSelectedSession] = useState(() => {
    const exp = initialRoute.exp || (initialCachedExperiences && initialCachedExperiences[0]) || null;
    return exp?.sessions && exp.sessions.length > 0 ? exp.sessions[0] : null;
  });
  const [selectedGuestCount, setSelectedGuestCount] = useState(1);
  const [selectedPass, setSelectedPass] = useState(null);
  const [pendingBooking, setPendingBooking] = useState(null);
  const [pendingNavigation, setPendingNavigation] = useState(() =>
    isInitialAuthRestricted && !isInitialHostRestricted
      ? {
          view: initialRoute.view,
          exp: initialRoute.exp || null,
          category: initialRoute.category || 'all',
          clubSlug: initialRoute.clubSlug || null,
        }
      : null
  );
  const [discoverCategory, setDiscoverCategory] = useState(initialRoute.category || 'all');
  const [selectedClubSlug, setSelectedClubSlug] = useState(initialRoute.clubSlug || null);
  const [passesInitialTab, setPassesInitialTab] = useState(initialRoute.tab || 'upcoming');
  const [guestProfileTab, setGuestProfileTab] = useState('profile');
  const [hostProfileInitialTab, setHostProfileInitialTab] = useState('studio');
  const [dashboardInitialTab, setDashboardInitialTab] = useState(
    initialRoute.view === 'dashboard' ? initialRoute.tab || 'overview' : 'overview'
  );
  const [dashboardSessionId, setDashboardSessionId] = useState(
    initialRoute.view === 'dashboard' ? initialRoute.sessionId || '' : ''
  );
  const [staffShareToken, setStaffShareToken] = useState(
    initialRoute.view === 'staff-checkin' ? initialRoute.shareToken || '' : ''
  );
  const [sessionsFilterExperienceId, setSessionsFilterExperienceId] = useState(
    initialRoute.view === 'manage-sessions' ? initialRoute.experienceId || 'all' : 'all'
  );
  const [activeCheckInSessionId, setActiveCheckInSessionId] = useState(
    initialRoute.view === 'session-checkin' ? initialRoute.sessionId || '' : ''
  );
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
      setAuthNotice('Sign in with a Host account to access Host Studio');
    } else if (isInitialAuthRestricted) {
      const msgMap = {
        discover: 'Sign in to explore all weekend experiences.',
        detail: 'Sign in to view experience details and book your spot.',
        booking: 'Sign in to complete your booking.',
        community: 'Sign in to explore local clubs and communities.',
        'club-detail': 'Sign in to view this club and join upcoming plans.',
      };
      setAuthNotice(msgMap[initialRoute.view] || 'Please sign in to access your Weekend passes and profile.');
    }
  }, [isInitialHostRestricted, isInitialAuthRestricted, initialRoute.view, setAuthNotice]);

  // Sync live experiences & sessions from Experience microservice (port 9005)
  useEffect(() => {
    let active = true;
    let retryTimer = null;

    const syncLive = (attempt = 0) => {
      loadLiveExperiences()
        .then((merged) => {
          if (!active || !Array.isArray(merged) || merged.length === 0) return;
          setExperiences(merged);
          saveCachedLiveExperiences(merged);
          const pickBestSession = (item) =>
            (item?.sessions || []).find((s) => s.status !== 'SOLD_OUT' && (s.availableSpots ?? 0) > 0) ||
            (item?.sessions && item.sessions.length > 0 ? item.sessions[0] : null);

          // Upgrade selectedExperience/selectedSession seamlessly if user was on a mock item or direct URL
          setSelectedExperience((prevExp) => {
            const urlId =
              typeof window !== 'undefined' && window.location.pathname.startsWith('/experience/')
                ? decodeURIComponent(window.location.pathname.replace('/experience/', ''))
                : null;
            const prevTitle = String(prevExp?.title || '').trim().toLowerCase();
            const matched =
              (urlId && merged.find((item) => item.id === urlId)) ||
              (prevExp?.id && merged.find((item) => item.id === prevExp.id)) ||
              (prevTitle && merged.find((item) => String(item.title || '').trim().toLowerCase() === prevTitle));
            if (matched) {
              setSelectedSession((prevSess) => {
                const isPrevUuid =
                  typeof prevSess?.id === 'string' &&
                  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(prevSess.id.trim());
                if (isPrevUuid && matched.sessions?.some((s) => s.id === prevSess.id)) {
                  return matched.sessions.find((s) => s.id === prevSess.id);
                }
                return pickBestSession(matched);
              });
              return matched;
            }
            return prevExp || pickBestSession(merged[0]) && merged[0] || null;
          });
        })
        .catch(() => {
          // Retry once or twice so a slow Railway cold start never leaves Discover stuck on Example cards
          if (active && attempt < 2) {
            retryTimer = window.setTimeout(() => syncLive(attempt + 1), 2500);
          }
        });
    };

    syncLive(0);
    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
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
      passesInitialTab,
      dashboardInitialTab,
      dashboardSessionId,
      staffShareToken,
      sessionsFilterExperienceId,
      activeCheckInSessionId
    );
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentView !== 'booking' && currentFull !== nextPath) {
      window.history.pushState({ view: currentView }, '', nextPath);
    }
  }, [
    currentView,
    selectedExperience,
    authMode,
    authRole,
    discoverCategory,
    selectedClubSlug,
    passesInitialTab,
    dashboardInitialTab,
    dashboardSessionId,
    staffShareToken,
    sessionsFilterExperienceId,
    activeCheckInSessionId
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = resolveRouteState(
        window.location.pathname,
        window.location.search,
        experiences
      );
      if (!currentUser && HOST_ONLY_VIEWS.includes(next.view)) {
        setAuthNotice('Sign in first, then switch to Host from your account menu to access Host Studio.');
        setAuthMode('signin');
        setAuthRole('USER');
        setCurrentView('auth');
        return;
      }
      if (!currentUser && AUTH_REQUIRED_VIEWS.includes(next.view)) {
        const noticeMap = {
          discover: 'Sign in to explore all weekend experiences.',
          detail: 'Sign in to view experience details and book your spot.',
          booking: 'Sign in to complete your booking.',
          community: 'Sign in to explore local clubs and communities.',
          'club-detail': 'Sign in to view this club and join upcoming plans.',
        };
        setPendingNavigation({
          view: next.view,
          exp: next.exp || null,
          category: next.category || 'all',
          clubSlug: next.clubSlug || null,
        });
        setAuthNotice(noticeMap[next.view] || 'Please sign in to access your Weekend passes and profile.');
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
      if (next.view === 'dashboard') {
        setDashboardInitialTab(next.tab || 'overview');
        setDashboardSessionId(next.sessionId || '');
      }
      if (next.view === 'staff-checkin') {
        setStaffShareToken(next.shareToken || '');
      }
      if (next.view === 'manage-sessions') {
        setSessionsFilterExperienceId(next.experienceId || 'all');
      }
      if (next.view === 'session-checkin') {
        setActiveCheckInSessionId(next.sessionId || '');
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

  const handleUpdateExperience = (idOrUpdatedExp, maybePatch) => {
    const targetId =
      typeof idOrUpdatedExp === 'string' ? idOrUpdatedExp : idOrUpdatedExp?.id;
    const patch =
      maybePatch && typeof maybePatch === 'object'
        ? maybePatch
        : typeof idOrUpdatedExp === 'object'
          ? idOrUpdatedExp
          : null;
    if (!targetId || !patch) return;
    setExperiences((prev) =>
      prev.map((exp) => (exp.id === targetId ? { ...exp, ...patch } : exp))
    );
    setSelectedExperience((prev) =>
      prev && prev.id === targetId ? { ...prev, ...patch } : prev
    );
  };

  const handleOpenSessionCheckIn = (sessionId) => {
    if (!sessionId) return;
    if (isHostAccount) persistMode('host');
    setActiveCheckInSessionId(sessionId);
    setCurrentView('session-checkin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (msg, variant) => {
    if (!msg) return;
    const text = typeof msg === 'string' ? msg : msg.text || '';
    const inferredError =
      variant === 'error' ||
      /^(unable to|could not|failed|invalid|error)|expired|denied|cannot\b/i.test(text.trim());
    setToastMessage({ text, isError: inferredError });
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
        notice: 'Sign in first, then switch to Host from your account menu to access Host Studio.'
      });
      return;
    }
    if (!currentUser && AUTH_REQUIRED_VIEWS.includes(view)) {
      const noticeMap = {
        discover: 'Sign in to explore all weekend experiences.',
        detail: 'Sign in to view experience details and book your spot.',
        community: 'Sign in to explore local clubs and communities.',
        'club-detail': 'Sign in to view this club and join upcoming plans.',
      };
      setPendingNavigation({ view, exp: null, category: tab === 'overview' ? discoverCategory : 'all', clubSlug: null });
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: noticeMap[view] || 'Please sign in to access your Weekend passes and profile.'
      });
      return;
    }
    if (view === 'auth') {
      openAuthView({ mode: 'signin', role: 'USER' });
      return;
    }
    if (view === 'dashboard') {
      setDashboardInitialTab('overview');
    }
    if (view === 'profile') {
      setGuestProfileTab(['circle', 'settings'].includes(tab) ? tab : 'profile');
      setHostProfileInitialTab(
        ['studio', 'venues', 'payouts', 'security'].includes(tab) ? tab : 'studio'
      );
    }
    if (view === 'manage-sessions') {
      setSessionsFilterExperienceId(tab && tab !== 'overview' ? tab : 'all');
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
    if (!currentUser) {
      setPendingNavigation({ view: 'club-detail', clubSlug: slug, exp: null, category: 'all' });
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: 'Sign in to view this club and join upcoming plans.'
      });
      return;
    }
    setSelectedClubSlug(slug);
    setCurrentView('club-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectExperience = (exp) => {
    if (!exp) return;
    if (!currentUser) {
      setPendingNavigation({ view: 'detail', exp, category: 'all', clubSlug: null });
      openAuthView({
        mode: 'signin',
        role: 'USER',
        notice: `Sign in to view "${exp.title}" and book your spot.`
      });
      return;
    }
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
    setSessionsFilterExperienceId(newExp?.id || 'all');
    setCurrentView('manage-sessions');
    showToast(`"${newExp.title}" published! Schedule its first weekend session below.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (userData) => {
    showToast(
      `Signed in as ${userData.name} (${userData.role === 'HOST' ? 'Host Studio' : 'Guest'})`
    );
    if (userData.role === 'HOST') {
      setPendingBooking(null);
      setPendingNavigation(null);
      persistMode('host');
      setDashboardInitialTab('overview');
      setCurrentView('dashboard');
    } else if (pendingBooking) {
      persistMode('guest');
      setSelectedExperience(pendingBooking.exp);
      setSelectedSession(pendingBooking.session);
      setSelectedGuestCount(pendingBooking.count || 1);
      setPendingBooking(null);
      setPendingNavigation(null);
      setCurrentView('booking');
    } else if (pendingNavigation) {
      const target = pendingNavigation;
      setPendingNavigation(null);
      persistMode('guest');
      if (target.view === 'detail' && (target.exp || selectedExperience)) {
        const chosen = target.exp || selectedExperience;
        setSelectedExperience(chosen);
        setSelectedSession(chosen.sessions && chosen.sessions.length > 0 ? chosen.sessions[0] : null);
        setCurrentView('detail');
      } else if (target.view === 'detail') {
        setCurrentView('discover');
      } else if (target.view === 'club-detail' && target.clubSlug) {
        setSelectedClubSlug(target.clubSlug);
        setCurrentView('club-detail');
      } else if (target.view === 'discover') {
        setDiscoverCategory(target.category || 'all');
        setCurrentView('discover');
      } else {
        setCurrentView(target.view || 'discover');
      }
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
    setPendingBooking(null);
    setPendingNavigation(null);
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
            onOpenClub={handleOpenClub}
            onSelectExperience={handleSelectExperience}
            onSelectCategory={(catId) => {
              const nextCat = catId || 'all';
              setDiscoverCategory(nextCat);
              if (!currentUser) {
                setPendingNavigation({ view: 'discover', category: nextCat, exp: null, clubSlug: null });
                openAuthView({
                  mode: 'signin',
                  role: 'USER',
                  notice: 'Sign in to explore all weekend experiences.'
                });
                return;
              }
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
        if (!selectedExperience) {
          return (
            <div className="min-h-[65vh] flex flex-col items-center justify-center px-6 py-24 text-center">
              <div className="w-10 h-10 rounded-full border-4 border-[#EFECE6] border-t-[#0891B2] animate-spin mb-5" />
              <h2 className="text-xl font-extrabold text-[#1A1816]">Loading experience...</h2>
              <p className="mt-2 text-sm text-[#5C564E] max-w-md">
                Getting session times ready for you...
              </p>
              <button
                type="button"
                onClick={() => navigateToView('discover')}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#1A1816] text-white text-sm font-bold cursor-pointer"
              >
                Browse Discover
              </button>
            </div>
          );
        }
        return (
          <ExperienceDetailPage
            example={false}
            experience={selectedExperience}
            currentUser={currentUser}
            showToast={showToast}
            onUpdateSessions={handleUpdateExperienceSessions}
            onBack={() => navigateToView('discover')}
            onBookSession={handleBookSession}
          />
        );
      case 'booking':
        if (!selectedExperience) {
          return (
            <div className="min-h-[65vh] flex flex-col items-center justify-center px-6 py-24 text-center">
              <h2 className="text-xl font-extrabold text-[#1A1816]">Pick a session first</h2>
              <p className="mt-2 text-sm text-[#5C564E] max-w-md">
                Choose an experience and weekend slot before checking out.
              </p>
              <button
                type="button"
                onClick={() => navigateToView('discover')}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#1A1816] text-white text-sm font-bold cursor-pointer"
              >
                Explore Discover
              </button>
            </div>
          );
        }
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
                  +(cancelledPass.cancelledSeats || cancelledPass.guestCount || 1)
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
            onOpenExperiences={() => navigateToView('host-experiences')}
            onCreateExperience={() => navigateToView('create-experience')}
            onSelectExperience={(exp) => {
              setSelectedExperience(exp);
              navigateToView('manage-sessions', exp?.id || 'all');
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
              activeTab={guestProfileTab}
              setActiveTab={setGuestProfileTab}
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
      case 'staff-checkin':
        return <StaffCheckInPage shareToken={staffShareToken} />;
      case 'dashboard':
        return (
          <OrganizerDashboardPage
            currentUser={currentUser}
            experiences={experiences}
            showToast={showToast}
            mode="overview"
            onViewChange={(view, param) => navigateToView(view, param || 'overview')}
            onOpenSessionCheckIn={handleOpenSessionCheckIn}
            onOpenHostProfile={(tab = 'studio') => navigateToView('profile', tab)}
          />
        );
      case 'host-polls':
        return (
          <OrganizerDashboardPage
            currentUser={currentUser}
            experiences={experiences}
            showToast={showToast}
            mode="polls"
            onViewChange={(view, param) => navigateToView(view, param || 'overview')}
            onOpenSessionCheckIn={handleOpenSessionCheckIn}
            onOpenHostProfile={(tab = 'studio') => navigateToView('profile', tab)}
          />
        );
      case 'host-experiences':
        return (
          <HostExperiencesPage
            experiences={experiences}
            currentUser={currentUser}
            onCreateExperience={() => navigateToView('create-experience')}
            onViewSessions={(expId) => navigateToView('manage-sessions', expId || 'all')}
            onUpdateExperience={handleUpdateExperience}
            showToast={showToast}
          />
        );
      case 'create-experience':
        return (
          <CreateExperiencePage
            currentUser={currentUser}
            onBack={() => navigateToView('host-experiences')}
            onViewChange={(view, tab) => {
              if (view === 'profile' && isHostAccount) persistMode('host');
              navigateToView(view, tab || 'overview');
            }}
            onExperienceCreated={handleExperienceCreated}
          />
        );
      case 'manage-sessions':
        return (
          <ManageSessionsPage
            experiences={experiences}
            initialExperienceId={sessionsFilterExperienceId}
            currentUser={currentUser}
            showToast={showToast}
            onFilterExperienceChange={setSessionsFilterExperienceId}
            onUpdateSessions={handleUpdateExperienceSessions}
            onOpenSessionCheckIn={handleOpenSessionCheckIn}
          />
        );
      case 'session-checkin':
        return (
          <SessionCheckInPage
            sessionId={activeCheckInSessionId}
            experiences={experiences}
            currentUser={currentUser}
            onBackToSessions={() => navigateToView('manage-sessions', sessionsFilterExperienceId)}
            onSwitchSession={handleOpenSessionCheckIn}
            showToast={showToast}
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
  const isStaffCheckInView = currentView === 'staff-checkin';
  const isCreateExperienceView = currentView === 'create-experience';
  const isSessionCheckInView = currentView === 'session-checkin';
  const hideChrome =
    isAuthView ||
    isHostSignupView ||
    isStaffCheckInView ||
    isCreateExperienceView ||
    isSessionCheckInView;
  const isLandingView = currentView === 'landing';
  const isConsumerView = ['discover', 'community', 'club-detail'].includes(currentView);
  const isHostDashboardActive =
    (currentView === 'dashboard' ||
      currentView === 'host-experiences' ||
      currentView === 'manage-sessions' ||
      currentView === 'host-polls') &&
    effectiveMode === 'host';
  const hasSandHeader = isLandingView || isHostDashboardActive || currentView === 'community' || currentView === 'club-detail';
  const backdropVariant =
    currentView === 'create-experience' || currentView === 'manage-sessions'
      ? 'host'
      : 'discover';

  return (
    <div
      data-weekend={isConsumerView ? currentView : undefined}
      className={`min-h-screen flex flex-col text-[#1A1816] relative selection:bg-[#0891B2] selection:text-white ${
        hasSandHeader ? 'bg-[#F7E7C8]' : 'bg-[#FAF9F6]'
      }`}
    >
      {/* Sunlit Editorial Craft Background System (Discover / Host) */}
      {!isAuthView && !isConsumerView && !hasSandHeader && <PageBackdrop variant={backdropVariant} />}

      {/* Toast Notification — Positioned cleanly below sticky navbar */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            className={`fixed top-20 right-5 z-[110] px-4 py-3 rounded-2xl flex items-center gap-3 text-xs sm:text-sm shadow-lg ${
              toastMessage.isError
                ? 'bg-[#1A1816] text-white border border-rose-500/45'
                : 'bg-[#1A1816] text-white'
            }`}
          >
            {toastMessage.isError ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0" />
            )}
            <span>{toastMessage.text || toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Top Navigation (Hidden on Dedicated Auth & Host Onboarding Views) */}
      {!hideChrome && (
        <Navbar
          currentView={currentView}
          consumer={isConsumerView}
          onViewChange={navigateToView}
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
        className={`flex-1 min-h-[65vh] ${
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
          home={isLandingView}
          consumer={isConsumerView}
          onViewChange={navigateToView}
          flushTop={
            hasSandHeader ||
          isConsumerView ||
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
