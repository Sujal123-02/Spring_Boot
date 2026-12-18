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
import { EXPERIENCES } from './data/mockData';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { pageVariants } from './lib/motion';
import { PageBackdrop } from './components/PageBackdrop';

const resolveRouteState = (pathname, list = EXPERIENCES) => {
  const path = (pathname || '/').replace(/\/+$/, '') || '/';
  if (path === '/discover') return { view: 'discover', exp: null };
  if (path === '/organizer') return { view: 'dashboard', exp: null };
  if (path === '/host') return { view: 'create-experience', exp: null };
  if (path === '/sessions') return { view: 'manage-sessions', exp: null };
  if (path === '/auth') return { view: 'auth', exp: null };
  if (path.startsWith('/experience/')) {
    const id = decodeURIComponent(path.replace('/experience/', ''));
    const match = list.find((item) => item.id === id) || list[0];
    return { view: 'detail', exp: match };
  }
  return { view: 'landing', exp: null };
};

const getPathForView = (view, exp) => {
  switch (view) {
    case 'discover':
      return '/discover';
    case 'dashboard':
      return '/organizer';
    case 'create-experience':
      return '/host';
    case 'manage-sessions':
      return '/sessions';
    case 'auth':
      return '/auth';
    case 'detail':
      return exp?.id ? `/experience/${encodeURIComponent(exp.id)}` : '/discover';
    default:
      return '/';
  }
};

export function App() {
  const [experiences, setExperiences] = useState(EXPERIENCES);
  const initialRoute = resolveRouteState(
    typeof window !== 'undefined' ? window.location.pathname : '/',
    EXPERIENCES
  );
  const [currentView, setCurrentView] = useState(initialRoute.view);
  const [selectedExperience, setSelectedExperience] = useState(initialRoute.exp || EXPERIENCES[0]);
  const [selectedSession, setSelectedSession] = useState(() => {
    const exp = initialRoute.exp || EXPERIENCES[0];
    return exp.sessions && exp.sessions.length > 0 ? exp.sessions[0] : null;
  });
  const [selectedGuestCount, setSelectedGuestCount] = useState(1);
  const [currentUser, setCurrentUser] = useState({
    id: 'user-101',
    name: 'Parth Deshmukh',
    role: 'USER',
    phone: '+91 98221 44021',
    email: 'deshmukhparth080@gmail.com',
    avatarInitials: 'PD'
  });
  const [toastMessage, setToastMessage] = useState(null);

  // Sync browser URL path cleanly with currentView
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextPath = getPathForView(currentView, selectedExperience);
    if (currentView !== 'booking' && window.location.pathname !== nextPath) {
      window.history.pushState({ view: currentView }, '', nextPath);
    }
  }, [currentView, selectedExperience]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = resolveRouteState(window.location.pathname, experiences);
      setCurrentView(next.view);
      if (next.exp) {
        setSelectedExperience(next.exp);
        setSelectedSession(next.exp.sessions && next.exp.sessions.length > 0 ? next.exp.sessions[0] : null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [experiences]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleSelectExperience = (exp) => {
    setSelectedExperience(exp);
    setSelectedSession(exp.sessions && exp.sessions.length > 0 ? exp.sessions[0] : null);
    setCurrentView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookSession = (exp, session, count = 1) => {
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
    setCurrentUser({
      ...userData,
      avatarInitials: userData.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    });
    showToast(`Signed in as ${userData.name} (${userData.role === 'HOST' ? 'Superhost' : 'Experience Seeker'})`);
    if (userData.role === 'HOST') {
      setCurrentView('dashboard');
    } else {
      setCurrentView('discover');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('auth');
    showToast('Signed out successfully');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (currentView) {
      case 'landing':
        return (
          <LandingPage
            onSelectExperience={handleSelectExperience}
            onViewChange={setCurrentView}
            experiences={experiences}
          />
        );
      case 'discover':
        return (
          <DiscoverPage
            onSelectExperience={handleSelectExperience}
            experiences={experiences}
          />
        );
      case 'detail':
        return (
          <ExperienceDetailPage
            experience={selectedExperience}
            currentUser={currentUser}
            showToast={showToast}
            onBack={() => setCurrentView('discover')}
            onBookSession={handleBookSession}
          />
        );
      case 'booking':
        return (
          <BookingFlowPage
            experience={selectedExperience}
            session={selectedSession}
            initialGuestCount={selectedGuestCount}
            onBack={() => setCurrentView('detail')}
            onComplete={() => setCurrentView('landing')}
          />
        );
      case 'dashboard':
        return (
          <OrganizerDashboardPage
            currentUser={currentUser}
            showToast={showToast}
            onViewChange={(view) => {
              setCurrentView(view);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectExperience={(exp) => {
              setSelectedExperience(exp);
              setCurrentView('manage-sessions');
            }}
          />
        );
      case 'create-experience':
        return (
          <CreateExperiencePage
            onBack={() => setCurrentView('dashboard')}
            onViewChange={setCurrentView}
            onExperienceCreated={handleExperienceCreated}
          />
        );
      case 'manage-sessions':
        return (
          <ManageSessionsPage
            selectedExperience={selectedExperience}
            onBack={() => setCurrentView('dashboard')}
            onViewChange={setCurrentView}
            onNavigateToExperience={(exp) => {
              setSelectedExperience(exp);
              setCurrentView('detail');
            }}
          />
        );
      case 'auth':
        return (
          <AuthPage
            onBack={() => setCurrentView('landing')}
            onLoginSuccess={handleLoginSuccess}
          />
        );
      default:
        return null;
    }
  };

  const isAuthView = currentView === 'auth';
  const isLandingView = currentView === 'landing';
  const isDashboardView = currentView === 'dashboard';
  const hasSandHeader = isLandingView || isDashboardView;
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
            className="fixed top-20 right-4 sm:right-6 z-50 bg-[#0F172A] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 text-xs sm:text-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-[#06B6D4] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Top Navigation (Hidden on Dedicated Full-Screen Auth View) */}
      {!isAuthView && (
        <Navbar
          currentView={currentView}
          onViewChange={(view) => {
            setCurrentView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {/* Main Page Viewport — animated page transitions */}
      <main className={`flex-1 ${isAuthView || isLandingView ? '' : isDashboardView ? 'bg-[#FAF9F6] pb-12' : 'pb-12'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Universal Footer (Hidden on Dedicated Full-Screen Auth View) */}
      {!isAuthView && <Footer onViewChange={setCurrentView} flushTop={hasSandHeader} />}
    </div>
  );
}

export default App;
