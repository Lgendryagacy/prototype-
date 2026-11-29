import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../src/hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 z-[95] flex items-center gap-2.5 rounded-xl bg-[#081440] text-white border border-[#489FFF]/40 px-3.5 py-2 text-xs font-medium shadow-xl max-w-[calc(100vw-2rem)]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#489FFF] shrink-0" />
      <span>Offline Mode: Viewing cached FOGSLY content</span>
    </div>
  );
};
