import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BadgeCheck,
  UserPlus,
  UserCheck,
  Users,
  MessageSquare,
  ShieldBan,
  Flag,
  MapPin,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityFollow,
  CommunityPost,
} from './types';
import { formatRelativeTime } from './communityData';
import { MemberNftBannerCard, MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: CommunityAuthor | null;
  currentUserId?: string;
  posts: CommunityPost[];
  comments: CommunityComment[];
  follows: CommunityFollow[];
  connections: CommunityConnectionRecord[];
  isBlocked: boolean;
  canConnectResult: { allowed: boolean; reason?: string };
  onToggleFollow: (targetUserId: string) => void;
  onSendConnectionRequest: (targetUserId: string) => void;
  onMessageUser: (targetUserId: string) => void;
  onToggleBlock: (targetUserId: string) => void;
  onReportUser: (member: CommunityAuthor) => void;
  onOpenPost: (postId: string) => void;
  onOpenFullProfile?: (member: CommunityAuthor) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  member,
  currentUserId,
  posts,
  comments,
  follows,
  connections,
  isBlocked,
  canConnectResult,
  onToggleFollow,
  onSendConnectionRequest,
  onMessageUser,
  onToggleBlock,
  onReportUser,
  onOpenPost,
  onOpenFullProfile,
}) => {
  const [tab, setTab] = useState<'posts' | 'comments'>('posts');

  const stats = useMemo(() => {
    if (!member) return { followers: 0, following: 0, connectionsCount: 0, memberPosts: [], memberComments: [] };
    const followers = follows.filter((f) => f.followingId === member.id).length;
    const following = follows.filter((f) => f.followerId === member.id).length;
    const connectionsCount = connections.filter(
      (c) => c.status === 'accepted' && (c.senderId === member.id || c.receiverId === member.id)
    ).length;
    const memberPosts = posts
      .filter((p) => p.authorId === member.id && p.status === 'approved')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const memberComments = comments
      .filter((c) => c.authorId === member.id && !c.isDeleted)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { followers, following, connectionsCount, memberPosts, memberComments };
  }, [member, follows, connections, posts, comments]);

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

  if (!isOpen || !member) return null;

  const isMe = currentUserId === member.id;
  const isFollowing = Boolean(
    currentUserId && follows.some((f) => f.followerId === currentUserId && f.followingId === member.id)
  );
  const connectionRecord = currentUserId
    ? connections.find(
        (c) =>
          (c.status === 'accepted' || c.status === 'pending') &&
          ((c.senderId === currentUserId && c.receiverId === member.id) ||
            (c.senderId === member.id && c.receiverId === currentUserId))
      )
    : undefined;

  const isConnected = connectionRecord?.status === 'accepted';
  const isPendingConn = connectionRecord?.status === 'pending';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${member.name} community profile`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            FOGSLY Community Profile
          </span>
          <div className="flex items-center gap-2">
            {onOpenFullProfile && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullProfile(member);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-[#13223F] text-[#2563EB] dark:text-[#489FFF] text-[11px] font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A5F] transition-colors"
              >
                Open Full Profile →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile dialog"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Identity Block */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <MemberAvatar
                src={member.avatar}
                name={member.name}
                size="xl"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-bold text-[#081440] dark:text-white truncate">
                    {member.name}
                  </h2>
                  {member.verified && <BadgeCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />}
                  <MemberRankBadge
                    rank={member.rank}
                    seedId={member.id || member.username}
                    size="sm"
                  />
                </div>
                <div className="text-xs text-slate-500">@{member.username}</div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
                  {member.headline}
                </div>
                {member.location && (
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                    <MapPin className="w-3 h-3" /> {member.location}
                  </div>
                )}
                <div className="mt-2.5">
                  <MemberNftBannerCard rank={member.rank} seedId={member.id || member.username} />
                </div>
              </div>
            </div>

            {!isMe && currentUserId && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFollow(member.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    isFollowing
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      : 'bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440]'
                  }`}
                >
                  {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                  {isFollowing ? 'Following' : 'Follow'}
                </button>

                {isConnected ? (
                  <button
                    type="button"
                    onClick={() => {
                      onMessageUser(member.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#081440] dark:border-[#489FFF] text-[#081440] dark:text-[#489FFF] text-xs font-semibold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </button>
                ) : isPendingConn ? (
                  <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 font-medium">
                    Request Pending
                  </span>
                ) : canConnectResult.allowed ? (
                  <button
                    type="button"
                    onClick={() => onSendConnectionRequest(member.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#489FFF]"
                  >
                    <Users className="w-3.5 h-3.5" /> Connect
                  </button>
                ) : null}
              </div>
            )}
          </div>

          {member.bio && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {member.bio}
            </p>
          )}

          {/* Minimal Skills & Interests */}
          {((member.skills && member.skills.length > 0) || (member.interests && member.interests.length > 0)) && (
            <div className="space-y-2 text-xs">
              {member.skills && member.skills.length > 0 && (
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Skills: </span>
                  {member.skills.join(' · ')}
                </div>
              )}
              {member.interests && member.interests.length > 0 && (
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Interests: </span>
                  {member.interests.join(' · ')}
                </div>
              )}
            </div>
          )}

          {/* Metrics Row */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 py-3 border-y border-[#E5EAF2] dark:border-slate-800 text-center tabular-nums">
            <div>
              <div className="text-sm font-bold text-[#081440] dark:text-white">{stats.memberPosts.length}</div>
              <div className="text-[11px] text-slate-500">Posts</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[#081440] dark:text-white">{stats.memberComments.length}</div>
              <div className="text-[11px] text-slate-500">Comments</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[#081440] dark:text-white">{stats.followers}</div>
              <div className="text-[11px] text-slate-500">Followers</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[#081440] dark:text-white">{stats.following}</div>
              <div className="text-[11px] text-slate-500">Following</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[#081440] dark:text-white">{stats.connectionsCount}</div>
              <div className="text-[11px] text-slate-500">Connections</div>
            </div>
          </div>

          {/* Activity Tabs */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('posts')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  tab === 'posts'
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Posts ({stats.memberPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('comments')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  tab === 'comments'
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Public Activity ({stats.memberComments.length})
              </button>
            </div>

            {tab === 'posts' ? (
              stats.memberPosts.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">No published Community posts yet.</p>
              ) : (
                <div className="space-y-2">
                  {stats.memberPosts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onOpenPost(p.id);
                        onClose();
                      }}
                      className="w-full text-left p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF]"
                    >
                      <div className="text-[11px] text-slate-500">
                        {p.category} · {formatRelativeTime(p.publishedAt || p.createdAt)}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-1">
                        {p.title || p.content}
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : stats.memberComments.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No public comments yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.memberComments.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onOpenPost(c.postId);
                      onClose();
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF]"
                  >
                    <div className="text-[11px] text-slate-500">{formatRelativeTime(c.createdAt)}</div>
                    <div className="text-xs text-slate-700 dark:text-slate-200 mt-0.5 line-clamp-2">
                      {c.content}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Safety Controls */}
          {!isMe && currentUserId && (
            <div className="pt-3 border-t border-[#E5EAF2] dark:border-slate-800 flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => onToggleBlock(member.id)}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
              >
                <ShieldBan className="w-3.5 h-3.5" />
                {isBlocked ? 'Unblock User' : 'Block User'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onReportUser(member);
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
              >
                <Flag className="w-3.5 h-3.5" />
                Report User
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
