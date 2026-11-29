import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ThumbsUp,
  Heart,
  PartyPopper,
  Lightbulb,
  Sparkles,
  MessageSquare,
  Share2,
  Bookmark,
  MoreHorizontal,
  Edit3,
  Trash2,
  Link2,
  Flag,
  Briefcase,
  Calendar,
  ExternalLink,
  Star,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Send,
  CornerDownRight,
  BadgeCheck,
  AlertTriangle,
  Megaphone,
  X,
  Check,
  HelpCircle,
  BarChart2,
  CheckCircle2,
  Clock,
  Eye,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityComment,
  CommunityMention,
  CommunityPost,
  OpportunityRating,
  ReactionType,
  ResolvedOpportunityPreview,
} from './types';
import { JobItem } from '../jobs/jobsData';
import { EventItem } from '../events/eventsData';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';
import { ResilientMediaImage } from './ResilientMediaImage';
import {
  POST_TYPE_LABELS,
  REACTION_META,
  formatRelativeTime,
  getTotalReactions,
} from './communityData';
import { resolveOpportunityAttachment } from '../../services/communityService';

interface PostCardProps {
  post: CommunityPost;
  comments: CommunityComment[];
  allMembers: CommunityAuthor[];
  liveJobs: JobItem[];
  liveEvents: EventItem[];
  ratings: OpportunityRating[];
  currentUserId?: string;
  isBookmarked: boolean;
  showStatusBanner?: boolean;
  defaultCommentsOpen?: boolean;
  isPreview?: boolean;
  onReact: (postId: string, reaction: ReactionType) => void;
  onAddComment: (postId: string, content: string, parentCommentId: string | null, mentions: CommunityMention[]) => void;
  onEditComment: (commentId: string, newContent: string) => void;
  onDeleteComment: (commentId: string, postId: string) => void;
  onLikeComment: (commentId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onCopyLink: (post: CommunityPost) => void;
  onShareWithConnection: (post: CommunityPost) => void;
  onEditPost: (post: CommunityPost) => void;
  onDeletePost: (postId: string) => void;
  onReportTarget: (target: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    targetPreview: string;
    targetOwnerId?: string;
  }) => void;
  onOpenProfile: (author: CommunityAuthor) => void;
  onOpenAttachment: (preview: ResolvedOpportunityPreview) => void;
  onRateAttachment: (preview: ResolvedOpportunityPreview) => void;
  onSelectTagOrCategory: (value: string, kind: 'tag' | 'category') => void;
  onAppealPost?: (post: CommunityPost) => void;
  onVotePoll?: (postId: string, optionId: string) => void;
  onAcceptAnswer?: (postId: string, commentId: string) => void;
}

const REACTION_ICONS: Record<ReactionType, React.FC<{ className?: string }>> = {
  like: ThumbsUp,
  love: Heart,
  celebrate: PartyPopper,
  helpful: Lightbulb,
  interesting: Sparkles,
};

const REACTION_ORDER: ReactionType[] = ['like', 'love', 'celebrate', 'helpful', 'interesting'];

export const PostCard: React.FC<PostCardProps> = ({
  post,
  comments,
  allMembers,
  liveJobs,
  liveEvents,
  ratings,
  currentUserId,
  isBookmarked,
  showStatusBanner = false,
  defaultCommentsOpen = false,
  isPreview = false,
  onReact,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onLikeComment,
  onToggleBookmark,
  onCopyLink,
  onShareWithConnection,
  onEditPost,
  onDeletePost,
  onReportTarget,
  onOpenProfile,
  onOpenAttachment,
  onRateAttachment,
  onSelectTagOrCategory,
  onAppealPost,
  onVotePoll,
  onAcceptAnswer,
}) => {
  const [expandedText, setExpandedText] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  useEffect(() => {
    if (defaultCommentsOpen) setCommentsOpen(true);
  }, [defaultCommentsOpen]);
  const [commentInput, setCommentInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; authorName: string; username: string } | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [visibleCommentsCount, setVisibleCommentsCount] = useState(5);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const reactRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) setShowShareMenu(false);
      if (reactRef.current && !reactRef.current.contains(e.target as Node)) setShowReactionPicker(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMenu(false);
        setShowShareMenu(false);
        setShowReactionPicker(false);
        setLightboxIndex(null);
      } else if (lightboxIndex !== null && post.media.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % post.media.length));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + post.media.length) % post.media.length
          );
        }
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, post.media.length]);

  const isOwner = Boolean(currentUserId && post.authorId === currentUserId);
  const myReaction: ReactionType | undefined = currentUserId ? post.userReactions?.[currentUserId] : undefined;
  const totalReactions = getTotalReactions(post.reactionCounts);

  const activeReactionSummary = useMemo(() => {
    return REACTION_ORDER.filter((type) => (post.reactionCounts?.[type] || 0) > 0);
  }, [post.reactionCounts]);

  const resolvedAttachments = useMemo(
    () => post.attachments.map((att) => resolveOpportunityAttachment(att, liveJobs, liveEvents)),
    [post.attachments, liveJobs, liveEvents]
  );

  const topLevelComments = useMemo(
    () =>
      comments
        .filter((c) => c.postId === post.id && !c.parentCommentId && !c.isDeleted)
        .sort((a, b) => {
          if (post.acceptedCommentId === a.id && post.acceptedCommentId !== b.id) return -1;
          if (post.acceptedCommentId === b.id && post.acceptedCommentId !== a.id) return 1;
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }),
    [comments, post.id, post.acceptedCommentId]
  );

  const repliesByParent = useMemo(() => {
    const map = new Map<string, CommunityComment[]>();
    comments
      .filter((c) => c.postId === post.id && c.parentCommentId && !c.isDeleted)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .forEach((reply) => {
        const key = reply.parentCommentId!;
        const list = map.get(key) || [];
        list.push(reply);
        map.set(key, list);
      });
    return map;
  }, [comments, post.id]);

  const extractMentionsFromText = (text: string): CommunityMention[] => {
    const found: CommunityMention[] = [];
    const matches: string[] = text.match(/@([a-zA-Z0-9_.-]+)/g) ?? [];
    matches.forEach((raw) => {
      const uname = raw.slice(1).toLowerCase();
      const member = allMembers.find((m) => m.username.toLowerCase() === uname);
      if (member && !found.some((f) => f.userId === member.id)) {
        found.push({ userId: member.id, username: member.username, displayName: member.name });
      }
    });
    return found;
  };

  const getMentionSuggestions = (text: string) => {
    const match = text.match(/(?:^|\s)@([a-zA-Z0-9_.-]{0,24})$/);
    if (!match) return [];
    const needle = match[1].toLowerCase();
    return allMembers
      .filter(
        (m) =>
          m.id !== currentUserId &&
          (!needle ||
            m.username.toLowerCase().includes(needle) ||
            m.name.toLowerCase().includes(needle))
      )
      .slice(0, 5);
  };

  const commentMentionMatches = useMemo(
    () => getMentionSuggestions(commentInput),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commentInput, allMembers, currentUserId]
  );

  const replyMentionMatches = useMemo(
    () => getMentionSuggestions(replyInput),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [replyInput, allMembers, currentUserId]
  );

  const applyMentionToken = (currentText: string, username: string) => {
    return currentText.replace(/(^|\s)@([a-zA-Z0-9_.-]{0,24})$/, `$1@${username} `);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentInput.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed, null, extractMentionsFromText(trimmed));
    setCommentInput('');
    setCommentsOpen(true);
  };

  const handleReplySubmit = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    const trimmed = replyInput.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed, parentId, extractMentionsFromText(trimmed));
    setReplyInput('');
    setReplyingTo(null);
    setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
  };

  const renderContentWithMentions = (text: string) => {
    const parts = text.split(/(@[a-zA-Z0-9_.-]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('@')) {
        const uname = part.slice(1).toLowerCase();
        const member = allMembers.find((m) => m.username.toLowerCase() === uname);
        if (member) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenProfile(member)}
              className="font-medium text-[#081440] dark:text-[#489FFF] hover:underline"
            >
              {part}
            </button>
          );
        }
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const isLongText = post.content.length > 380;
  const displayContent = isLongText && !expandedText ? `${post.content.slice(0, 380).trim()}...` : post.content;

  const CurrentReactionIcon = myReaction ? REACTION_ICONS[myReaction] : ThumbsUp;

  const handleCopyWithFeedback = () => {
    onCopyLink(post);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: post.title || `FOGSLY Community post by ${post.author.name}`,
          text: post.content.slice(0, 140),
          url: `${window.location.origin}/#community?post=${post.id}`,
        });
      } catch {
        // user cancelled
      }
    } else {
      handleCopyWithFeedback();
    }
    setShowShareMenu(false);
  };

  const statusBadge = () => {
    if (!showStatusBanner && post.status === 'approved') return null;
    if (post.status === 'pending') {
      return (
        <div className="mb-3 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300">
          <span>Pending Review — visible to you while moderators review this submission.</span>
          <span className="font-semibold shrink-0">Pending</span>
        </div>
      );
    }
    if (post.status === 'changes_requested') {
      return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200">
          <div>
            <span className="font-semibold">Changes Requested: </span>
            {post.moderatorNote || 'Please revise and resubmit for review.'}
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => onEditPost(post)}
              className="font-semibold text-[#081440] dark:text-[#489FFF] hover:underline"
            >
              Edit & Resubmit
            </button>
          )}
        </div>
      );
    }
    if (post.status === 'rejected') {
      return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-300">
          <div>
            <span className="font-semibold">Not Approved: </span>
            {post.rejectionReason || 'Did not meet FOGSLY Community guidelines.'}
          </div>
          {isOwner && (
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onEditPost(post)}
                className="font-semibold underline"
              >
                Revise & Resubmit
              </button>
              {onAppealPost && (
                <button
                  type="button"
                  onClick={() => onAppealPost(post)}
                  className="font-semibold underline"
                >
                  Appeal
                </button>
              )}
            </div>
          )}
        </div>
      );
    }
    if (post.status === 'draft') {
      return (
        <div className="mb-3 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-xs text-slate-700 dark:text-slate-300">
          <span>Draft — saved privately and not yet submitted for review.</span>
          {isOwner && (
            <button
              type="button"
              onClick={() => onEditPost(post)}
              className="font-semibold text-[#081440] dark:text-[#489FFF] hover:underline"
            >
              Continue Editing
            </button>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <article
      id={`community-post-${post.id}`}
      className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 hover:border-[#CBD5E1] dark:hover:border-slate-700 rounded-2xl p-4 sm:p-5 transition-colors"
    >
      {/* Official Announcement Header */}
      {post.isOfficialAnnouncement && (
        <div className="flex items-center gap-2 text-xs font-semibold text-[#081440] dark:text-[#489FFF] mb-3 pb-2.5 border-b border-[#E5EAF2] dark:border-slate-800">
          <Megaphone className="w-3.5 h-3.5" />
          <span>Official FOGSLY Announcement</span>
          {post.isPinned && <span className="text-slate-400 font-normal">· Pinned</span>}
        </div>
      )}

      {statusBadge()}

      {/* Author & Metadata Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(post.author)}
            aria-label={`View profile of ${post.author.name}`}
            className="shrink-0 focus:outline-none rounded-full"
          >
            <MemberAvatar
              src={post.author.avatar}
              name={post.author.name}
              size="lg"
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onOpenProfile(post.author)}
                className="inline-flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-[#081440] dark:text-white hover:text-[#2563EB] dark:hover:text-[#489FFF] transition-colors text-left leading-snug break-words"
              >
                <span>{post.author.name}</span>
                {post.author.verified && (
                  <BadgeCheck className="inline-block w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                )}
                <MemberRankBadge
                  rank={
                    post.author.rank ??
                    allMembers.find((m) => m.id === post.authorId || m.username === post.author.username)?.rank
                  }
                  seedId={post.authorId || post.author.username}
                  size="sm"
                />
              </button>
            </div>
            <div className="text-[12px] text-slate-500 dark:text-slate-400 break-words leading-snug mt-0.5">
              @{post.author.username} ·{' '}
              <span className="tabular-nums whitespace-nowrap">
                {formatRelativeTime(post.publishedAt || post.createdAt)}
              </span>
              {post.isEdited ? ' · Edited' : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center shrink-0">
          {/* More Options Menu */}
          {!isPreview && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowMenu((v) => !v)}
                aria-label="Post options"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
          {showMenu && (
            <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-lg py-1 z-20 text-xs">
              <button
                type="button"
                onClick={() => {
                  onShareWithConnection(post);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Send className="w-3.5 h-3.5 text-[#2563EB]" /> Share with Connection
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopyLink(post);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Link2 className="w-3.5 h-3.5" /> Copy Link
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleNativeShare();
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Share2 className="w-3.5 h-3.5" /> Share Externally
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleBookmark(post.id);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Bookmark className="w-3.5 h-3.5" /> {isBookmarked ? 'Remove Bookmark' : 'Bookmark Post'}
              </button>
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onEditPost(post);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Post
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePost(post.id);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Post
                  </button>
                </>
              )}
              {!isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    onReportTarget({
                      targetType: 'post',
                      targetId: post.id,
                      targetPreview: post.title || post.content.slice(0, 80),
                      targetOwnerId: post.authorId,
                    });
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Flag className="w-3.5 h-3.5" /> Report Post
                </button>
              )}
            </div>
          )}
            </div>
          )}
        </div>
      </div>

      {/* Post Type, Status & Category Metadata Row (Editorial Inline Discipline) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
        {post.type !== 'announcement' && (
          <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-[#489FFF]">
            {post.type === 'question' && <HelpCircle className="w-3.5 h-3.5 shrink-0" />}
            {post.type === 'poll' && <BarChart2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{POST_TYPE_LABELS[post.type] || post.type}</span>
          </span>
        )}
        {post.type === 'question' && (
          <>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                post.acceptedCommentId
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {post.acceptedCommentId ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Solved
                </>
              ) : topLevelComments.length === 0 ? (
                'Needs Answer'
              ) : (
                `${topLevelComments.length} ${topLevelComments.length === 1 ? 'Answer' : 'Answers'}`
              )}
            </span>
          </>
        )}
        {post.category && (
          <>
            {post.type !== 'announcement' && (
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            )}
            <button
              type="button"
              onClick={() => onSelectTagOrCategory(post.category, 'category')}
              className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-slate-800/90 text-[11.5px] font-medium text-slate-700 dark:text-slate-300 hover:bg-[#EBF3FF] hover:text-[#1D4ED8] dark:hover:bg-slate-700 dark:hover:text-[#489FFF] transition-colors"
            >
              {post.category}
            </button>
          </>
        )}
      </div>

      {/* Title & Body */}
      <div className="mt-2.5">
        {post.title && (
          <h3 className="text-[17px] font-bold text-[#081440] dark:text-white tracking-tight leading-snug mb-1.5">
            {post.title}
          </h3>
        )}
        {displayContent.trim().length > 0 && (
          <>
            <div className="text-[14px] text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line break-words">
              {renderContentWithMentions(displayContent)}
            </div>
            {isLongText && (
              <button
                type="button"
                onClick={() => setExpandedText((v) => !v)}
                className="mt-1 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
              >
                {expandedText ? 'Show less' : 'Read more'}
              </button>
            )}
          </>
        )}
      </div>

      {/* Explicit Mentions Bar (if added via dedicated field) */}
      {post.mentions.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>Mentioned:</span>
          {post.mentions.map((m) => {
            const member = allMembers.find((x) => x.id === m.userId);
            return (
              <button
                key={m.userId}
                type="button"
                onClick={() => member && onOpenProfile(member)}
                className="font-medium text-[#081440] dark:text-[#489FFF] hover:underline"
              >
                @{m.username}
              </button>
            );
          })}
        </div>
      )}

      {/* Responsive Image Gallery */}
      {post.media.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${
            post.media.length === 1
              ? 'grid-cols-1'
              : post.media.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {post.media.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`Preview ${img.name || 'image'}`}
              className="relative overflow-hidden rounded-xl border border-[#E5EAF2] dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-video text-left group"
            >
              <ResilientMediaImage
                src={img.url}
                alt={img.name}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
              />
            </button>
          ))}
        </div>
      )}

      {/* Source-Referenced Opportunity & Event Attachment Cards */}
      {resolvedAttachments.length > 0 && (
        <div className="mt-3.5 space-y-2.5">
          {resolvedAttachments.map((att) => {
            const listingRatings = ratings.filter(
              (r) => r.status === 'active' && r.sourceModule === att.sourceModule && r.entityId === att.sourceEntityId
            );
            const avgStars =
              listingRatings.length > 0
                ? (listingRatings.reduce((s, r) => s + r.stars, 0) / listingRatings.length).toFixed(1)
                : null;

            return (
              <div
                key={`${att.sourceModule}-${att.sourceEntityId}`}
                className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {att.sourceModule === 'fog-jobs' ? (
                      <Briefcase className="w-3.5 h-3.5 text-[#081440] dark:text-[#489FFF]" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span className="text-[#081440] dark:text-[#489FFF]">
                      {att.sourceModule === 'fog-jobs' ? 'Fog Jobs Listing' : 'FOGSLY Event'}
                    </span>
                    <span className="text-slate-400 font-normal">· {att.category}</span>
                  </div>

                  {!att.available || att.status === 'expired' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-3 h-3" />
                      {att.status === 'expired' ? 'Expired / Past' : 'Unavailable'}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      {att.status === 'live' ? 'Live Now' : att.status === 'upcoming' ? 'Upcoming' : 'Active'}
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {att.title}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {att.subtitle} · {att.location}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{att.metaPrimary}</span>
                  <span>·</span>
                  <span>{att.metaSecondary}</span>
                  {avgStars && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 font-medium">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {avgStars} ({listingRatings.length})
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E5EAF2] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!att.available}
                    onClick={() => onOpenAttachment(att)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081440] hover:bg-[#0d1f5c] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45 transition-colors whitespace-nowrap"
                  >
                    <span>
                      {att.sourceModule === 'fog-jobs' ? 'Apply on Fog Jobs' : 'Register in Events'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>

                  {att.available && (
                    <button
                      type="button"
                      onClick={() => onRateAttachment(att)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#489FFF] hover:text-[#081440] dark:hover:text-[#489FFF] transition-colors whitespace-nowrap"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                      <span>Rate & Reviews</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Poll Block */}
      {post.poll && post.poll.options.length > 0 && (
        <div className="mt-3.5 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 space-y-2.5">
          {post.poll.question && (
            <div className="text-xs font-bold text-[#081440] dark:text-white flex items-center gap-1.5">
              <BarChart2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
              <span>{post.poll.question}</span>
            </div>
          )}
          <div className="space-y-2">
            {(() => {
              const totalVotes = Math.max(
                post.poll.totalVotes || 0,
                post.poll.options.reduce((sum, o) => sum + (o.votesCount || 0), 0)
              );
              const isClosed = Boolean(
                post.poll.closesAt && new Date(post.poll.closesAt).getTime() <= Date.now()
              );
              const userVotedAny = Boolean(
                currentUserId && post.poll.options.some((o) => o.voterIds?.includes(currentUserId))
              );

              return post.poll.options.map((opt) => {
                const votedByMe = Boolean(currentUserId && opt.voterIds?.includes(currentUserId));
                const pct = totalVotes > 0 ? Math.round(((opt.votesCount || 0) / totalVotes) * 100) : 0;
                const showResults = userVotedAny || isClosed || isOwner;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isClosed || !onVotePoll}
                    onClick={() => onVotePoll?.(post.id, opt.id)}
                    className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      votedByMe
                        ? 'border-[#2563EB] dark:border-[#489FFF] bg-white dark:bg-[#0D1527]'
                        : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-[#0D1527] hover:border-[#489FFF]'
                    } disabled:cursor-default`}
                  >
                    {showResults && (
                      <div
                        className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                          votedByMe
                            ? 'bg-[#DBEAFE]/70 dark:bg-[#489FFF]/25'
                            : 'bg-[#EFF6FF] dark:bg-slate-800/70'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#081440] dark:text-white min-w-0">
                        {votedByMe && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                        )}
                        <span className="truncate">{opt.text}</span>
                      </span>
                      {showResults && (
                        <span className="shrink-0 font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                          {pct}% <span className="font-normal text-slate-400">({opt.votesCount})</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              });
            })()}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 tabular-nums">
            <span>
              {Math.max(
                post.poll.totalVotes || 0,
                post.poll.options.reduce((sum, o) => sum + (o.votesCount || 0), 0)
              )}{' '}
              votes · {post.poll.allowMultiple ? 'Multiple choice' : 'Single choice'}
            </span>
            {post.poll.closesAt ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(post.poll.closesAt).getTime() <= Date.now()
                  ? 'Poll closed'
                  : `Ends ${new Date(post.poll.closesAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
              </span>
            ) : (
              <span>Open poll</span>
            )}
          </div>
        </div>
      )}

      {/* Keywords & Tags Chips */}
      {(post.keywords.length > 0 || post.tags.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {post.keywords.map((kw) => (
            <button
              key={`kw-${kw}`}
              type="button"
              onClick={() => onSelectTagOrCategory(kw, 'tag')}
              className="px-2 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-slate-800 text-[11.5px] font-medium text-slate-700 dark:text-slate-300 hover:bg-[#E2E8F0] dark:hover:bg-slate-700 transition-colors"
            >
              {kw}
            </button>
          ))}
          {post.tags.map((tag) => (
            <button
              key={`tag-${tag}`}
              type="button"
              onClick={() => onSelectTagOrCategory(tag, 'tag')}
              className="px-2 py-0.5 rounded-md bg-[#EFF6FF] dark:bg-[#13223F] text-[11.5px] font-medium text-[#2563EB] dark:text-[#489FFF] hover:bg-[#DBEAFE] dark:hover:bg-slate-800 transition-colors"
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Reaction Summary & Engagement Counts */}
      <div className="mt-3.5 pb-2.5 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          {activeReactionSummary.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center -space-x-1">
                {activeReactionSummary.slice(0, 3).map((type) => {
                  const Icon = REACTION_ICONS[type];
                  const circleBg =
                    type === 'like'
                      ? 'bg-[#2563EB]'
                      : type === 'love'
                      ? 'bg-red-600'
                      : type === 'helpful'
                      ? 'bg-amber-500'
                      : type === 'celebrate'
                      ? 'bg-emerald-600'
                      : 'bg-[#081440] dark:bg-[#489FFF]';
                  return (
                    <span
                      key={type}
                      title={`${REACTION_META[type].label}: ${post.reactionCounts[type]}`}
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${circleBg} text-white border-2 border-white dark:border-[#0D1527]`}
                    >
                      <Icon className="w-2.5 h-2.5" />
                    </span>
                  );
                })}
              </div>
              <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300">
                {totalReactions} {totalReactions === 1 ? 'reaction' : 'reactions'}
              </span>
            </div>
          ) : (
            <span>Be the first to react</span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 tabular-nums">
          {typeof post.viewsCount === 'number' && post.viewsCount > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11.5px] text-slate-400 dark:text-slate-500">
              <Eye className="w-3.5 h-3.5" />
              {post.viewsCount.toLocaleString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCommentsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#081440] dark:hover:text-white"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>
              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
            </span>
          </button>
        </div>
      </div>

      {/* 5-Button Action Bar: Like (+ picker), Helpful, Comment, Share, Save */}
      <div className="pt-2 grid grid-cols-5 gap-0.5 sm:gap-1">
        {/* 5-Reaction Selector */}
        <div ref={reactRef} className="relative flex items-center">
          <div className="w-full flex items-center">
            <button
              type="button"
              aria-pressed={Boolean(myReaction && myReaction !== 'helpful')}
              onClick={() => onReact(post.id, myReaction || 'like')}
              onMouseEnter={() => setShowReactionPicker(true)}
              className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-l-xl text-[11px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
                myReaction && myReaction !== 'helpful'
                  ? REACTION_META[myReaction].activeBg
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CurrentReactionIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                {myReaction && myReaction !== 'helpful' ? REACTION_META[myReaction].label : 'Like'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Choose reaction"
              aria-expanded={showReactionPicker}
              onClick={() => setShowReactionPicker((v) => !v)}
              className="px-1 py-2 rounded-r-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
          </div>

          {showReactionPicker && (
            <div
              onMouseLeave={() => setShowReactionPicker(false)}
              className="absolute bottom-full left-0 mb-1.5 flex items-center gap-1 p-1.5 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-lg z-20"
            >
              {REACTION_ORDER.map((type) => {
                const Icon = REACTION_ICONS[type];
                const isSelected = myReaction === type;
                return (
                  <button
                    key={type}
                    type="button"
                    title={REACTION_META[type].label}
                    onClick={() => {
                      onReact(post.id, type);
                      setShowReactionPicker(false);
                    }}
                    className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                      isSelected
                        ? REACTION_META[type].activeBg
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${REACTION_META[type].colorClass}`} />
                    <span>{REACTION_META[type].label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* One-Tap Helpful Toggle */}
        <button
          type="button"
          aria-pressed={myReaction === 'helpful'}
          onClick={() => onReact(post.id, 'helpful')}
          className={`w-full inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-xl text-[11px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
            myReaction === 'helpful'
              ? REACTION_META.helpful.activeBg
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Lightbulb className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${myReaction === 'helpful' ? 'text-amber-500' : ''}`} />
          <span className="truncate">Helpful</span>
        </button>

        {/* Comment Drawer Toggle */}
        <button
          type="button"
          aria-expanded={commentsOpen}
          onClick={() => setCommentsOpen((v) => !v)}
          className={`w-full inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-xl text-[11px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
            commentsOpen
              ? 'text-[#081440] dark:text-[#489FFF] bg-[#EFF6FF]/60 dark:bg-[#489FFF]/10'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Comment</span>
        </button>

        {/* Share Menu */}
        <div ref={shareRef} className="relative flex justify-center">
          <button
            type="button"
            aria-expanded={showShareMenu}
            onClick={() => setShowShareMenu((v) => !v)}
            className="w-full inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-xl text-[11px] sm:text-[12.5px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
            ) : (
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            )}
            <span className="truncate">{copiedLink ? 'Copied' : 'Share'}</span>
          </button>

          {showShareMenu && !isPreview && (
            <div className="absolute bottom-full right-0 mb-1.5 w-52 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-lg py-1 z-20 text-xs">
              <button
                type="button"
                onClick={() => {
                  onShareWithConnection(post);
                  setShowShareMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Send className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                <span>Send to Connection</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCopyWithFeedback();
                  setShowShareMenu(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Copy Post Link</span>
              </button>
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Externally</span>
              </button>
            </div>
          )}
        </div>

        {/* Save Toggle */}
        <button
          type="button"
          aria-pressed={isBookmarked}
          onClick={() => onToggleBookmark(post.id)}
          className={`w-full inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-xl text-[11px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
            isBookmarked
              ? 'text-[#2563EB] dark:text-[#489FFF] bg-[#EFF6FF] dark:bg-[#489FFF]/12'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isBookmarked ? 'fill-current' : ''}`} />
          <span className="truncate">{isBookmarked ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Inline Threaded Comments & Recursive Nested Replies */}
      {!isPreview && commentsOpen && (
        <div className="mt-3 pt-3 border-t border-[#E5EAF2] dark:border-slate-800 space-y-3">
          {topLevelComments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
              No comments yet. Start the discussion below.
            </p>
          ) : (
            <div className="space-y-3">
              {(() => {
                const renderCommentBranch = (comment: CommunityComment, depth: number): React.ReactNode => {
                  const childReplies = repliesByParent.get(comment.id) || [];
                  const isRepliesExpanded = expandedThreads[comment.id] ?? childReplies.length <= 2;
                  const isCommentOwner = Boolean(currentUserId && comment.authorId === currentUserId);
                  const likedByMe = Boolean(currentUserId && comment.likedByUserIds?.includes(currentUserId));
                  const isNested = depth > 0;
                  const shouldIndentChildren = depth < 4;

                  return (
                    <div key={comment.id} className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        {isNested && (
                          <CornerDownRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 mt-2" />
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenProfile(comment.author)}
                          aria-label={`View profile of ${comment.author.name}`}
                          className="shrink-0 mt-0.5 rounded-full"
                        >
                          <MemberAvatar
                            src={comment.author.avatar}
                            name={comment.author.name}
                            size={isNested ? 'xs' : 'sm'}
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <div
                            className={`rounded-xl ${isNested ? 'px-3 py-2 border border-[#E5EAF2] dark:border-slate-800' : 'px-3.5 py-2.5'} ${
                              post.acceptedCommentId === comment.id
                                ? 'bg-[#EFF6FF] dark:bg-[#13223F] border border-[#93C5FD] dark:border-[#2B4C7E]'
                                : isNested
                                ? 'bg-[#F8FAFC] dark:bg-slate-900/50'
                                : 'bg-[#F8FAFC] dark:bg-slate-900/60'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className={`flex flex-wrap items-center gap-x-1.5 ${isNested ? 'text-[11.5px]' : 'text-[12px]'}`}>
                                <button
                                  type="button"
                                  onClick={() => onOpenProfile(comment.author)}
                                  className="inline-flex items-center gap-1 font-bold text-[#081440] dark:text-white hover:text-[#2563EB] dark:hover:text-[#489FFF]"
                                >
                                  <span>{comment.author.name}</span>
                                  {comment.author.verified && (
                                    <BadgeCheck className="inline-block w-3 h-3 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                                  )}
                                  <MemberRankBadge
                                    rank={
                                      comment.author.rank ??
                                      allMembers.find(
                                        (m) => m.id === comment.authorId || m.username === comment.author.username
                                      )?.rank
                                    }
                                    seedId={comment.authorId || comment.author.username}
                                    size="xs"
                                  />
                                </button>
                                <span className="text-slate-500 dark:text-slate-400">
                                  @{comment.author.username} · {formatRelativeTime(comment.createdAt)}
                                </span>
                                {comment.isEdited && <span className="text-slate-400">· Edited</span>}
                              </div>
                              {post.acceptedCommentId === comment.id && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10.5px] font-semibold">
                                  <CheckCircle2 className="w-3 h-3" /> Accepted Answer
                                </span>
                              )}
                            </div>

                            {editingCommentId === comment.id ? (
                              <div className="mt-2 space-y-2">
                                <textarea
                                  rows={2}
                                  value={editingCommentText}
                                  onChange={(e) => setEditingCommentText(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingCommentText.trim()) {
                                        onEditComment(comment.id, editingCommentText.trim());
                                        setEditingCommentId(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#081440] text-white text-[11px] font-semibold"
                                  >
                                    <Check className="w-3 h-3" /> Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingCommentId(null)}
                                    className="text-[11px] text-slate-500 hover:underline"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className={`${isNested ? 'text-xs' : 'text-[12.5px]'} text-slate-700 dark:text-slate-200 leading-relaxed mt-1 whitespace-pre-line break-words`}>
                                {renderContentWithMentions(comment.content)}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 px-1 mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => onLikeComment(comment.id)}
                                className={`font-medium hover:text-[#2563EB] dark:hover:text-[#489FFF] ${
                                  likedByMe ? 'text-[#2563EB] dark:text-[#489FFF] font-semibold' : ''
                                }`}
                              >
                                Like
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingTo({
                                    commentId: comment.id,
                                    authorName: comment.author.name,
                                    username: comment.author.username,
                                  });
                                  setReplyInput(`@${comment.author.username} `);
                                }}
                                className="font-medium hover:text-[#2563EB] dark:hover:text-[#489FFF]"
                              >
                                Reply
                              </button>
                              {isCommentOwner ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(comment.id);
                                      setEditingCommentText(comment.content);
                                    }}
                                    className="hover:text-slate-900 dark:hover:text-white"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteComment(comment.id, post.id)}
                                    className="hover:text-rose-600"
                                  >
                                    Delete
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onReportTarget({
                                      targetType: 'comment',
                                      targetId: comment.id,
                                      targetPreview: comment.content.slice(0, 80),
                                      targetOwnerId: comment.authorId,
                                    })
                                  }
                                  className="text-slate-400 hover:text-rose-600 transition-colors"
                                >
                                  Report
                                </button>
                              )}
                              {post.type === 'question' && isOwner && onAcceptAnswer && (
                                <button
                                  type="button"
                                  onClick={() => onAcceptAnswer(post.id, comment.id)}
                                  className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                                    post.acceptedCommentId === comment.id
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-[#2563EB] dark:text-[#489FFF] hover:underline'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  {post.acceptedCommentId === comment.id ? 'Accepted' : 'Accept Answer'}
                                </button>
                              )}
                            </div>

                            {comment.likesCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2563EB] dark:text-[#489FFF] tabular-nums">
                                <ThumbsUp className="w-3 h-3 fill-current" />
                                {comment.likesCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Inline Reply Input under this comment or nested reply */}
                      {replyingTo?.commentId === comment.id && (
                        <div className="relative">
                          <form
                            onSubmit={(e) => handleReplySubmit(e, comment.id)}
                            className={`${shouldIndentChildren ? 'pl-7 sm:pl-9' : 'pl-3'} flex gap-2`}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={replyInput}
                              onChange={(e) => setReplyInput(e.target.value)}
                              placeholder={`Reply to ${replyingTo.authorName}... (type @ to mention)`}
                              className="flex-1 px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                            />
                            <button
                              type="submit"
                              disabled={!replyInput.trim()}
                              className="px-3 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45"
                            >
                              Reply
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel reply"
                              onClick={() => setReplyingTo(null)}
                              className="p-2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                          {replyMentionMatches.length > 0 && (
                            <div className="ml-7 sm:ml-9 mt-1 w-64 max-w-full bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-lg overflow-hidden z-20">
                              {replyMentionMatches.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setReplyInput((prev) => applyMentionToken(prev, m.username))}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-xs"
                                >
                                  <MemberAvatar src={m.avatar} name={m.name} size="xs" />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 dark:text-white truncate">{m.name}</div>
                                    <div className="text-[11px] text-slate-500 truncate">@{m.username}</div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Child Nested Replies */}
                      {childReplies.length > 0 && (
                        <div
                          className={`${
                            shouldIndentChildren ? 'pl-6 sm:pl-9 ml-3 border-l border-[#E5EAF2] dark:border-slate-800' : 'pl-2'
                          } space-y-2`}
                        >
                          {childReplies.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedThreads((prev) => ({
                                  ...prev,
                                  [comment.id]: !isRepliesExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                            >
                              {isRepliesExpanded ? (
                                <>
                                  <ChevronUp className="w-3 h-3" /> Collapse {childReplies.length} replies
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3 h-3" /> View {childReplies.length} replies
                                </>
                              )}
                            </button>
                          )}
                          {isRepliesExpanded && childReplies.map((child) => renderCommentBranch(child, depth + 1))}
                        </div>
                      )}
                    </div>
                  );
                };

                return topLevelComments
                  .slice(0, visibleCommentsCount)
                  .map((comment) => renderCommentBranch(comment, 0));
              })()}

              {topLevelComments.length > visibleCommentsCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCommentsCount((n) => n + 5)}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                >
                  Load more comments ({topLevelComments.length - visibleCommentsCount} remaining)
                </button>
              )}
            </div>
          )}

          {/* Compact Inline Add Comment Bar with Live @mention Autocomplete */}
          <div className="relative pt-1">
            {commentMentionMatches.length > 0 && (
              <div className="absolute bottom-full left-0 mb-1.5 w-72 max-w-full bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-20">
                <div className="px-3 py-1.5 border-b border-[#E5EAF2] dark:border-slate-800 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Mention Member
                </div>
                {commentMentionMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCommentInput((prev) => applyMentionToken(prev, m.username))}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-xs"
                  >
                    <MemberAvatar src={m.avatar} name={m.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{m.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">@{m.username} · {m.headline}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={
                  post.type === 'question'
                    ? 'Write an answer or share advice... (use @username to mention)'
                    : 'Write a comment... (use @username to mention)'
                }
                className="flex-1 min-w-0 px-3.5 py-2 text-xs rounded-full bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                className="px-4 py-2 rounded-full bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45 shrink-0"
              >
                {post.type === 'question' ? 'Answer' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Multi-Image Keyboard-Accessible Lightbox Modal */}
      {lightboxIndex !== null && post.media[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-[2px] flex flex-col items-center justify-center p-4"
        >
          <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-3 pointer-events-none">
            <div className="px-3 py-1.5 rounded-full bg-white/10 text-white text-xs font-medium tabular-nums pointer-events-auto">
              {lightboxIndex + 1} / {post.media.length}
              {post.media[lightboxIndex].name ? ` · ${post.media[lightboxIndex].name}` : ''}
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close image preview"
              className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 pointer-events-auto transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex items-center justify-center max-w-full max-h-[84vh]"
          >
            {post.media.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? null : (prev - 1 + post.media.length) % post.media.length
                  )
                }
                aria-label="Previous image"
                className="mr-2 sm:mr-4 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <ResilientMediaImage
              src={post.media[lightboxIndex].url}
              alt={post.media[lightboxIndex].name || 'Full preview'}
              loading="eager"
              className="max-w-[82vw] max-h-[82vh] rounded-xl object-contain shadow-2xl"
            />
            {post.media.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % post.media.length))
                }
                aria-label="Next image"
                className="ml-2 sm:ml-4 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
