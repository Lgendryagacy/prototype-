import React, { useState, useMemo, useEffect } from 'react';
import { X, Search, Send, Check, Users } from 'lucide-react';
import { CommunityAuthor, CommunityPost } from './types';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface ShareToConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: CommunityPost | null;
  acceptedConnections: CommunityAuthor[];
  onSendShare: (recipientIds: string[], postId: string, note: string) => void;
  onGoToConnections: () => void;
}

export const ShareToConnectionModal: React.FC<ShareToConnectionModalProps> = ({
  isOpen,
  onClose,
  post,
  acceptedConnections,
  onSendShare,
  onGoToConnections,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return acceptedConnections;
    return acceptedConnections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.headline.toLowerCase().includes(q)
    );
  }, [acceptedConnections, query]);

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

  if (!isOpen || !post) return null;

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSend = () => {
    if (selectedIds.length === 0) return;
    onSendShare(selectedIds, post.id, note.trim());
    setSelectedIds([]);
    setNote('');
    setQuery('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share with Accepted Connections"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-[#081440] dark:text-white">
              Share with Accepted Connections
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sends a live preview linked directly to this Community post.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Post Preview Strip */}
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500">
              {post.author.name} · {post.category}
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 mt-0.5">
              {post.title || post.content}
            </div>
          </div>

          {acceptedConnections.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                No accepted connections yet
              </div>
              <p className="text-xs text-slate-500">
                Private post sharing is available for accepted mutual connections.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToConnections();
                }}
                className="mt-2 px-3.5 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
              >
                Explore Connections
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search connections..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1.5">
                {filtered.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 space-y-2">
                    <p>No connections match &ldquo;{query}&rdquo;.</p>
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="text-[#2563EB] dark:text-[#489FFF] font-semibold hover:underline"
                      >
                        Clear search
                      </button>
                    )}
                  </div>
                ) : (
                  filtered.map((conn) => {
                    const picked = selectedIds.includes(conn.id);
                    return (
                      <button
                        key={conn.id}
                        type="button"
                        onClick={() => toggle(conn.id)}
                        className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                          picked
                            ? 'border-[#489FFF] bg-[#489FFF]/10'
                            : 'border-[#E5EAF2] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MemberAvatar
                            src={conn.avatar}
                            name={conn.name}
                            size="md"
                            className="w-8 h-8"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white truncate">
                              <span className="truncate">{conn.name}</span>
                              <MemberRankBadge rank={conn.rank} seedId={conn.id || conn.username} size="xs" />
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              @{conn.username} · {conn.headline}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                            picked
                              ? 'bg-[#081440] border-[#081440] dark:bg-[#489FFF] dark:border-[#489FFF] text-white dark:text-[#081440]'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {picked && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add an optional message..."
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleSend}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send ({selectedIds.length})
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
