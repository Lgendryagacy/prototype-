import React, { useEffect, useRef, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Header from '../Header';
import Footer from '../Footer';
import { OfflineIndicator } from '../common/OfflineIndicator';
import { KeyboardShortcutsModal } from '../common/KeyboardShortcutsModal';
import { type Theme, type Route } from '../../types';
import { type User as AppUser } from '../../types/user';

interface FogslyShellProps {
  currentTheme: Theme;
  setCurrentTheme: (theme: Theme) => void;
  navigate: (route: Route | string, params?: 'login' | 'signup' | Record<string, any>) => void;
  isLoggedIn: boolean;
  onLogout: () => void;
  currentUser: AppUser | null;
  currentRoute: Route;
  showFooter?: boolean;
  children: React.ReactNode;
}

export const FogslyShell: React.FC<FogslyShellProps> = ({
  currentTheme,
  setCurrentTheme,
  navigate,
  isLoggedIn,
  onLogout,
  currentUser,
  currentRoute,
  showFooter = true,
  children,
}) => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [awaitingGoTarget, setAwaitingGoTarget] = useState(false);
  const goTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const clearGoChord = () => {
      if (goTimeoutRef.current !== null) {
        window.clearTimeout(goTimeoutRef.current);
        goTimeoutRef.current = null;
      }
      setAwaitingGoTarget(false);
    };

    const isEditableElement = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      const key = e.key.toLowerCase();

      if (e.key === '?') {
        e.preventDefault();
        clearGoChord();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        clearGoChord();
        setShortcutsOpen(false);
        return;
      }

      if (e.key === '/' && !shortcutsOpen) {
        const candidates = [
          ...Array.from(
            document.querySelectorAll<HTMLInputElement>('[data-community-search-input="true"]')
          ),
          ...Array.from(
            document.querySelectorAll<HTMLInputElement>('[data-global-search-input="true"]')
          ),
        ];
        const visibleSearch = candidates.find((el) => el.offsetParent !== null);
        if (visibleSearch) {
          e.preventDefault();
          clearGoChord();
          visibleSearch.focus();
        }
        return;
      }

      if (awaitingGoTarget) {
        clearGoChord();
        if (key === 'c') {
          e.preventDefault();
          setShortcutsOpen(false);
          navigate('community');
          return;
        }
        if (key === 'j') {
          e.preventDefault();
          setShortcutsOpen(false);
          navigate('fog-jobs');
          return;
        }
        if (key === 'e') {
          e.preventDefault();
          setShortcutsOpen(false);
          navigate('events');
          return;
        }
        if (key === 'h') {
          e.preventDefault();
          setShortcutsOpen(false);
          navigate('home');
          return;
        }
      }

      if (key === 'g') {
        setAwaitingGoTarget(true);
        if (goTimeoutRef.current !== null) {
          window.clearTimeout(goTimeoutRef.current);
        }
        goTimeoutRef.current = window.setTimeout(() => {
          setAwaitingGoTarget(false);
          goTimeoutRef.current = null;
        }, 1000);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      clearGoChord();
    };
  }, [awaitingGoTarget, navigate, shortcutsOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[--color-bg-primary] text-[--color-text-primary] transition-colors duration-300">
      <Toaster position="top-right" containerStyle={{ zIndex: 99999 }} />
      <OfflineIndicator />

      {currentRoute === 'community' ? (
        <div className="hidden lg:block">
          <Header
            currentTheme={currentTheme}
            setCurrentTheme={setCurrentTheme}
            navigate={navigate as (route: Route, params?: 'login' | 'signup' | Record<string, any>) => void}
            isLoggedIn={isLoggedIn}
            onLogout={onLogout}
            currentUser={currentUser}
            enableBottomMobileBar={false}
            currentRoute={currentRoute}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        </div>
      ) : (
        <Header
          currentTheme={currentTheme}
          setCurrentTheme={setCurrentTheme}
          navigate={navigate as (route: Route, params?: 'login' | 'signup' | Record<string, any>) => void}
          isLoggedIn={isLoggedIn}
          onLogout={onLogout}
          currentUser={currentUser}
          enableBottomMobileBar={true}
          currentRoute={currentRoute}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      )}

      <main className="flex-1 flex flex-col w-full">
        {children}
      </main>

      {showFooter && (
        <div className={currentRoute === 'community' ? 'hidden lg:block' : undefined}>
          <Footer navigate={navigate as (route: Route) => void} />
        </div>
      )}

      {awaitingGoTarget && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[120] hidden md:flex items-center gap-2 rounded-xl bg-[#081440] text-white border border-[#489FFF]/40 px-3.5 py-2 text-xs font-medium shadow-xl"
        >
          <kbd className="px-1.5 py-0.5 rounded bg-white/15 text-[#489FFF] font-bold">G</kbd>
          <span>Press C (Community), J (Jobs), E (Events), or H (Home)</span>
        </div>
      )}

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        navigate={navigate}
        currentRoute={currentRoute}
      />
    </div>
  );
};

export default FogslyShell;
