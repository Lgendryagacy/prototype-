import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Send,
  Search,
  MessageSquare,
  ExternalLink,
  ShieldBan,
  Flag,
  CheckCheck,
  Check,
  Users,
  ArrowLeft,
  FileText,
  X,
  BadgeCheck,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityConversation,
  CommunityMessage,
  CommunityPost,
} from './types';
import { formatRelativeTime } from './communityData';
import { getConversationId } from '../../services/communityService';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface CommunityMessagesPanelProps {
  currentUserId: string;
  acceptedConnections: CommunityAuthor[];
  blockedUserIds: Set<string>;
  conversations: CommunityConversation[];
  messages: CommunityMessage[];
  posts: CommunityPost[];
  activeConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
  onStartConversation: (otherUserId: string) => void;
  onSendMessage: (otherUserId: string, text: string, sharedPostId?: string) => void;
  onOpenSharedPost: (postId: string) => void;
  onOpenProfile: (member: CommunityAuthor) => void;
  onBlockUser: (userId: string) => void;
  onReportMessage: (msg: CommunityMessage) => void;
  onGoToConnections: () => void;
}

export const CommunityMessagesPanel: React.FC<CommunityMessagesPanelProps> = ({
  currentUserId,
  acceptedConnections,
  blockedUserIds,
  conversations,
  messages,
  posts,
  activeConversationId,
  onSelectConversation,
  onStartConversation,
  onSendMessage,
  onOpenSharedPost,
  onOpenProfile,
  onBlockUser,
  onReportMessage,
  onGoToConnections,
}) => {
  const [search, setSearch] = useState('');
  const [listFilter, setListFilter] = useState<'all' | 'unread'>('all');
  const [draft, setDraft] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeConversationId));
  const [postPickerOpen, setPostPickerOpen] = useState(false);
  const [postPickerQuery, setPostPickerQuery] = useState('');
  const [attachedPostId, setAttachedPostId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const connectionById = useMemo(() => {
    const map = new Map<string, CommunityAuthor>();
    acceptedConnections.forEach((c) => map.set(c.id, c));
    return map;
  }, [acceptedConnections]);

  const totalUnreadThreads = useMemo(() => {
    return acceptedConnections.filter((conn) => {
      const convId = getConversationId(currentUserId, conn.id);
      const conv = conversations.find((c) => c.id === convId);
      return (conv?.unreadByUserId?.[currentUserId] || 0) > 0;
    }).length;
  }, [acceptedConnections, conversations, currentUserId]);

  const visibleConnections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return acceptedConnections
      .filter((c) => !blockedUserIds.has(c.id))
      .filter((c) => {
        if (listFilter !== 'unread') return true;
        const convId = getConversationId(currentUserId, c.id);
        const conv = conversations.find((conv) => conv.id === convId);
        return (conv?.unreadByUserId?.[currentUserId] || 0) > 0;
      })
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.headline.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const convA = conversations.find((c) => c.id === getConversationId(currentUserId, a.id));
        const convB = conversations.find((c) => c.id === getConversationId(currentUserId, b.id));
        const timeA = convA ? new Date(convA.lastMessageAt).getTime() : 0;
        const timeB = convB ? new Date(convB.lastMessageAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [acceptedConnections, blockedUserIds, search, listFilter, conversations, currentUserId]);

  const activeConv = useMemo(() => {
    if (!activeConversationId) return null;
    return conversations.find((c) => c.id === activeConversationId) || null;
  }, [conversations, activeConversationId]);

  const activePartner: CommunityAuthor | null = useMemo(() => {
    if (!activeConversationId) return null;
    const parts = activeConversationId.split('__');
    const otherId = parts.find((p) => p !== currentUserId);
    if (!otherId) return null;
    return connectionById.get(otherId) || null;
  }, [activeConversationId, currentUserId, connectionById]);

  const activeMessages = useMemo(() => {
    if (!activeConversationId) return [];
    return messages
      .filter((m) => m.conversationId === activeConversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [messages, activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, activeConversationId]);

  useEffect(() => {
    if (activeConversationId) {
      setMobileShowThread(true);
    }
  }, [activeConversationId]);

  useEffect(() => {
    if (!postPickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPostPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPostPickerOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [postPickerOpen]);

  const approvedPosts = useMemo(() => {
    const q = postPickerQuery.trim().toLowerCase();
    return posts
      .filter((p) => p.status === 'approved')
      .filter(
        (p) =>
          !q ||
          (p.title || '').toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.author.name.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [posts, postPickerQuery]);

  const attachedPost = useMemo(
    () => (attachedPostId ? posts.find((p) => p.id === attachedPostId) || null : null),
    [posts, attachedPostId]
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartner || (!draft.trim() && !attachedPostId)) return;
    onSendMessage(activePartner.id, draft.trim(), attachedPostId || undefined);
    setDraft('');
    setAttachedPostId(null);
    setPostPickerOpen(false);
  };

  if (acceptedConnections.length === 0) {
    return (
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
        <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
        <h2 className="text-base font-bold text-[#081440] dark:text-white">
          Private Messaging for Accepted Connections
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          To prevent unsolicited spam, 1-to-1 messaging is unlocked once both members accept a connection request.
        </p>
        <button
          type="button"
          onClick={onGoToConnections}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
        >
          <Users className="w-3.5 h-3.5" />
          Manage Connections
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-210px)] min-h-[480px] max-h-[680px]">
      {/* Conversation List */}
      <div
        className={`md:col-span-4 border-b md:border-b-0 md:border-r border-[#E5EAF2] dark:border-slate-800 flex flex-col min-h-0 ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 border-b border-[#E5EAF2] dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">Messages</h2>
            <div className="inline-flex items-center rounded-lg bg-[#F5F7FB] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setListFilter('all')}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  listFilter === 'all'
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                All ({acceptedConnections.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('unread')}
                className={`px-2 py-0.5 rounded-md transition-colors tabular-nums ${
                  listFilter === 'unread'
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Unread ({totalUnreadThreads})
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search connections..."
              className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear connection search"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E5EAF2] dark:divide-slate-800/70">
          {visibleConnections.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 space-y-2">
              <p>
                {search.trim()
                  ? `No connections match "${search.trim()}".`
                  : listFilter === 'unread'
                  ? 'All caught up — no unread messages.'
                  : 'No active connections visible.'}
              </p>
              {(search.trim() || listFilter === 'unread') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setListFilter('all');
                  }}
                  className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                >
                  Show all connections
                </button>
              )}
            </div>
          ) : (
            visibleConnections.map((conn) => {
              const convId = getConversationId(currentUserId, conn.id);
              const conv = conversations.find((c) => c.id === convId);
              const unread = conv?.unreadByUserId?.[currentUserId] || 0;
              const isSelected = activeConversationId === convId;

              return (
                <button
                  key={conn.id}
                  type="button"
                  onClick={() => {
                    if (conv) {
                      onSelectConversation(conv.id);
                    } else {
                      onStartConversation(conn.id);
                    }
                    setMobileShowThread(true);
                  }}
                  className={`w-full flex items-start gap-2.5 p-3 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#489FFF]/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <MemberAvatar
                    src={conn.avatar}
                    name={conn.name}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-white truncate">
                        <span className="truncate">{conn.name}</span>
                        {conn.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <MemberRankBadge rank={conn.rank} seedId={conn.id || conn.username} size="xs" />
                      </span>
                      {conv && (
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {conv?.lastMessageText || 'Start a 1-to-1 conversation'}
                      </span>
                      {unread > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#2563EB] dark:bg-[#489FFF] text-white dark:text-[#081440] text-[10px] font-bold tabular-nums shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Conversation Thread */}
      <div
        className={`md:col-span-8 flex flex-col min-h-[460px] ${
          !mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        {!activePartner ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 dark:text-slate-400">
            <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Select a connection to chat
            </p>
            <p className="text-xs mt-1">
              Share opportunities, coordinate collaborations, or discuss Community posts privately.
            </p>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="px-4 py-3 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  aria-label="Back to conversations"
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(activePartner)}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <MemberAvatar
                    src={activePartner.avatar}
                    name={activePartner.name}
                    size="md"
                    className="w-8 h-8"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white truncate hover:text-[#2563EB] dark:hover:text-[#489FFF]">
                      <span className="truncate">{activePartner.name}</span>
                      {activePartner.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      )}
                      <MemberRankBadge
                        rank={activePartner.rank}
                        seedId={activePartner.id || activePartner.username}
                        size="xs"
                      />
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      @{activePartner.username} · {activePartner.headline}
                    </div>
                  </div>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onBlockUser(activePartner.id)}
                title="Block this user"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300"
              >
                <ShieldBan className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Block</span>
              </button>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]/60 dark:bg-slate-950/30">
              {activeMessages.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  Say hello to {activePartner.name}. Only accepted connections can exchange private messages.
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine = msg.senderId === currentUserId;
                  const sharedPost = msg.sharedPostId
                    ? posts.find((p) => p.id === msg.sharedPostId && p.status === 'approved')
                    : null;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                            : 'bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {msg.text && <p className="whitespace-pre-line break-words">{msg.text}</p>}

                        {/* Rich Shared Post Preview (Referenced by postId, never duplicated) */}
                        {msg.sharedPostId && (
                          <div
                            className={`mt-2 p-2.5 rounded-xl border text-left ${
                              isMine
                                ? 'bg-white/10 border-white/20 text-white dark:bg-[#081440]/15 dark:border-[#081440]/20 dark:text-[#081440]'
                                : 'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5EAF2] dark:border-slate-700'
                            }`}
                          >
                            {sharedPost ? (
                              <>
                                <div className="text-[10px] opacity-80">
                                  Shared Community Post · {sharedPost.category}
                                </div>
                                <div className="text-xs font-bold mt-0.5 line-clamp-2">
                                  {sharedPost.title || sharedPost.content.slice(0, 90)}
                                </div>
                                <div className="text-[11px] opacity-80 mt-0.5">
                                  By {sharedPost.author.name}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onOpenSharedPost(sharedPost.id)}
                                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold underline"
                                >
                                  Open Original Post
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              </>
                            ) : (
                              <div className="text-[11px] opacity-75">
                                Shared post is no longer publicly available.
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-slate-400 tabular-nums">
                        <span>{formatRelativeTime(msg.createdAt)}</span>
                        {isMine &&
                          (msg.readAt ? (
                            <CheckCheck className="w-3 h-3 text-[#489FFF]" />
                          ) : (
                            <Check className="w-3 h-3" />
                          ))}
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => onReportMessage(msg)}
                            className="hover:text-rose-500 inline-flex items-center gap-0.5"
                          >
                            <Flag className="w-2.5 h-2.5" /> Report
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="relative border-t border-[#E5EAF2] dark:border-slate-800 bg-white dark:bg-[#0D1527]">
              {/* Attached Post Preview Chip */}
              {attachedPost && (
                <div className="px-3 pt-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-[#13223F] border border-[#DBEAFE] dark:border-[#1E3A5F] text-xs min-w-0 flex-1">
                    <FileText className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                    <span className="font-semibold text-[#081440] dark:text-white truncate">
                      {attachedPost.title || attachedPost.content}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                      by {attachedPost.author.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedPostId(null)}
                    aria-label="Remove attached post"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Share Community Post Popover */}
              {postPickerOpen && (
                <div
                  ref={pickerRef}
                  className="absolute bottom-full left-3 right-3 sm:right-auto sm:w-96 mb-2 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-2xl p-3 space-y-2 z-30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#081440] dark:text-white">
                      Share a Community Post
                    </span>
                    <button
                      type="button"
                      onClick={() => setPostPickerOpen(false)}
                      aria-label="Close post picker"
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={postPickerQuery}
                    onChange={(e) => setPostPickerQuery(e.target.value)}
                    placeholder="Filter discussions by title or author..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                  />
                  <div className="max-h-48 overflow-y-auto divide-y divide-[#E5EAF2] dark:divide-slate-800">
                    {approvedPosts.length === 0 ? (
                      <div className="py-4 text-center text-xs text-slate-500">
                        No matching posts available.
                      </div>
                    ) : (
                      approvedPosts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setAttachedPostId(p.id);
                            setPostPickerOpen(false);
                          }}
                          className="w-full text-left py-2 px-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                            {p.title || p.content}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {p.author.name} · {p.category}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPostPickerOpen((v) => !v)}
                  title="Attach a Community post"
                  aria-label="Attach a Community post"
                  className={`p-2 rounded-lg border transition-colors shrink-0 ${
                    attachedPostId || postPickerOpen
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] dark:border-[#489FFF] dark:bg-[#489FFF]/15 dark:text-[#489FFF]'
                      : 'border-[#E5EAF2] dark:border-slate-700 text-slate-500 hover:text-[#081440] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activePartner.name}...`}
                  className="flex-1 min-w-0 px-3.5 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() && !attachedPostId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
