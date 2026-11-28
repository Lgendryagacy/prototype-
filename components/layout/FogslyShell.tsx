import React from 'react';
import { Toaster } from 'react-hot-toast';
import Header from '../Header';
import Footer from '../Footer';
import { type Theme, type Route } from '../../types';
import { type User as FirebaseUser } from '../../firebase/types/user';

interface FogslyShellProps {
  currentTheme: Theme;
  setCurrentTheme: (theme: Theme) => void;
  navigate: (route: Route | string, params?: 'login' | 'signup' | Record<string, any>) => void;
  isLoggedIn: boolean;
  onLogout: () => void;
  currentUser: FirebaseUser | null;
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
  return (
    <div className="min-h-screen flex flex-col bg-[--color-bg-primary] text-[--color-text-primary] transition-colors duration-300">
      <Toaster position="top-right" containerStyle={{ zIndex: 99999 }} />

      {currentRoute !== 'community' && (
        <Header
          currentTheme={currentTheme}
          setCurrentTheme={setCurrentTheme}
          navigate={navigate as (route: Route, params?: 'login' | 'signup' | Record<string, any>) => void}
          isLoggedIn={isLoggedIn}
          onLogout={onLogout}
          currentUser={currentUser}
          enableBottomMobileBar={true}
          currentRoute={currentRoute}
        />
      )}

      <main className="flex-1 flex flex-col w-full">
        {children}
      </main>

      {showFooter && <Footer navigate={navigate as (route: Route) => void} />}
    </div>
  );
};

export default FogslyShell;
