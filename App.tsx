import React, { useState, useEffect } from 'react';
import { type Route } from './types';
import FogslyShell from './components/layout/FogslyShell';
import HomePage from './pages/HomePage';
import CommunityPage from './pages/CommunityPage';
import FogslyProfilePage from './pages/FogslyProfilePage';
import JobsExplorer from './components/jobs/JobsExplorer';
import EventsExplorer from './components/events/EventsExplorer';
import { onAuthStateChange, signOutUser } from './services/authService';
import { getUserData } from './services/userService';
import { User } from './types/user';
import { useTheme } from './src/context/ThemeContext';

const HOME_SECTION_ALIASES: Record<string, string> = {
  pricing: 'about',
  features: 'about',
  careers: 'about',
  press: 'blog',
  'help-center': 'footer-section',
  'privacy-policy': 'footer-section',
  terms: 'footer-section',
};

export default function App() {
  // Theme management provided by ThemeContext
  const { theme: currentTheme, setTheme: handleThemeChange } = useTheme();

  const [profileTargetUserId, setProfileTargetUserId] = useState<string | null>(() => {
    const hash = window.location.hash || '';
    const q = hash.includes('?') ? hash.split('?')[1] : '';
    return new URLSearchParams(q).get('user');
  });

  const [currentRoute, setCurrentRoute] = useState<Route>(() => {
    const hash = window.location.hash.replace('#', '').split('?')[0] || window.location.pathname.replace('/', '');
    if (hash === 'community') return 'community';
    if (hash === 'profile' || hash === 'public-profile') return 'profile';
    if (hash === 'fog-jobs' || hash === 'jobs') return 'fog-jobs';
    if (hash === 'events') return 'events';
    return 'home';
  });

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Sync hash routing if user uses browser navigation or bookmark
  useEffect(() => {
    const handleHashChange = () => {
      const raw = window.location.hash || '';
      const hash = raw.replace('#', '').split('?')[0] || window.location.pathname.replace('/', '');
      const q = raw.includes('?') ? raw.split('?')[1] : '';
      const userParam = new URLSearchParams(q).get('user');
      setProfileTargetUserId(userParam);
      if (hash === 'community') {
        setCurrentRoute('community');
      } else if (hash === 'profile' || hash === 'public-profile') {
        setCurrentRoute('profile');
      } else if (hash === 'fog-jobs' || hash === 'jobs') {
        setCurrentRoute('fog-jobs');
      } else if (hash === 'events') {
        setCurrentRoute('events');
      } else if (hash === 'home' || hash === '') {
        setCurrentRoute('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Auth listener for user profile in Header
  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (user) => {
      if (user) {
        setIsLoggedIn(true);
        try {
          const userData = await getUserData(user.uid);
          if (userData) {
            setCurrentUser(userData);
          }
        } catch (err) {
          console.error('Error fetching user data:', err);
        }
      } else {
        setIsLoggedIn(false);
        setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOutUser();
      setIsLoggedIn(false);
      setCurrentUser(null);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Unified ecosystem navigation handler
  const navigate = (destination: Route | string, _params?: 'login' | 'signup' | Record<string, any>) => {
    const rawTarget = typeof destination === 'string' ? destination.replace('/', '') : destination;

    if (rawTarget === 'community' || rawTarget.startsWith('community?')) {
      setCurrentRoute('community');
      window.location.hash = rawTarget;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (rawTarget === 'profile' || rawTarget.startsWith('profile?') || rawTarget === 'public-profile') {
      const q = rawTarget.includes('?') ? rawTarget.split('?')[1] : '';
      const userParam = new URLSearchParams(q).get('user');
      setProfileTargetUserId(userParam);
      setCurrentRoute('profile');
      window.location.hash = rawTarget;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (rawTarget === 'fog-jobs' || rawTarget === 'jobs' || rawTarget === 'find-work' || rawTarget === 'post-job') {
      setCurrentRoute('fog-jobs');
      window.location.hash = 'fog-jobs';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (rawTarget === 'events') {
      setCurrentRoute('events');
      window.location.hash = 'events';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (rawTarget === 'home') {
      setCurrentRoute('home');
      window.location.hash = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const sectionId = HOME_SECTION_ALIASES[rawTarget] || rawTarget;

    // If on a dedicated subpage (community, jobs, events) and navigating to a home section, switch route to home first
    if (currentRoute !== 'home') {
      setCurrentRoute('home');
      window.location.hash = '';
      setTimeout(() => {
        const element = document.getElementById(sectionId) || document.querySelector(`[data-section="${sectionId}"]`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
      return;
    }

    const element = document.getElementById(sectionId) || document.querySelector(`[data-section="${sectionId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <FogslyShell
      currentTheme={currentTheme}
      setCurrentTheme={handleThemeChange}
      navigate={navigate}
      isLoggedIn={isLoggedIn}
      onLogout={handleLogout}
      currentUser={currentUser}
      currentRoute={currentRoute}
      showFooter={currentRoute !== 'home'}
    >
      {currentRoute === 'community' ? (
        <CommunityPage navigate={navigate} currentUser={currentUser} onLogout={handleLogout} />
      ) : currentRoute === 'profile' || currentRoute === 'public-profile' ? (
        <FogslyProfilePage navigate={navigate} currentUser={currentUser} targetUserId={profileTargetUserId} />
      ) : currentRoute === 'fog-jobs' || currentRoute === 'jobs' ? (
        <JobsExplorer navigate={navigate} currentUser={currentUser} />
      ) : currentRoute === 'events' ? (
        <EventsExplorer navigate={navigate} currentUser={currentUser} />
      ) : (
        <HomePage navigate={navigate} isLoggedIn={isLoggedIn} />
      )}
    </FogslyShell>
  );
}
