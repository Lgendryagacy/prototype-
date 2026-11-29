import React, { useEffect } from 'react';
import { Briefcase, Calendar, Home, Keyboard, Search, Users, X } from 'lucide-react';
import { type Route } from '../../types';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  navigate: (route: Route | string) => void;
  currentRoute: Route;
}

interface ShortcutNavItem {
  label: string;
  description: string;
  route: Route;
  keys: [string, string];
  icon: React.ReactNode;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
  navigate,
  currentRoute,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const navigationShortcuts: ShortcutNavItem[] = [
    {
      label: 'Community',
      description: 'Open discussions, questions & network feed',
      route: 'community',
      keys: ['G', 'C'],
      icon: <Users className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />,
    },
    {
      label: 'Fog Jobs',
      description: 'Browse verified jobs & freelance opportunities',
      route: 'fog-jobs',
      keys: ['G', 'J'],
      icon: <Briefcase className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />,
    },
    {
      label: 'Events',
      description: 'Explore upcoming workshops & summits',
      route: 'events',
      keys: ['G', 'E'],
      icon: <Calendar className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />,
    },
    {
      label: 'Home',
      description: 'Return to FOGSLY landing overview',
      route: 'home',
      keys: ['G', 'H'],
      icon: <Home className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />,
    },
  ];

  const actionShortcuts = [
    {
      label: 'Focus Global Search',
      description: 'Search jobs, discussions, and events',
      keys: ['/'],
      icon: <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />,
    },
    {
      label: 'Toggle Shortcuts Menu',
      description: 'Open or close this quick reference',
      keys: ['?'],
      icon: <Keyboard className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#081440]/50 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF3FF] dark:bg-[#489FFF]/15 text-[#081440] dark:text-[#489FFF] flex items-center justify-center">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="keyboard-shortcuts-title"
                className="text-sm font-bold text-[#081440] dark:text-white"
              >
                Keyboard Shortcuts
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Navigate quickly across FOGSLY or click any section below
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#081440] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="p-5 space-y-5">
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
              Go to Section
            </div>
            <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800 border border-[#E5EAF2] dark:border-slate-800 rounded-xl overflow-hidden">
              {navigationShortcuts.map((item) => {
                const isActive =
                  currentRoute === item.route ||
                  (item.route === 'fog-jobs' && currentRoute === 'jobs');
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => {
                      navigate(item.route);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'bg-[#EBF3FF]/70 dark:bg-[#489FFF]/10'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#081440] dark:text-white">
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-semibold text-[#2563EB] dark:text-[#489FFF]">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <kbd className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded-md bg-[#F5F7FB] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-semibold text-[#081440] dark:text-slate-200 shadow-[0_1px_0_rgba(8,20,64,0.06)]">
                        {item.keys[0]}
                      </kbd>
                      <span className="text-[10px] text-slate-400 font-medium">then</span>
                      <kbd className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded-md bg-[#F5F7FB] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-semibold text-[#081440] dark:text-slate-200 shadow-[0_1px_0_rgba(8,20,64,0.06)]">
                        {item.keys[1]}
                      </kbd>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* General Controls */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
              General
            </div>
            <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800 border border-[#E5EAF2] dark:border-slate-800 rounded-xl overflow-hidden">
              {actionShortcuts.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white dark:bg-[#0D1527]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <div>
                      <div className="text-xs font-semibold text-[#081440] dark:text-white">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.keys.map((key) => (
                      <kbd
                        key={key}
                        className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded-md bg-[#F5F7FB] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-semibold text-[#081440] dark:text-slate-200 shadow-[0_1px_0_rgba(8,20,64,0.06)]"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white dark:bg-[#0D1527]">
                <span className="text-xs font-semibold text-[#081440] dark:text-white">
                  Close Active Modal or Menu
                </span>
                <kbd className="h-6 px-2 inline-flex items-center justify-center rounded-md bg-[#F5F7FB] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-semibold text-[#081440] dark:text-slate-200 shadow-[0_1px_0_rgba(8,20,64,0.06)]">
                  Esc
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
