import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../src/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
  onActionComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onActionComplete,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    await install();
    onActionComplete?.();
  };

  if (isInstallable) {
    if (variant === 'menu') {
      return (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-[#489FFF] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install FOGSLY App</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#081440] dark:bg-[#489FFF] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#081440] hover:bg-[#0d1f5c] dark:hover:bg-[#6ab3ff] transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'menu' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-[#489FFF] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install on iOS</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#081440] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#489FFF]" />
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        {showIOSGuide && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#081440]/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-[#081440] dark:text-white">
                  Install FOGSLY on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowIOSGuide(false);
                    onActionComplete?.();
                  }}
                  aria-label="Close install instructions"
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="font-bold text-[#081440] dark:text-[#489FFF]">1.</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1"><Share className="w-3 h-3" /> Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-bold text-[#081440] dark:text-[#489FFF]">2.</span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  onActionComplete?.();
                }}
                className="mt-5 w-full rounded-xl bg-[#081440] dark:bg-[#489FFF] py-2.5 text-xs font-semibold text-white dark:text-[#081440] hover:opacity-95 transition-opacity"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
