import React from 'react';
import {
  Home,
  Search,
  Users,
  Bookmark,
  FileText,
  ShieldCheck,
  PenSquare,
  HelpCircle,
  BarChart2,
  BookOpen,
  Trophy,
  BadgeCheck,
  ArrowRight,
  MessageSquare,
  Calendar,
  Activity,
  UserCheck,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityCategory,
  CommunityFeedTab,
  CommunityNavSection,
  CommunityPostType,
} from './types';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface CommunitySidebarLeftProps {
  currentAuthor: CommunityAuthor;
  isSignedIn: boolean;
  isPreviewMode: boolean;
  activeSection: CommunityNavSection;
  activeFeedTab: CommunityFeedTab;
  selectedCategory: string;
  categories?: CommunityCategory[];
  isAdmin: boolean;
  isVerified?: boolean;
  activeMyPostsTab?: 'all' | 'approved' | 'pending' | 'rejected' | 'draft';
  activeFeedTypeFilter?: 'all' | CommunityPostType;
  counts: {
    myPosts: number;
    publishedMyPosts?: number;
    draftMyPosts?: number;
    pendingMyPosts: number;
    pendingConnectionRequests: number;
    unreadMessages: number;
    unreadNotifications: number;
    bookmarks: number;
    adminPendingPosts: number;
    adminOpenReports: number;
  };
  onSelectFeedTab: (tab: CommunityFeedTab) => void;
  onSelectSection: (section: CommunityNavSection) => void;
  onSelectCategory?: (categoryName: string) => void;
  onSelectMyPostsTab?: (tab: 'all' | 'approved' | 'pending' | 'rejected' | 'draft') => void;
  onSelectFeedType?: (type: 'all' | CommunityPostType) => void;
  onOpenComposer: () => void;
  onRequestCustomCategory?: () => void;
  onOpenNotifications?: () => void;
  onOpenSignIn?: () => void;
  onOpenFullProfile?: () => void;
}

export const CommunitySidebarLeft: React.FC<CommunitySidebarLeftProps> = ({
  currentAuthor,
  isSignedIn,
  isPreviewMode,
  activeSection,
  activeFeedTab,
  selectedCategory,
  isAdmin,
  isVerified,
  activeFeedTypeFilter = 'all',
  counts,
  onSelectFeedTab,
  onSelectSection,
  onSelectCategory,
  onSelectMyPostsTab,
  onSelectFeedType,
  onOpenComposer,
  onOpenSignIn,
  onOpenFullProfile,
}) => {
  const displayName = isPreviewMode || !isSignedIn ? currentAuthor.name || 'You' : currentAuthor.name;
  const displayHandle =
    isPreviewMode || !isSignedIn
      ? `@${currentAuthor.username || 'you'} · ${isAdmin ? 'Admin' : 'Member'}`
      : `@${currentAuthor.username} · ${isAdmin ? 'Admin' : 'Community member'}`;

  const navItemClass = (active: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#EBF3FF] text-[#1D4ED8] font-semibold dark:bg-[#489FFF]/15 dark:text-[#489FFF]'
        : 'text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-[#081440] dark:hover:text-white'
    }`;

  return (
    <aside className="space-y-4">
      {/* Unified Main Sidebar Card */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
        {/* Executive Mini Cover Strip */}
        <div className="h-11 bg-gradient-to-r from-[#081440] via-[#0F246B] to-[#2563EB]" />
        <div className="p-3.5 -mt-6">
          {/* Member Profile Row */}
          <button
            type="button"
            onClick={() => {
              if (onOpenFullProfile) onOpenFullProfile();
              else if (!isSignedIn && !isPreviewMode && onOpenSignIn) onOpenSignIn();
              else onSelectSection('settings');
            }}
            className="w-full flex items-end gap-3 text-left group pb-2.5"
          >
            <div className="ring-2 ring-white dark:ring-[#0D1527] rounded-full bg-white dark:bg-[#0D1527]">
              <MemberAvatar
                src={
                  currentAuthor.avatar && !currentAuthor.avatar.includes('dicebear')
                    ? currentAuthor.avatar
                    : null
                }
                name={displayName}
                size="md"
              />
            </div>
            <div className="min-w-0 flex-1 pt-4">
              <div className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#081440] dark:text-white truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#489FFF] transition-colors leading-tight">
                <span className="truncate">{displayName}</span>
                {(isVerified || currentAuthor.verified) && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[#489FFF] shrink-0" />
                )}
                <MemberRankBadge
                  rank={currentAuthor.rank}
                  seedId={currentAuthor.id || currentAuthor.username}
                  size="xs"
                />
              </div>
              <div className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {displayHandle}
              </div>
            </div>
          </button>

          {onOpenFullProfile && (
            <button
              type="button"
              onClick={onOpenFullProfile}
              className="w-full mb-3 px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] dark:hover:border-[#489FFF] text-[11.5px] font-semibold text-[#081440] dark:text-[#489FFF] flex items-center justify-between transition-colors"
            >
              <span>View Full Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

        {/* Primary CTA Button */}
        <button
          type="button"
          onClick={onOpenComposer}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-[13px] transition-colors shadow-sm ${
            activeSection === 'create-post'
              ? 'bg-[#2563EB] text-white dark:bg-[#3b8ee6] dark:text-white ring-2 ring-[#489FFF]/35'
              : 'bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440]'
          }`}
        >
          <PenSquare className="w-4 h-4 shrink-0" />
          <span>Create a post</span>
        </button>

        {/* Clean Streamlined Navigation */}
        <nav className="mt-3 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectCategory?.('All');
              onSelectFeedType?.('all');
              onSelectFeedTab('for-you');
            }}
            className={navItemClass(
              activeSection === 'feed' &&
                activeFeedTab === 'for-you' &&
                selectedCategory === 'All' &&
                activeFeedTypeFilter === 'all'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Home className="w-4 h-4 shrink-0" />
              Home feed
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectFeedType?.('all');
              onSelectFeedTab('trending');
            }}
            className={navItemClass(activeSection === 'feed' && activeFeedTab === 'trending')}
          >
            <span className="flex items-center gap-2.5">
              <Search className="w-4 h-4 shrink-0" />
              Explore
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('connections')}
            className={navItemClass(activeSection === 'connections')}
          >
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4 shrink-0" />
              My network
            </span>
            {counts.pendingConnectionRequests > 0 && (
              <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#489FFF]/20 dark:text-[#489FFF]">
                {counts.pendingConnectionRequests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('following')}
            className={navItemClass(activeSection === 'following')}
          >
            <span className="flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 shrink-0" />
              Following
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('messages')}
            className={navItemClass(activeSection === 'messages')}
          >
            <span className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 shrink-0" />
              Messages
            </span>
            {counts.unreadMessages > 0 && (
              <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#489FFF]/20 dark:text-[#489FFF]">
                {counts.unreadMessages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('bookmarks')}
            className={navItemClass(activeSection === 'bookmarks')}
          >
            <span className="flex items-center gap-2.5">
              <Bookmark className="w-4 h-4 shrink-0" />
              Saved posts
            </span>
            {counts.bookmarks > 0 && (
              <span className="text-[11px] tabular-nums text-slate-400">{counts.bookmarks}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (onSelectMyPostsTab) onSelectMyPostsTab('all');
              else onSelectSection('my-posts');
            }}
            className={navItemClass(activeSection === 'my-posts')}
          >
            <span className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 shrink-0" />
              My posts
            </span>
            {counts.myPosts > 0 && (
              <span className="text-[11px] font-semibold tabular-nums text-slate-400">
                {counts.myPosts}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('my-activity')}
            className={navItemClass(activeSection === 'my-activity')}
          >
            <span className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 shrink-0" />
              My activity
            </span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectSection('admin')}
              className={navItemClass(activeSection === 'admin')}
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#2563EB] dark:text-[#489FFF]" />
                Admin console
              </span>
              {counts.adminPendingPosts + counts.adminOpenReports > 0 && (
                <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  {counts.adminPendingPosts + counts.adminOpenReports}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Browse by Format */}
        <div className="my-3 border-t border-[#E5EAF2] dark:border-slate-800" />

        <div className="px-2 pb-1.5 flex items-center justify-between">
          <span className="text-[12.5px] font-bold text-[#081440] dark:text-white">
            Browse by format
          </span>
        </div>

        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectFeedType?.(activeFeedTypeFilter === 'question' ? 'all' : 'question');
              onSelectSection('feed');
            }}
            className={navItemClass(activeSection === 'feed' && activeFeedTypeFilter === 'question')}
          >
            <span className="flex items-center gap-2.5">
              <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              Questions & Q&A
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectFeedType?.(activeFeedTypeFilter === 'poll' ? 'all' : 'poll');
              onSelectSection('feed');
            }}
            className={navItemClass(activeSection === 'feed' && activeFeedTypeFilter === 'poll')}
          >
            <span className="flex items-center gap-2.5">
              <BarChart2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              Community polls
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectFeedType?.(activeFeedTypeFilter === 'knowledge_sharing' ? 'all' : 'knowledge_sharing');
              onSelectSection('feed');
            }}
            className={navItemClass(activeSection === 'feed' && activeFeedTypeFilter === 'knowledge_sharing')}
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              Knowledge & guides
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('top-people')}
            className={navItemClass(activeSection === 'top-people')}
          >
            <span className="flex items-center gap-2.5">
              <Trophy className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              Top people
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('promote-event')}
            className={navItemClass(activeSection === 'promote-event')}
          >
            <span className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              Promote an event
            </span>
          </button>
        </div>
        </div>
      </div>

      {/* FOGSLY Verified (Blue Tick Paid Plans) */}
      <div className="bg-[#EFF6FF] dark:bg-[#0D1A33] border border-[#DBEAFE] dark:border-[#1E3A5F] rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#081440] dark:text-[#489FFF] font-bold text-[13.5px]">
            <BadgeCheck className="w-4 h-4 text-[#489FFF] shrink-0" />
            <span>FOGSLY Verified</span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-[9.5px] font-bold uppercase tracking-wide">
            {isVerified ? 'Active' : 'Plus'}
          </span>
        </div>
        <p className="text-[12px] text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
          {isVerified
            ? 'Your Blue Tick verification is active across discussions, comments, and member rankings.'
            : 'Unlock the official Blue Tick badge, higher search reach, and creator analytics.'}
        </p>
        <button
          type="button"
          onClick={() => onSelectSection('verification')}
          className={`mt-3.5 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            activeSection === 'verification'
              ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
              : 'bg-white dark:bg-[#0D1527] border border-[#93C5FD] dark:border-[#2B4C7E] text-[#2563EB] dark:text-[#489FFF] hover:bg-[#DBEAFE]/40 dark:hover:bg-slate-800'
          }`}
        >
          <span>{isVerified ? 'Manage Verified Plan' : 'Get Blue Tick · Paid Plans'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
