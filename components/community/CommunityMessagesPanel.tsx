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
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityConversation,
  CommunityMessage,
  CommunityPost,
} from './types';
import { formatRelativeTime } from './communityData';
import { getConversationId } from '../../firebase/services/communityService';
import { MemberRankBadge } from './MemberRankBadge';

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
  onSendMessage: (otherUserId: string, text: string) => void;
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
  const [draft, setDraft] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeConversationId));
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const connectionById = useMemo(() => {
    const map = new Map<string, CommunityAuthor>();
    acceptedConnections.forEach((c) => map.set(c.id, c));
    return map;
  }, [acceptedConnections]);

  const visibleConnections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return acceptedConnections
      .filter((c) => !blockedUserIds.has(c.id))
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
  }, [acceptedConnections, blockedUserIds, search, conversations, currentUserId]);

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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartner || !draft.trim()) return;
    onSendMessage(activePartner.id, draft.trim());
    setDraft('');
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
    <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[72vh]">
      {/* Conversation List */}
      <div
        className={`md:col-span-4 border-b md:border-b-0 md:border-r border-[#E5EAF2] dark:border-slate-800 flex flex-col ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 border-b border-[#E5EAF2] dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">Messages</h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {visibleConnections.length} connections
            </span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search connections..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E5EAF2] dark:divide-slate-800/70">
          {visibleConnections.map((conn) => {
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
                <img
                  src={conn.avatar}
                  alt={conn.name}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#E5EAF2] dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white truncate">
                      <span className="truncate">{conn.name}</span>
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
                      <span className="px-1.5 py-0.5 rounded-full bg-[#489FFF] text-white text-[10px] font-bold tabular-nums shrink-0">
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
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
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(activePartner)}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <img
                    src={activePartner.avatar}
                    alt={activePartner.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white truncate hover:text-[#489FFF]">
                      <span className="truncate">{activePartner.name}</span>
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
            <form
              onSubmit={handleSend}
              className="p-3 border-t border-[#E5EAF2] dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#0D1527]"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Message ${activePartner.name}...`}
                className="flex-1 px-3.5 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
