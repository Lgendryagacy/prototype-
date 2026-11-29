import React, { useState, useMemo, useEffect } from 'react';
import { Bell, CheckCheck, X, MessageSquare, Users, ThumbsUp, Megaphone, ShieldCheck, AtSign } from 'lucide-react';
import { CommunityNotification } from './types';
import { formatRelativeTime } from './communityData';

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: CommunityNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectNotification: (notification: CommunityNotification) => void;
}

const getNotificationIcon = (type: CommunityNotification['type']) => {
  switch (type) {
    case 'message':
      return <MessageSquare className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />;
    case 'connection_request':
    case 'connection_accepted':
    case 'follow':
      return <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
    case 'mention':
      return <AtSign className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />;
    case 'reaction':
      return <ThumbsUp className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
    case 'promotion_update':
      return <Megaphone className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />;
    case 'moderation':
      return <ShieldCheck className="w-3.5 h-3.5 text-[#081440] dark:text-[#489FFF]" />;
    default:
      return <Bell className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />;
  }
};

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [limitCount, setLimitCount] = useState(12);

  const filtered = useMemo(() => {
    const sorted = [...notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return filter === 'unread' ? sorted.filter((n) => !n.read) : sorted;
  }, [notifications, filter]);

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

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      role="region"
      aria-label="Community Notifications"
      className="fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[390px] max-w-full bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50"
    >
      <div className="px-4 py-3 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
          <span className="text-sm font-bold text-[#081440] dark:text-white">Notifications</span>
          {unreadCount > 0 && (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#489FFF]/15 text-[#2563EB] dark:text-[#489FFF] tabular-nums">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline px-1.5 py-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-4 py-2 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
            filter === 'all'
              ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
            filter === 'unread'
              ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-[#E5EAF2] dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {filter === 'unread' ? 'All caught up — no unread notifications.' : 'No notifications yet.'}
          </div>
        ) : (
          filtered.slice(0, limitCount).map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                if (!n.read) onMarkRead(n.id);
                onSelectNotification(n);
                onClose();
              }}
              className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-start gap-3 ${
                !n.read ? 'bg-[#489FFF]/5' : ''
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                {getNotificationIcon(n.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {n.title}
                  </div>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#489FFF] shrink-0" />
                  )}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                  {n.message}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                  {formatRelativeTime(n.createdAt)}
                </div>
              </div>
            </button>
          ))
        )}
        {filtered.length > limitCount && (
          <button
            type="button"
            onClick={() => setLimitCount((c) => c + 10)}
            className="w-full py-2.5 text-center text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Load more notifications
          </button>
        )}
      </div>
    </div>
  );
};
