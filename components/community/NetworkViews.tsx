import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  MessageSquare,
  Check,
  X,
  Shield,
  ShieldBan,
  Bookmark,
  FileText,
  Activity,
  Lock,
  Plus,
  Star,
  Search,
  BadgeCheck,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityFollow,
  CommunityPost,
  CommunityUserSettings,
  ConnectionPrivacy,
  OpportunityRating,
} from './types';
import { formatRelativeTime, REACTION_META } from './communityData';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

// ============================================================================
// MY POSTS VIEW
// ============================================================================

interface MyPostsViewProps {
  posts: CommunityPost[];
  initialTab?: 'all' | 'approved' | 'pending' | 'rejected' | 'draft';
  renderPostCard: (post: CommunityPost) => React.ReactNode;
  onOpenComposer: () => void;
}

export const MyPostsView: React.FC<MyPostsViewProps> = ({
  posts,
  initialTab = 'all',
  renderPostCard,
  onOpenComposer,
}) => {
  const [tab, setTab] = useState<'all' | 'approved' | 'pending' | 'rejected' | 'draft'>(initialTab);
  const [query, setQuery] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const counts = useMemo(
    () => ({
      all: posts.length,
      approved: posts.filter((p) => p.status === 'approved').length,
      pending: posts.filter((p) => p.status === 'pending' || p.status === 'changes_requested').length,
      rejected: posts.filter((p) => p.status === 'rejected').length,
      draft: posts.filter((p) => p.status === 'draft').length,
    }),
    [posts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (tab === 'pending' && p.status !== 'pending' && p.status !== 'changes_requested') return false;
      else if (tab !== 'all' && tab !== 'pending' && p.status !== tab) return false;
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [posts, tab, query]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#081440] dark:text-white">My Posts & Drafts</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between Posted items, saved Drafts, Pending Review requests, or posts with feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenComposer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> New Post
          </button>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All', count: counts.all },
              { id: 'approved', label: 'Posted', count: counts.approved },
              { id: 'draft', label: 'Drafts', count: counts.draft },
              { id: 'pending', label: 'Pending Review', count: counts.pending },
              { id: 'rejected', label: 'Rejected', count: counts.rejected },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                  tab === item.id
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter your posts..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-10 text-center space-y-2.5">
          <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-900 dark:text-white">No posts in this view</div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {query
              ? `No posts matched "${query}". Try clearing your search filter.`
              : 'Create a discussion, question, poll, or knowledge-sharing post to contribute to FOGSLY Community.'}
          </p>
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF]"
            >
              Clear search
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenComposer}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Create a Post
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">{filtered.map((p) => renderPostCard(p))}</div>
      )}
    </div>
  );
};

// ============================================================================
// MY ACTIVITY VIEW
// ============================================================================

interface MyActivityViewProps {
  currentUserId: string;
  posts: CommunityPost[];
  comments: CommunityComment[];
  ratings: OpportunityRating[];
  onOpenPost: (postId: string) => void;
}

export const MyActivityView: React.FC<MyActivityViewProps> = ({
  currentUserId,
  posts,
  comments,
  ratings,
  onOpenPost,
}) => {
  const myComments = useMemo(
    () =>
      comments
        .filter((c) => c.authorId === currentUserId && !c.isDeleted)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [comments, currentUserId]
  );

  const myReactedPosts = useMemo(
    () => posts.filter((p) => Boolean(p.userReactions?.[currentUserId])),
    [posts, currentUserId]
  );

  const myRatings = useMemo(
    () => ratings.filter((r) => r.reviewerId === currentUserId && r.status === 'active'),
    [ratings, currentUserId]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#081440] dark:text-[#489FFF]" />
          <h1 className="text-lg font-bold text-[#081440] dark:text-white">My Activity</h1>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800">
            <div className="text-lg font-bold text-[#081440] dark:text-white tabular-nums">{myComments.length}</div>
            <div className="text-xs text-slate-500">Comments & Replies</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800">
            <div className="text-lg font-bold text-[#081440] dark:text-white tabular-nums">{myReactedPosts.length}</div>
            <div className="text-xs text-slate-500">Post Reactions</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800">
            <div className="text-lg font-bold text-[#081440] dark:text-white tabular-nums">{myRatings.length}</div>
            <div className="text-xs text-slate-500">Opportunity Reviews</div>
          </div>
        </div>
      </div>

      {/* Recent Comments */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#081440] dark:text-white">Recent Comments & Replies</h2>
        {myComments.length === 0 ? (
          <p className="text-xs text-slate-500">You have not posted any comments yet.</p>
        ) : (
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {myComments.slice(0, 12).map((c) => {
              const parentPost = posts.find((p) => p.id === c.postId);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpenPost(c.postId)}
                  className="w-full text-left py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-lg"
                >
                  <div className="text-xs text-slate-500">
                    On <span className="font-semibold text-slate-800 dark:text-slate-200">{parentPost?.title || 'Community Post'}</span> · {formatRelativeTime(c.createdAt)}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 line-clamp-2">{c.content}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Reactions & Ratings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">Reacted Posts</h2>
          {myReactedPosts.length === 0 ? (
            <p className="text-xs text-slate-500">No reactions yet.</p>
          ) : (
            <div className="space-y-2">
              {myReactedPosts.slice(0, 8).map((p) => {
                const rType = p.userReactions[currentUserId];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenPost(p.id)}
                    className="w-full text-left p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF]"
                  >
                    <div className="text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF]">
                      Reacted: {REACTION_META[rType]?.label || rType}
                    </div>
                    <div className="text-xs font-medium text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                      {p.title || p.content}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">Your Opportunity Reviews</h2>
          {myRatings.length === 0 ? (
            <p className="text-xs text-slate-500">No opportunity ratings submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {myRatings.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {r.entityTitle}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" /> {r.stars}
                    </span>
                  </div>
                  {r.reviewText && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {r.reviewText}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// FOLLOWING / FOLLOWERS VIEW (ONE-WAY)
// ============================================================================

interface FollowingViewProps {
  currentUserId: string;
  members: CommunityAuthor[];
  follows: CommunityFollow[];
  blockedUserIds: Set<string>;
  onToggleFollow: (targetUserId: string) => void;
  onOpenProfile: (member: CommunityAuthor) => void;
}

export const FollowingView: React.FC<FollowingViewProps> = ({
  currentUserId,
  members,
  follows,
  blockedUserIds,
  onToggleFollow,
  onOpenProfile,
}) => {
  const [tab, setTab] = useState<'following' | 'followers' | 'discover'>('following');
  const [query, setQuery] = useState('');

  const followingIds = useMemo(
    () => new Set(follows.filter((f) => f.followerId === currentUserId).map((f) => f.followingId)),
    [follows, currentUserId]
  );

  const followerIds = useMemo(
    () => new Set(follows.filter((f) => f.followingId === currentUserId).map((f) => f.followerId)),
    [follows, currentUserId]
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nonBlocked = members.filter((m) => m.id !== currentUserId && !blockedUserIds.has(m.id));
    const tabFiltered =
      tab === 'following'
        ? nonBlocked.filter((m) => followingIds.has(m.id))
        : tab === 'followers'
        ? nonBlocked.filter((m) => followerIds.has(m.id))
        : nonBlocked;
    if (!q) return tabFiltered;
    return tabFiltered.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        m.headline.toLowerCase().includes(q)
    );
  }, [members, currentUserId, blockedUserIds, tab, followingIds, followerIds, query]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
        <h1 className="text-lg font-bold text-[#081440] dark:text-white">Following & Followers</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Following is one-way to personalize your For You feed without sending a mutual connection request.
        </p>
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'following', label: `Following (${followingIds.size})` },
              { id: 'followers', label: `Followers (${followerIds.size})` },
              { id: 'discover', label: 'Discover Members' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums ${
                  tab === t.id
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl divide-y divide-[#E5EAF2] dark:divide-slate-800">
        {list.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <p>
              {query
                ? `No members match "${query}".`
                : 'No members in this list yet. Switch to Discover Members to follow active professionals.'}
            </p>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          list.map((m) => {
            const isFollowing = followingIds.has(m.id);
            return (
              <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenProfile(m)}
                  className="flex items-center gap-3 min-w-0 text-left"
                >
                  <MemberAvatar src={m.avatar} name={m.name} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white truncate hover:text-[#2563EB] dark:hover:text-[#489FFF]">
                      <span className="truncate">{m.name}</span>
                      {m.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      )}
                      <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      @{m.username} · {m.headline}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFollow(m.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    isFollowing
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      : 'bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440]'
                  }`}
                >
                  {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// CONNECTIONS & REQUESTS VIEW (MUTUAL)
// ============================================================================

interface ConnectionsViewProps {
  currentUserId: string;
  members: CommunityAuthor[];
  connections: CommunityConnectionRecord[];
  blockedUserIds: Set<string>;
  canSendConnectionTo: (target: CommunityAuthor) => { allowed: boolean; reason?: string };
  onSendConnectionRequest: (targetUserId: string) => void;
  onAcceptRequest: (connectionId: string) => void;
  onDeclineRequest: (connectionId: string) => void;
  onCancelRequest: (connectionId: string) => void;
  onRemoveConnection: (connectionId: string) => void;
  onMessageUser: (userId: string) => void;
  onOpenProfile: (member: CommunityAuthor) => void;
  onOpenSettings: () => void;
}

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  currentUserId,
  members,
  connections,
  blockedUserIds,
  canSendConnectionTo,
  onSendConnectionRequest,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onRemoveConnection,
  onMessageUser,
  onOpenProfile,
  onOpenSettings,
}) => {
  const [tab, setTab] = useState<'accepted' | 'incoming' | 'outgoing' | 'discover'>('accepted');
  const [query, setQuery] = useState('');

  const memberById = useMemo(() => {
    const map = new Map<string, CommunityAuthor>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const matchesQuery = (member: CommunityAuthor | undefined) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    if (!member) return false;
    return (
      member.name.toLowerCase().includes(q) ||
      member.username.toLowerCase().includes(q) ||
      member.headline.toLowerCase().includes(q)
    );
  };

  const accepted = useMemo(
    () =>
      connections.filter((c) => {
        if (c.status !== 'accepted') return false;
        if (c.senderId !== currentUserId && c.receiverId !== currentUserId) return false;
        const otherId = c.senderId === currentUserId ? c.receiverId : c.senderId;
        return matchesQuery(memberById.get(otherId));
      }),
    [connections, currentUserId, memberById, query]
  );

  const incoming = useMemo(
    () =>
      connections.filter(
        (c) =>
          c.status === 'pending' &&
          c.receiverId === currentUserId &&
          matchesQuery(memberById.get(c.senderId))
      ),
    [connections, currentUserId, memberById, query]
  );

  const outgoing = useMemo(
    () =>
      connections.filter(
        (c) =>
          c.status === 'pending' &&
          c.senderId === currentUserId &&
          matchesQuery(memberById.get(c.receiverId))
      ),
    [connections, currentUserId, memberById, query]
  );

  const relatedUserIds = useMemo(() => {
    const ids = new Set<string>([currentUserId]);
    connections.forEach((c) => {
      if (c.status === 'accepted' || c.status === 'pending') {
        if (c.senderId === currentUserId) ids.add(c.receiverId);
        if (c.receiverId === currentUserId) ids.add(c.senderId);
      }
    });
    return ids;
  }, [connections, currentUserId]);

  const discoverable = useMemo(
    () =>
      members.filter(
        (m) =>
          !relatedUserIds.has(m.id) &&
          !blockedUserIds.has(m.id) &&
          m.id !== 'user-fogsly-official' &&
          matchesQuery(m)
      ),
    [members, relatedUserIds, blockedUserIds, query]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#081440] dark:text-white">
              Professional Connections
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Accepted mutual connections unlock 1-to-1 private messaging and direct post sharing.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#489FFF]"
          >
            <Lock className="w-3.5 h-3.5" /> Connection Privacy
          </button>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'accepted', label: `Connections (${accepted.length})` },
              { id: 'incoming', label: `Incoming (${incoming.length})` },
              { id: 'outgoing', label: `Sent (${outgoing.length})` },
              { id: 'discover', label: `Discover (${discoverable.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums ${
                  tab === t.id
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative sm:w-52 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search connections..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear connection search"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl divide-y divide-[#E5EAF2] dark:divide-slate-800">
        {tab === 'accepted' &&
          (accepted.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <p>
                {query
                  ? `No connections match "${query}".`
                  : 'No accepted connections yet. Send connection requests from Discover.'}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            accepted.map((rec) => {
              const otherId = rec.senderId === currentUserId ? rec.receiverId : rec.senderId;
              const other = memberById.get(otherId);
              if (!other || blockedUserIds.has(other.id)) return null;
              return (
                <div key={rec.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(other)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <MemberAvatar src={other.avatar} name={other.name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white truncate hover:text-[#2563EB] dark:hover:text-[#489FFF]">
                        <span className="truncate">{other.name}</span>
                        {other.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <MemberRankBadge rank={other.rank} seedId={other.id || other.username} size="xs" />
                      </div>
                      <div className="text-xs text-slate-500 truncate">{other.headline}</div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMessageUser(other.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Message
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveConnection(rec.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600"
                    >
                      <UserMinus className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              );
            })
          ))}

        {tab === 'incoming' &&
          (incoming.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {query ? `No incoming requests match "${query}".` : 'No pending incoming connection requests.'}
            </div>
          ) : (
            incoming.map((rec) => {
              const sender = memberById.get(rec.senderId);
              if (!sender) return null;
              return (
                <div key={rec.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(sender)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <MemberAvatar src={sender.avatar} name={sender.name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white truncate">
                        <span className="truncate">{sender.name}</span>
                        {sender.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <MemberRankBadge rank={sender.rank} seedId={sender.id || sender.username} size="xs" />
                      </div>
                      <div className="text-xs text-slate-500 truncate">{sender.headline}</div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(rec.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest(rec.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" /> Decline
                    </button>
                  </div>
                </div>
              );
            })
          ))}

        {tab === 'outgoing' &&
          (outgoing.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {query ? `No outgoing requests match "${query}".` : 'No outgoing pending connection requests.'}
            </div>
          ) : (
            outgoing.map((rec) => {
              const receiver = memberById.get(rec.receiverId);
              if (!receiver) return null;
              return (
                <div key={rec.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(receiver)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <MemberAvatar src={receiver.avatar} name={receiver.name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white truncate">
                        <span className="truncate">{receiver.name}</span>
                        {receiver.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <MemberRankBadge rank={receiver.rank} seedId={receiver.id || receiver.username} size="xs" />
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        Sent {formatRelativeTime(rec.createdAt)} · Pending acceptance
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelRequest(rec.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600"
                  >
                    Cancel Request
                  </button>
                </div>
              );
            })
          ))}

        {tab === 'discover' &&
          (discoverable.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <p>
                {query
                  ? `No discoverable members match "${query}".`
                  : 'You have already connected with or requested all active members.'}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            discoverable.map((m) => {
              const check = canSendConnectionTo(m);
              return (
                <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(m)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <MemberAvatar src={m.avatar} name={m.name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white truncate hover:text-[#2563EB] dark:hover:text-[#489FFF]">
                        <span className="truncate">{m.name}</span>
                        {m.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                      </div>
                      <div className="text-xs text-slate-500 truncate">{m.headline}</div>
                    </div>
                  </button>
                  {check.allowed ? (
                    <button
                      type="button"
                      onClick={() => onSendConnectionRequest(m.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#081440] dark:border-[#489FFF] text-[#081440] dark:text-[#489FFF] hover:bg-[#081440] hover:text-white dark:hover:bg-[#489FFF] dark:hover:text-[#081440] text-xs font-semibold transition-colors"
                    >
                      <Users className="w-3.5 h-3.5" /> Connect
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400" title={check.reason}>
                      {check.reason}
                    </span>
                  )}
                </div>
              );
            })
          ))}
      </div>
    </div>
  );
};

// ============================================================================
// BOOKMARKS VIEW (PRIVATE)
// ============================================================================

interface BookmarksViewProps {
  posts: CommunityPost[];
  renderPostCard: (post: CommunityPost) => React.ReactNode;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({ posts, renderPostCard }) => {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q)
    );
  }, [posts, query]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[#081440] dark:text-[#489FFF]" />
            <h1 className="text-lg font-bold text-[#081440] dark:text-white">
              Saved Bookmarks ({posts.length})
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Your bookmarked discussions and opportunity posts are private to your FOGSLY account.
          </p>
        </div>
        {posts.length > 0 && (
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved posts..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear saved search"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {query ? 'No matching saved posts' : 'No saved posts yet'}
          </div>
          <p className="text-xs text-slate-500">
            {query
              ? `No saved items match "${query}".`
              : 'Click Save on any Community post to build your personal reference library.'}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">{filtered.map((p) => renderPostCard(p))}</div>
      )}
    </div>
  );
};

// ============================================================================
// COMMUNITY SETTINGS VIEW (PRIVACY, BLOCKING, BASIC PROFILE)
// ============================================================================

interface CommunitySettingsViewProps {
  settings: CommunityUserSettings;
  allMembers: CommunityAuthor[];
  onSaveSettings: (updated: CommunityUserSettings) => void;
  onUnblockUser: (userId: string) => void;
}

export const CommunitySettingsView: React.FC<CommunitySettingsViewProps> = ({
  settings,
  allMembers,
  onSaveSettings,
  onUnblockUser,
}) => {
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [headline, setHeadline] = useState(settings.headline);
  const [bio, setBio] = useState(settings.bio);
  const [skillsText, setSkillsText] = useState(settings.skills.join(', '));
  const [interestsText, setInterestsText] = useState(settings.interests.join(', '));
  const [privacy, setPrivacy] = useState<ConnectionPrivacy>(settings.connectionPrivacy);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      displayName: displayName.trim() || settings.displayName,
      headline: headline.trim(),
      bio: bio.trim(),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
      interests: interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
      connectionPrivacy: privacy,
      updatedAt: new Date().toISOString(),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  const blockedMembers = allMembers.filter((m) => settings.blockedUserIds.includes(m.id));

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5EAF2] dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <MemberAvatar src={settings.avatar} name={displayName || settings.displayName} size="lg" />
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-[#081440] dark:text-white truncate">
                {displayName || settings.displayName}
              </h1>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                @{settings.username} · {headline || 'Community member'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 text-slate-500">
            Community Profile & Privacy
          </span>
        </div>

        {/* Basic Community Profile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Short Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-Stack Engineer · Remote"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Short Community Bio
            </label>
            <span className="text-[11px] text-slate-400 tabular-nums">{bio.length} / 300</span>
          </div>
          <textarea
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Brief introduction shown on your Community profile..."
            className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Optional Skills <span className="text-slate-400 font-normal">(comma separated)</span>
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, Product Design, Python"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Interests <span className="text-slate-400 font-normal">(personalizes For You feed)</span>
            </label>
            <input
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="AI, Startups, Career, Freelancing"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Connection Request Privacy */}
        <div className="pt-3 border-t border-[#E5EAF2] dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#081440] dark:text-white">
            <Shield className="w-4 h-4 text-[#489FFF]" />
            Who can send you connection requests?
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                { value: 'everyone', label: 'Everyone', desc: 'Any registered FOGSLY member (Recommended)' },
                { value: 'mutual', label: 'Mutual Connections', desc: 'Only members who share a connection with you' },
                { value: 'nobody', label: 'Nobody', desc: 'Disable all incoming connection requests' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.value}
                className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                  privacy === opt.value
                    ? 'border-[#081440] dark:border-[#489FFF] bg-[#489FFF]/8'
                    : 'border-[#E5EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="conn-privacy"
                    value={opt.value}
                    checked={privacy === opt.value}
                    onChange={() => setPrivacy(opt.value)}
                    className="accent-[#081440] dark:accent-[#489FFF]"
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{opt.label}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{opt.desc}</p>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {savedFlag ? (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Settings saved cleanly.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
          >
            Save Settings
          </button>
        </div>
      </form>

      {/* Blocked Users Management */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldBan className="w-4 h-4 text-rose-600" />
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">
            Blocked Users ({blockedMembers.length})
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Blocked users cannot send you connection requests or private messages, and their posts are hidden from your feed.
        </p>
        {blockedMembers.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">You have not blocked any accounts.</p>
        ) : (
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {blockedMembers.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MemberAvatar src={m.avatar} name={m.name} size="md" className="w-8 h-8" />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                      <span className="truncate">{m.name}</span>
                      <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                    </div>
                    <div className="text-[11px] text-slate-500">@{m.username}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUnblockUser(m.id)}
                  className="px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#489FFF]"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
