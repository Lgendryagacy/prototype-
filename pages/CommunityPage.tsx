import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Plus,
  Search,
  Sparkles,
  Flame,
  Clock,
  Menu,
  X,
  Home,
  Users,
  MessageSquare,
  Trophy,
  User,
  LogIn,
  ShieldCheck,
  Briefcase,
  ArrowUpRight,
  ArrowLeft,
  HelpCircle,
  Image as ImageIcon,
  BarChart2,
  FileText,
  Tag,
  ChevronDown,
  Info,
  Monitor,
  Mail,
  BadgeCheck,
  ArrowLeftRight,
  LogOut,
  Settings,
  Calendar,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Route } from '../types';
import { JobItem } from '../components/jobs/jobsData';
import { EventItem } from '../components/events/eventsData';
import {
  CommunityAnalyticsEvent,
  CommunityAppeal,
  CommunityAuthor,
  CommunityCategory,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityConversation,
  CommunityFeedTab,
  CommunityFollow,
  CommunityMediaItem,
  CommunityMention,
  CommunityMessage,
  CommunityNavSection,
  CommunityNotification,
  CommunityOpportunityAttachment,
  CommunityPoll,
  CommunityPost,
  CommunityPostType,
  CommunityReport,
  CommunitySortBy,
  CommunityUserSettings,
  EventPromotionCampaign,
  ModerationAuditLog,
  OpportunityRating,
  PromotionPackage,
  ReactionType,
  ReportReason,
  ReportStatus,
  ResolvedOpportunityPreview,
  UserModerationStatus,
} from '../components/community/types';
import {
  COLLECTIONS,
  cacheCollectionLocally,
  loadCachedCollection,
  computeTopPeopleLeaderboard,
  deleteCommunityDocument,
  fetchLiveFogEvents,
  fetchLiveFogJobs,
  getConversationId,
  isCommunityAdmin,
  loadSeedDefaults,
  rankForYouPosts,
  rankLatestPosts,
  rankTrendingPosts,
  recordAnalyticsEvent,
  saveCommunityDocument,
  subscribeCollection,
  verifyAdminInFirestore,
} from '../services/communityService';
import { signIn } from '../services/authService';
import { CommunitySidebarLeft } from '../components/community/CommunitySidebarLeft';
import { CommunitySidebarRight } from '../components/community/CommunitySidebarRight';
import { CreatePostPage } from '../components/community/CreatePostPage';
import { PostCard } from '../components/community/PostCard';
import { ShareToConnectionModal } from '../components/community/ShareToConnectionModal';
import { ReportModal } from '../components/community/ReportModal';
import { CommunityMessagesPanel } from '../components/community/CommunityMessagesPanel';
import { OpportunityRatingsModal } from '../components/community/OpportunityRatingsModal';
import { TopPeopleView } from '../components/community/TopPeopleView';
import { PromoteEventView } from '../components/community/PromoteEventModal';
import { VerifiedPerksView, VerifiedMembershipState } from '../components/community/VerifiedPerksView';
import { buildMemberSeedEcosystem } from '../components/community/communityData';
import {
  BookmarksView,
  CommunitySettingsView,
  ConnectionsView,
  FollowingView,
  MyActivityView,
  MyPostsView,
} from '../components/community/NetworkViews';
import { UserProfileModal } from '../components/community/UserProfileModal';
import { NotificationDropdown } from '../components/community/NotificationDropdown';
import { AdminDashboardView } from '../components/community/AdminDashboardView';
import { CommunityFeedSkeletonList } from '../components/common/FeedSkeletons';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import { MemberRankBadge } from '../components/community/MemberRankBadge';
import { MemberAvatar } from '../components/community/MemberAvatar';
import { getAllUserRankingsMap, getUserRank } from '../services/rankingService';

interface CommunityPageProps {
  navigate: (route: Route | string) => void;
  currentUser: any | null;
  onLogout?: () => Promise<void> | void;
}

const PAGE_SIZE = 8;

export default function CommunityPage({ navigate, currentUser, onLogout }: CommunityPageProps) {
  const defaults = useMemo(() => loadSeedDefaults(), []);

  // Navigation & Feed State
  const [activeSection, setActiveSection] = useState<CommunityNavSection>('feed');
  const [activeFeedTab, setActiveFeedTab] = useState<CommunityFeedTab>('for-you');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Core Data Collections (Firestore-backed with resilient live sync)
  const [posts, setPosts] = useState<CommunityPost[]>(defaults.posts);
  const [comments, setComments] = useState<CommunityComment[]>(defaults.comments);
  const [categories, setCategories] = useState<CommunityCategory[]>(defaults.categories);
  const [rawMembers, setMembers] = useState<CommunityAuthor[]>(defaults.members);
  const [userRankingsMap, setUserRankingsMap] = useState<Record<string, number>>(() => {
    try {
      const cached = localStorage.getItem('fogsly_comm_user_ranks');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return {};
  });
  const [currentUserRank, setCurrentUserRank] = useState<number | undefined>(() =>
    typeof currentUser?.rank === 'number' ? currentUser.rank : undefined
  );
  const members = useMemo(() => {
    return rawMembers.map((m) => {
      const liveRank =
        m.id === currentUser?.uid && typeof currentUserRank === 'number'
          ? currentUserRank
          : typeof userRankingsMap[m.id] === 'number'
            ? userRankingsMap[m.id]
            : m.rank;
      return typeof liveRank === 'number' && liveRank !== m.rank ? { ...m, rank: liveRank } : m;
    });
  }, [rawMembers, userRankingsMap, currentUser?.uid, currentUserRank]);
  const [follows, setFollows] = useState<CommunityFollow[]>([]);
  const [connections, setConnections] = useState<CommunityConnectionRecord[]>([]);
  const [conversations, setConversations] = useState<CommunityConversation[]>([]);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [bookmarkDocs, setBookmarkDocs] = useState<Array<{ id: string; userId: string; postId: string; createdAt: string }>>([]);
  const [ratings, setRatings] = useState<OpportunityRating[]>(defaults.ratings);
  const [notifications, setNotifications] = useState<CommunityNotification[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [appeals, setAppeals] = useState<CommunityAppeal[]>([]);
  const [auditLogs, setAuditLogs] = useState<ModerationAuditLog[]>([]);
  const [promoPackages, setPromoPackages] = useState<PromotionPackage[]>(defaults.packages);
  const [promotions, setPromotions] = useState<EventPromotionCampaign[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<CommunityAnalyticsEvent[]>([]);

  // Source Modules (Real Fog Jobs & Events — Referenced, Never Duplicated)
  const [liveJobs, setLiveJobs] = useState<JobItem[]>([]);
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);

  const [feedSortBy, setFeedSortBy] = useState<CommunitySortBy>('relevant');
  const [feedTypeFilter, setFeedTypeFilter] = useState<'all' | CommunityPostType>('all');
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [isFeedHydrating, setIsFeedHydrating] = useState<boolean>(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const isPreviewMode = false;
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [myPostsInitialTab, setMyPostsInitialTab] = useState<'all' | 'approved' | 'pending' | 'rejected' | 'draft'>('all');

  // Account Role Switcher (Member <-> Admin for testing & real moderation governance)
  const [realIsAdmin, setRealIsAdmin] = useState<boolean>(() => isCommunityAdmin(currentUser));
  const [accountRoleOverride, setAccountRoleOverride] = useState<'member' | 'admin'>(() => {
    try {
      const saved = localStorage.getItem('fogsly_comm_role_mode');
      if (saved === 'admin' || saved === 'member') return saved;
    } catch {
      // ignore
    }
    return isCommunityAdmin(currentUser) ? 'admin' : 'member';
  });
  const isAdmin = accountRoleOverride === 'admin';

  // Paid Blue Tick / Verified Membership state
  const [verifiedMembership, setVerifiedMembership] = useState<VerifiedMembershipState>(() => {
    try {
      const raw = localStorage.getItem('fogsly_comm_verified_plan');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { active: false, planId: null, status: 'none' };
  });

  // Active Selections & Dedicated Composer State
  const [composerReturnSection, setComposerReturnSection] = useState<CommunityNavSection>('feed');
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [composerInitialType, setComposerInitialType] = useState<CommunityPostType>('discussion');
  const [composerAutoPhoto, setComposerAutoPhoto] = useState(false);
  const [composerInitialPicker, setComposerInitialPicker] = useState<'none' | 'fog-jobs' | 'events'>('none');
  const [composerInitialAttachments, setComposerInitialAttachments] = useState<
    CommunityOpportunityAttachment[] | undefined
  >(undefined);
  const [composerInitialTitle, setComposerInitialTitle] = useState<string | undefined>(undefined);
  const [sharePost, setSharePost] = useState<CommunityPost | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'comment' | 'user' | 'rating' | 'message';
    targetId: string;
    targetPreview: string;
    targetOwnerId?: string;
  } | null>(null);
  const [profileModalMember, setProfileModalMember] = useState<CommunityAuthor | null>(null);
  const [ratingOpportunity, setRatingOpportunity] = useState<ResolvedOpportunityPreview | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [focusedPostId, setFocusedPostId] = useState<string | null>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInIdentifier, setSignInIdentifier] = useState('');
  const [signInPassword, setSignInPassword] = useState('123456');

  const notifRef = useRef<HTMLDivElement>(null);
  const headerSearchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Active User Profile (Separates Member preview 'preview-you' and Admin 'admin-fogsly' so moderation flow works seamlessly)
  const currentUserId: string | undefined =
    isAdmin && (isPreviewMode || !currentUser?.uid)
      ? 'admin-fogsly'
      : currentUser?.uid || (isPreviewMode ? 'preview-you' : undefined);
  const canPersistCloud = !isPreviewMode && Boolean(currentUser?.uid);
  const [userSettings, setUserSettings] = useState<CommunityUserSettings>(() => ({
    userId: currentUser?.uid || 'preview-you',
    username: (currentUser?.displayName || currentUser?.email?.split('@')[0] || 'you')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, ''),
    displayName: currentUser?.displayName || currentUser?.name || 'You',
    headline: currentUser?.role === 'admin' ? 'FOGSLY Community Admin' : 'Community member',
    bio: '',
    avatar:
      currentUser?.photoURL ||
      `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
        currentUser?.displayName || 'Y'
      )}&backgroundColor=081440&textColor=ffffff`,
    skills: [],
    interests: ['AI', 'Career', 'Startups'],
    connectionPrivacy: 'everyone',
    blockedUserIds: [],
    moderationStatus: 'active',
    updatedAt: new Date().toISOString(),
  }));

  // Verify admin role against Firestore / user claims whenever currentUser changes
  useEffect(() => {
    let mounted = true;
    const isReal = isCommunityAdmin(currentUser);
    setRealIsAdmin(isReal);
    if (isReal) {
      setAccountRoleOverride((prev) => {
        try {
          const saved = localStorage.getItem('fogsly_comm_role_mode');
          if (saved === 'member' || saved === 'admin') return saved;
        } catch {
          // ignore
        }
        return 'admin';
      });
    }
    if (currentUser) {
      void verifyAdminInFirestore(currentUser).then((verified) => {
        if (mounted) setRealIsAdmin(verified);
      });
    }
    return () => {
      mounted = false;
    };
  }, [currentUser]);

  // Sync user settings & register central user in members directory
  useEffect(() => {
    if (!currentUser?.uid) return;
    const cacheKey = `fogsly_comm_profile_${currentUser.uid}`;
    let hydrated: CommunityUserSettings | null = null;
    try {
      const saved = localStorage.getItem(cacheKey);
      if (saved) hydrated = JSON.parse(saved);
    } catch {
      hydrated = null;
    }

    const baseName = currentUser.displayName || currentUser.name || currentUser.email?.split('@')[0] || 'FOGSLY Member';
    const baseUsername = baseName.toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${currentUser.uid.slice(0, 6)}`;
    const merged: CommunityUserSettings = hydrated || {
      userId: currentUser.uid,
      username: baseUsername,
      displayName: baseName,
      headline: isCommunityAdmin(currentUser) ? 'FOGSLY Community Admin' : 'FOGSLY Community Member',
      bio: '',
      avatar:
        currentUser.photoURL ||
        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(baseName)}&backgroundColor=081440&textColor=ffffff`,
      skills: [],
      interests: ['AI', 'Career', 'Programming'],
      connectionPrivacy: 'everyone',
      blockedUserIds: [],
      moderationStatus: 'active',
      updatedAt: new Date().toISOString(),
    };
    setUserSettings(merged);

    // Ensure current user exists in members directory (reusing central uid)
    setMembers((prev) => {
      const idx = prev.findIndex((m) => m.id === currentUser.uid);
      const authorObj: CommunityAuthor = {
        id: currentUser.uid,
        username: merged.username,
        name: merged.displayName,
        headline: merged.headline,
        role: isCommunityAdmin(currentUser) ? 'admin' : 'user',
        avatar: merged.avatar,
        bio: merged.bio,
        skills: merged.skills,
        interests: merged.interests,
        connectionPrivacy: merged.connectionPrivacy,
        moderationStatus: merged.moderationStatus,
        isCurrentUser: true,
      };
      if (idx === -1) return [authorObj, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...authorObj };
      return next;
    });

    // Record real daily active session event
    void recordAnalyticsEvent({ eventType: 'user_active', userId: currentUser.uid }).then((evt) => {
      setAnalyticsEvents((prev) => [evt, ...prev].slice(0, 500));
    });
  }, [currentUser]);

  // Hydrate FOGSLY NFT login rank numbers from Firestore (for current user & all community members)
  useEffect(() => {
    let active = true;

    void getAllUserRankingsMap().then((rankMap) => {
      if (!active || Object.keys(rankMap).length === 0) return;
      setUserRankingsMap((prev) => {
        const merged = { ...prev, ...rankMap };
        try {
          localStorage.setItem('fogsly_comm_user_ranks', JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    });

    if (!currentUser?.uid) {
      setCurrentUserRank(undefined);
      return () => {
        active = false;
      };
    }

    if (typeof currentUser.rank === 'number') {
      setCurrentUserRank(currentUser.rank);
    }

    void getUserRank(currentUser.uid)
      .catch(() => null)
      .then((rank) => {
      if (!active || typeof rank !== 'number') return;
      setCurrentUserRank(rank);
      setUserRankingsMap((prev) => {
        if (prev[currentUser.uid] === rank) return prev;
        const merged = { ...prev, [currentUser.uid]: rank };
        try {
          localStorage.setItem('fogsly_comm_user_ranks', JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    });

    return () => {
      active = false;
    };
  }, [currentUser?.uid, currentUser?.rank]);

  // Subscribe to Firestore collections (only overwrite local state when Live Cloud mode is active)
  useEffect(() => {
    void fetchLiveFogJobs().then(setLiveJobs);
    void fetchLiveFogEvents().then(setLiveEvents);

    if (isPreviewMode) {
      setIsFeedHydrating(false);
      const memberSeedId = currentUser?.uid || 'preview-you';
      const ecoFlagKey = `fogsly_comm_v8_eco_${memberSeedId}`;

      let nextPosts = loadCachedCollection('posts', defaults.posts);
      let nextComments = loadCachedCollection('comments', defaults.comments);
      const nextCategories = loadCachedCollection('categories', defaults.categories);
      const cachedMembers = loadCachedCollection('members', defaults.members);
      const mergedMembers = [...defaults.members];
      cachedMembers.forEach((m) => {
        if (!mergedMembers.some((x) => x.id === m.id)) mergedMembers.unshift(m);
      });
      const nextRatings = loadCachedCollection('ratings', defaults.ratings);
      const nextPromoPackages = loadCachedCollection('promo_packages', defaults.packages);
      let nextNotifications = loadCachedCollection<CommunityNotification[]>('notifications', []);
      const nextAuditLogs = loadCachedCollection<ModerationAuditLog[]>('audit_logs', []);
      let nextFollows = loadCachedCollection<CommunityFollow[]>('follows', []);
      let nextConnections = loadCachedCollection<CommunityConnectionRecord[]>('connections', []);
      let nextConversations = loadCachedCollection<CommunityConversation[]>('conversations', []);
      let nextMessages = loadCachedCollection<CommunityMessage[]>('messages', []);
      let nextBookmarks = loadCachedCollection<Array<{ id: string; userId: string; postId: string; createdAt: string }>>('bookmarks', []);
      const nextReports = loadCachedCollection<CommunityReport[]>('reports', []);
      const nextAppeals = loadCachedCollection<CommunityAppeal[]>('appeals', []);
      const nextPromotions = loadCachedCollection<EventPromotionCampaign[]>('promotions', []);

      let alreadySeededForMember = false;
      try {
        alreadySeededForMember = localStorage.getItem(ecoFlagKey) === '1';
      } catch {
        alreadySeededForMember = false;
      }

      if (!alreadySeededForMember) {
        const displayName =
          currentUser?.displayName || currentUser?.name || currentUser?.email?.split('@')[0] || 'You';
        const username =
          displayName.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'you';
        const memberAuthor: CommunityAuthor = {
          id: memberSeedId,
          username,
          name: currentUser?.uid ? displayName : 'You',
          headline: 'Community member',
          role: 'user',
          avatar:
            currentUser?.photoURL ||
            `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=081440&textColor=ffffff`,
          verified: false,
          moderationStatus: 'active',
          connectionPrivacy: 'everyone',
          isCurrentUser: true,
        };

        const eco = buildMemberSeedEcosystem(memberSeedId, memberAuthor);
        const mergeUniqueById = <T extends { id: string }>(incoming: T[], existing: T[]) => {
          const seen = new Set(existing.map((i) => i.id));
          return [...incoming.filter((i) => !seen.has(i.id)), ...existing];
        };

        nextPosts = mergeUniqueById(eco.ownPosts, nextPosts);
        nextComments = mergeUniqueById(eco.ownComments, nextComments);
        nextFollows = mergeUniqueById(eco.follows, nextFollows);
        nextConnections = mergeUniqueById(eco.connections, nextConnections);
        nextConversations = mergeUniqueById(eco.conversations, nextConversations);
        nextMessages = mergeUniqueById(eco.messages, nextMessages);
        nextBookmarks = mergeUniqueById(eco.bookmarks, nextBookmarks);
        nextNotifications = mergeUniqueById(eco.notifications, nextNotifications);

        cacheCollectionLocally('posts', nextPosts);
        cacheCollectionLocally('comments', nextComments);
        cacheCollectionLocally('follows', nextFollows);
        cacheCollectionLocally('connections', nextConnections);
        cacheCollectionLocally('conversations', nextConversations);
        cacheCollectionLocally('messages', nextMessages);
        cacheCollectionLocally('bookmarks', nextBookmarks);
        cacheCollectionLocally('notifications', nextNotifications);
        try {
          localStorage.setItem(ecoFlagKey, '1');
        } catch {
          // ignore
        }
      }

      setPosts(nextPosts);
      setComments(nextComments);
      setCategories(nextCategories);
      setMembers((prev) => {
        const combined = [...mergedMembers];
        prev.forEach((m) => {
          if (!combined.some((x) => x.id === m.id)) combined.unshift(m);
        });
        return combined;
      });
      setRatings(nextRatings);
      setPromoPackages(nextPromoPackages);
      setNotifications(nextNotifications);
      setAuditLogs(nextAuditLogs);
      setFollows(nextFollows);
      setConnections(nextConnections);
      setConversations(nextConversations);
      setMessages(nextMessages);
      setBookmarkDocs(nextBookmarks);
      setReports(nextReports);
      setAppeals(nextAppeals);
      setPromotions(nextPromotions);
      return;
    }

    if (currentUser?.uid) {
      const memberSeedId = currentUser.uid;
      const ecoFlagKey = `fogsly_comm_v8_eco_${memberSeedId}`;
      let alreadySeededForMember = false;
      try {
        alreadySeededForMember = localStorage.getItem(ecoFlagKey) === '1';
      } catch {
        alreadySeededForMember = false;
      }
      if (!alreadySeededForMember) {
        const displayName =
          currentUser.displayName || currentUser.name || currentUser.email?.split('@')[0] || 'Member';
        const username = displayName.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'member';
        const memberAuthor: CommunityAuthor = {
          id: memberSeedId,
          username,
          name: displayName,
          headline: 'Community member',
          role: 'user',
          avatar:
            currentUser.photoURL ||
            `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=081440&textColor=ffffff`,
          verified: false,
          moderationStatus: 'active',
          connectionPrivacy: 'everyone',
          isCurrentUser: true,
        };
        const eco = buildMemberSeedEcosystem(memberSeedId, memberAuthor);
        const mergeUniqueById = <T extends { id: string }>(incoming: T[], existing: T[]) => {
          const seen = new Set(existing.map((i) => i.id));
          return [...incoming.filter((i) => !seen.has(i.id)), ...existing];
        };
        cacheCollectionLocally('posts', mergeUniqueById(eco.ownPosts, loadCachedCollection('posts', defaults.posts)));
        cacheCollectionLocally('comments', mergeUniqueById(eco.ownComments, loadCachedCollection('comments', defaults.comments)));
        cacheCollectionLocally('follows', mergeUniqueById(eco.follows, loadCachedCollection<CommunityFollow[]>('follows', [])));
        cacheCollectionLocally('connections', mergeUniqueById(eco.connections, loadCachedCollection<CommunityConnectionRecord[]>('connections', [])));
        cacheCollectionLocally('conversations', mergeUniqueById(eco.conversations, loadCachedCollection<CommunityConversation[]>('conversations', [])));
        cacheCollectionLocally('messages', mergeUniqueById(eco.messages, loadCachedCollection<CommunityMessage[]>('messages', [])));
        cacheCollectionLocally('bookmarks', mergeUniqueById(eco.bookmarks, loadCachedCollection<Array<{ id: string; userId: string; postId: string; createdAt: string }>>('bookmarks', [])));
        cacheCollectionLocally('notifications', mergeUniqueById(eco.notifications, loadCachedCollection<CommunityNotification[]>('notifications', [])));
        try {
          localStorage.setItem(ecoFlagKey, '1');
        } catch {
          // ignore
        }
      }
    }

    setIsFeedHydrating(true);
    const hydrateTimer = setTimeout(() => setIsFeedHydrating(false), 650);

    const unsubs = [
      subscribeCollection<CommunityPost>(
        COLLECTIONS.POSTS,
        'posts',
        defaults.posts,
        (rows) => {
          setPosts(rows);
        },
        true,
        {
          emitInitialCache: false,
          onSnapshotMeta: () => {
            clearTimeout(hydrateTimer);
            setIsFeedHydrating(false);
          },
        }
      ),
      subscribeCollection<CommunityComment>(COLLECTIONS.COMMENTS, 'comments', defaults.comments, setComments, true),
      subscribeCollection<CommunityCategory>(COLLECTIONS.CATEGORIES, 'categories', defaults.categories, setCategories, true),
      subscribeCollection<CommunityFollow>(COLLECTIONS.FOLLOWS, 'follows', [], setFollows, false),
      subscribeCollection<CommunityConnectionRecord>(COLLECTIONS.CONNECTIONS, 'connections', [], setConnections, false),
      subscribeCollection<CommunityConversation>(COLLECTIONS.CONVERSATIONS, 'conversations', [], setConversations, false),
      subscribeCollection<CommunityMessage>(COLLECTIONS.MESSAGES, 'messages', [], setMessages, false),
      subscribeCollection<{ id: string; userId: string; postId: string; createdAt: string }>(
        COLLECTIONS.BOOKMARKS,
        'bookmarks',
        [],
        setBookmarkDocs,
        false
      ),
      subscribeCollection<OpportunityRating>(COLLECTIONS.RATINGS, 'ratings', defaults.ratings, setRatings, true),
      subscribeCollection<CommunityNotification>(COLLECTIONS.NOTIFICATIONS, 'notifications', [], setNotifications, false),
      subscribeCollection<CommunityReport>(COLLECTIONS.REPORTS, 'reports', [], setReports, false),
      subscribeCollection<CommunityAppeal>(COLLECTIONS.APPEALS, 'appeals', [], setAppeals, false),
      subscribeCollection<ModerationAuditLog>(COLLECTIONS.MODERATION_LOGS, 'audit_logs', [], setAuditLogs, false),
      subscribeCollection<PromotionPackage>(COLLECTIONS.PROMO_PACKAGES, 'promo_packages', defaults.packages, setPromoPackages, true),
      subscribeCollection<EventPromotionCampaign>(COLLECTIONS.PROMOTIONS, 'promotions', [], setPromotions, false),
      subscribeCollection<CommunityAnalyticsEvent>(COLLECTIONS.ANALYTICS, 'analytics', [], setAnalyticsEvents, false),
    ];

    return () => {
      clearTimeout(hydrateTimer);
      unsubs.forEach((u) => u());
    };
  }, [defaults, isPreviewMode, currentUser]);

  // Handle deep links from Fog Jobs / FOGSLY Events (e.g. #community?attachJob=... or #community?attachEvent=...)
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash || '';
      const queryPart = rawHash.includes('?') ? rawHash.split('?')[1] : '';
      if (!queryPart) return;
      const params = new URLSearchParams(queryPart);
      const attachJobId = params.get('attachJob');
      const attachEventId = params.get('attachEvent');
      const postId = params.get('post');

      if (postId) {
        setFocusedPostId(postId);
        setActiveSection('feed');
        return;
      }

      if (attachJobId && liveJobs.length > 0) {
        const job = liveJobs.find((j) => j.id === attachJobId);
        if (job) {
          setEditingPost(null);
          setComposerReturnSection('feed');
          setComposerInitialType('discussion');
          setComposerInitialTitle(`Thoughts on ${job.title} at ${job.companyName}?`);
          setComposerInitialAttachments([
            {
              id: `att-${job.id}`,
              sourceModule: 'fog-jobs',
              sourceEntityId: job.id,
              entitySubtype: job.jobType === 'Internship' ? 'internship' : 'job',
              attachedAt: new Date().toISOString(),
            },
          ]);
          setActiveSection('create-post');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.location.hash = 'community';
        }
      } else if (attachEventId && liveEvents.length > 0) {
        const ev = liveEvents.find((e) => e.id === attachEventId);
        if (ev) {
          setEditingPost(null);
          setComposerReturnSection('feed');
          setComposerInitialType('discussion');
          setComposerInitialTitle(`Who is attending ${ev.title}?`);
          setComposerInitialAttachments([
            {
              id: `att-${ev.id}`,
              sourceModule: 'events',
              sourceEntityId: ev.id,
              entitySubtype: 'event',
              attachedAt: new Date().toISOString(),
            },
          ]);
          setActiveSection('create-post');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.location.hash = 'community';
        }
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [liveJobs, liveEvents]);

  // Close dropdowns on outside click and Escape key
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (headerSearchRef.current && !headerSearchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setNotifOpen(false);
      setUserMenuOpen(false);
      setSearchFocused(false);
      setMobileMenuOpen(false);
      setSignInModalOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Require Auth helper
  const requireAuth = useCallback(
    (actionLabel: string): boolean => {
      if (!currentUserId) {
        toast.error(`Please sign in to ${actionLabel}.`);
        setSignInModalOpen(true);
        return false;
      }
      if (userSettings.moderationStatus === 'suspended') {
        toast.error('Your Community account is currently suspended.');
        return false;
      }
      return true;
    },
    [currentUserId, userSettings.moderationStatus]
  );

  // Derived Sets & Maps
  const blockedUserIds = useMemo(() => new Set(userSettings.blockedUserIds || []), [userSettings.blockedUserIds]);

  const followingIds = useMemo(
    () => new Set(follows.filter((f) => f.followerId === currentUserId).map((f) => f.followingId)),
    [follows, currentUserId]
  );

  const acceptedConnectionIds = useMemo(() => {
    const set = new Set<string>();
    if (!currentUserId) return set;
    connections.forEach((c) => {
      if (c.status === 'accepted') {
        if (c.senderId === currentUserId) set.add(c.receiverId);
        if (c.receiverId === currentUserId) set.add(c.senderId);
      }
    });
    return set;
  }, [connections, currentUserId]);

  const acceptedConnectionMembers = useMemo(
    () => members.filter((m) => acceptedConnectionIds.has(m.id) && !blockedUserIds.has(m.id)),
    [members, acceptedConnectionIds, blockedUserIds]
  );

  const connectionStatusMap = useMemo(() => {
    const map = new Map<string, 'accepted' | 'pending_out' | 'pending_in'>();
    if (!currentUserId) return map;
    connections.forEach((c) => {
      if (c.status === 'accepted') {
        const other = c.senderId === currentUserId ? c.receiverId : c.receiverId === currentUserId ? c.senderId : null;
        if (other) map.set(other, 'accepted');
      } else if (c.status === 'pending') {
        if (c.senderId === currentUserId) map.set(c.receiverId, 'pending_out');
        if (c.receiverId === currentUserId) map.set(c.senderId, 'pending_in');
      }
    });
    return map;
  }, [connections, currentUserId]);

  const myBookmarkedPostIds = useMemo(
    () => new Set(bookmarkDocs.filter((b) => b.userId === currentUserId).map((b) => b.postId)),
    [bookmarkDocs, currentUserId]
  );

  const myNotifications = useMemo(
    () => notifications.filter((n) => n.recipientId === currentUserId),
    [notifications, currentUserId]
  );

  const unreadNotifCount = useMemo(() => myNotifications.filter((n) => !n.read).length, [myNotifications]);

  const unreadMessagesCount = useMemo(() => {
    if (!currentUserId) return 0;
    return conversations.reduce((sum, c) => sum + (c.unreadByUserId?.[currentUserId] || 0), 0);
  }, [conversations, currentUserId]);

  const activePromotions = useMemo(() => {
    const now = Date.now();
    return promotions.filter(
      (p) =>
        p.status === 'active' &&
        p.paymentStatus === 'verified' &&
        (!p.expiresAt || new Date(p.expiresAt).getTime() > now)
    );
  }, [promotions]);

  const topPeoplePreview = useMemo(
    () => computeTopPeopleLeaderboard(ratings, members, 'all', 'all'),
    [ratings, members]
  );

  // Enrich categories with live post counts
  const categoriesWithCounts = useMemo(() => {
    const countMap = new Map<string, number>();
    posts
      .filter((p) => p.status === 'approved')
      .forEach((p) => {
        countMap.set(p.category, (countMap.get(p.category) || 0) + 1);
      });
    return categories.map((c) => ({ ...c, postsCount: countMap.get(c.name) || 0 }));
  }, [categories, posts]);

  // Helper: Emit in-app notification without duplicating identical recent notifications
  const pushNotification = useCallback(
    (payload: Omit<CommunityNotification, 'id' | 'read' | 'createdAt'>) => {
      if (!payload.recipientId || payload.recipientId === payload.actorId) return;
      const notif: CommunityNotification = {
        ...payload,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => {
        const next = [notif, ...prev].slice(0, 200);
        cacheCollectionLocally('notifications', next);
        return next;
      });
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.NOTIFICATIONS, notif);
      }
    },
    [canPersistCloud]
  );

  const appendAuditLog = useCallback(
    (entry: Omit<ModerationAuditLog, 'id' | 'moderatorId' | 'moderatorName' | 'timestamp'>) => {
      const log: ModerationAuditLog = {
        ...entry,
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        moderatorId: currentUserId || 'admin',
        moderatorName: userSettings.displayName,
        timestamp: new Date().toISOString(),
      };
      setAuditLogs((prev) => {
        const next = [log, ...prev];
        cacheCollectionLocally('audit_logs', next);
        return next;
      });
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.MODERATION_LOGS, log);
      }
    },
    [currentUserId, userSettings.displayName, canPersistCloud]
  );

  const trackEvent = useCallback(
    (event: Omit<CommunityAnalyticsEvent, 'id' | 'timestamp'>) => {
      if (!canPersistCloud) return;
      void recordAnalyticsEvent(event).then((full) => {
        setAnalyticsEvents((prev) => {
          const next = [full, ...prev].slice(0, 500);
          cacheCollectionLocally('analytics', next);
          return next;
        });
      });
    },
    [canPersistCloud]
  );

  // ============================================================================
  // FEED COMPUTATION (FOR YOU, TRENDING, LATEST + CATEGORY & SEARCH FILTERS)
  // ============================================================================

  const interactedCategories = useMemo(() => {
    const set = new Set<string>();
    if (!currentUserId) return set;
    posts.forEach((p) => {
      if (p.userReactions?.[currentUserId] || myBookmarkedPostIds.has(p.id)) {
        set.add(p.category.toLowerCase());
      }
    });
    return set;
  }, [posts, currentUserId, myBookmarkedPostIds]);

  // Debounced search analytics event
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3 || !canPersistCloud || !currentUserId) return;
    const t = setTimeout(() => {
      trackEvent({
        eventType: 'search_performed',
        userId: currentUserId,
        targetId: trimmed.toLowerCase().slice(0, 80),
      });
    }, 900);
    return () => clearTimeout(t);
  }, [searchQuery, canPersistCloud, currentUserId, trackEvent]);

  const opportunityTitleLookup = useMemo(() => {
    const jobMap = new Map<string, string>();
    liveJobs.forEach((j) => jobMap.set(j.id, `${j.title} ${j.companyName}`.toLowerCase()));
    const eventMap = new Map<string, string>();
    liveEvents.forEach((e) => eventMap.set(e.id, `${e.title} ${e.organizerName || e.host || ''}`.toLowerCase()));
    return { jobMap, eventMap };
  }, [liveJobs, liveEvents]);

  const postMatchesQuery = useCallback(
    (p: CommunityPost, q: string) => {
      if (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q) ||
        p.author.username.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q)) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        (p.poll?.options.some((o) => o.text.toLowerCase().includes(q)) ?? false)
      ) {
        return true;
      }
      return (p.attachments || []).some((att) => {
        const text =
          att.sourceModule === 'fog-jobs'
            ? opportunityTitleLookup.jobMap.get(att.sourceEntityId)
            : opportunityTitleLookup.eventMap.get(att.sourceEntityId);
        return Boolean(text && text.includes(q));
      });
    },
    [opportunityTitleLookup]
  );

  const feedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleApproved = posts.filter((p) => {
      if (p.status !== 'approved') return false;
      if (blockedUserIds.has(p.authorId)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (feedTypeFilter !== 'all' && p.type !== feedTypeFilter) return false;
      if (activeFeedTab === 'network') {
        if (!acceptedConnectionIds.has(p.authorId)) {
          return false;
        }
      } else if (activeFeedTab === 'following') {
        if (!followingIds.has(p.authorId)) {
          return false;
        }
      } else if (activeFeedTab === 'discussions') {
        if (p.type !== 'discussion' && p.type !== 'question' && p.type !== 'knowledge_sharing' && p.type !== 'poll') {
          return false;
        }
      } else if (activeFeedTab === 'opportunities') {
        if (!p.attachments || p.attachments.length === 0) {
          return false;
        }
      }
      if (q && !postMatchesQuery(p, q)) {
        return false;
      }
      return true;
    });

    if (feedSortBy === 'recent' || activeFeedTab === 'latest') {
      return rankLatestPosts(visibleApproved);
    }
    if (feedSortBy === 'top' || activeFeedTab === 'trending') {
      return rankTrendingPosts(visibleApproved);
    }
    return rankForYouPosts(visibleApproved, {
      currentUserId,
      followingIds,
      connectionIds: acceptedConnectionIds,
      interests: userSettings.interests,
      interactedCategories,
    });
  }, [
    posts,
    blockedUserIds,
    selectedCategory,
    feedTypeFilter,
    searchQuery,
    activeFeedTab,
    feedSortBy,
    currentUserId,
    followingIds,
    acceptedConnectionIds,
    userSettings.interests,
    interactedCategories,
    postMatchesQuery,
  ]);

  const headerSearchAutocomplete = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedPosts = posts
      .filter((p) => p.status === 'approved' && postMatchesQuery(p, q))
      .slice(0, 3);
    const matchedJobs = liveJobs
      .filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.companyName.toLowerCase().includes(q) ||
          j.category.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          j.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 3);
    const matchedEvents = liveEvents
      .filter(
        (ev) =>
          ev.status !== 'past' &&
          (ev.title.toLowerCase().includes(q) ||
            ev.category.toLowerCase().includes(q) ||
            (ev.organizerName || '').toLowerCase().includes(q) ||
            (ev.city || ev.location || '').toLowerCase().includes(q) ||
            ev.tags.some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, 3);
    const matchedMembers = members
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.username.toLowerCase().includes(q) ||
          m.headline.toLowerCase().includes(q)
      )
      .slice(0, 3);
    const matchedCategories = categoriesWithCounts
      .filter((c) => c.status === 'active' && c.name.toLowerCase().includes(q))
      .slice(0, 3);
    return { matchedPosts, matchedJobs, matchedEvents, matchedMembers, matchedCategories };
  }, [searchQuery, posts, liveJobs, liveEvents, members, categoriesWithCounts, postMatchesQuery]);

  const approvedPostsCount = useMemo(
    () => posts.filter((p) => p.status === 'approved').length,
    [posts]
  );
  const activeTopicsCount = useMemo(
    () => categoriesWithCounts.filter((c) => c.status === 'active').length,
    [categoriesWithCounts]
  );

  const myPosts = useMemo(
    () =>
      posts
        .filter((p) => p.authorId === currentUserId)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [posts, currentUserId]
  );

  const bookmarkedPosts = useMemo(
    () => posts.filter((p) => p.status === 'approved' && myBookmarkedPostIds.has(p.id)),
    [posts, myBookmarkedPostIds]
  );

  // ============================================================================
  // ACTION HANDLERS (REAL STATE + FIRESTORE PERSISTENCE)
  // ============================================================================

  const isLocalPreviewIdentity = isPreviewMode || !currentUser?.uid;
  const currentAuthorObj: CommunityAuthor = useMemo(() => {
    if (isLocalPreviewIdentity && isAdmin) {
      return {
        id: currentUserId || 'admin-fogsly',
        username: 'fogsly_admin',
        name: 'FOGSLY Admin',
        headline: 'Community Moderator',
        role: 'admin',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=FA&backgroundColor=081440&textColor=ffffff',
        verified: true,
        rank: 1,
        bio: 'Official FOGSLY moderation & governance team.',
        skills: ['Moderation', 'Community Safety'],
        interests: ['AI', 'Career', 'Startups'],
        connectionPrivacy: 'everyone',
        moderationStatus: 'active',
        isCurrentUser: true,
      };
    }
    const resolvedRank =
      typeof currentUserRank === 'number'
        ? currentUserRank
        : typeof currentUser?.rank === 'number'
          ? currentUser.rank
          : currentUserId && typeof userRankingsMap[currentUserId] === 'number'
            ? userRankingsMap[currentUserId]
            : undefined;
    return {
      id: currentUserId || 'guest',
      username: isLocalPreviewIdentity ? 'you' : userSettings.username,
      name: isLocalPreviewIdentity ? 'You' : userSettings.displayName,
      headline: isLocalPreviewIdentity ? 'Community member' : userSettings.headline,
      role: isAdmin ? 'admin' : 'user',
      avatar: isLocalPreviewIdentity
        ? 'https://api.dicebear.com/9.x/initials/svg?seed=Y&backgroundColor=081440&textColor=ffffff'
        : userSettings.avatar,
      verified: verifiedMembership.active || isAdmin,
      rank: resolvedRank,
      bio: userSettings.bio,
      skills: userSettings.skills,
      interests: userSettings.interests,
      connectionPrivacy: userSettings.connectionPrivacy,
      moderationStatus: userSettings.moderationStatus,
      isCurrentUser: true,
    };
  }, [
    currentUserId,
    currentUser?.rank,
    currentUserRank,
    userRankingsMap,
    isLocalPreviewIdentity,
    userSettings,
    isAdmin,
    verifiedMembership.active,
  ]);

  const resolvedProfileModalMember = useMemo(() => {
    if (!profileModalMember) return null;
    if (typeof profileModalMember.rank === 'number') return profileModalMember;
    const liveRank =
      profileModalMember.id === currentAuthorObj.id && typeof currentAuthorObj.rank === 'number'
        ? currentAuthorObj.rank
        : typeof userRankingsMap[profileModalMember.id] === 'number'
          ? userRankingsMap[profileModalMember.id]
          : members.find((m) => m.id === profileModalMember.id)?.rank;
    return typeof liveRank === 'number'
      ? { ...profileModalMember, rank: liveRank }
      : profileModalMember;
  }, [profileModalMember, currentAuthorObj.id, currentAuthorObj.rank, userRankingsMap, members]);

  const handleCreateOrEditPost = async (payload: {
    id?: string;
    type: CommunityPostType;
    title: string;
    content: string;
    category: string;
    keywords: string[];
    tags: string[];
    mentions: CommunityMention[];
    media: CommunityMediaItem[];
    attachments: CommunityOpportunityAttachment[];
    poll?: CommunityPoll;
    asDraft: boolean;
    isOfficialAnnouncement?: boolean;
  }) => {
    if (!requireAuth('publish posts')) return;
    if (userSettings.moderationStatus === 'restricted') {
      toast.error('Posting is temporarily restricted on your account.');
      return;
    }

    const now = new Date().toISOString();
    const existing = payload.id ? posts.find((p) => p.id === payload.id) : null;

    // Rule: All user-created posts (and material edits to approved posts) enter Pending Review.
    // Only staff Official Announcements publish immediately.
    const nextStatus = payload.asDraft
      ? 'draft'
      : payload.isOfficialAnnouncement && isAdmin
      ? 'approved'
      : 'pending';

    const resolvedPoll = payload.poll ?? (payload.type === 'poll' ? existing?.poll : undefined);

    const existingWithoutPoll = existing
      ? (() => {
          const { poll: _droppedPoll, ...rest } = existing;
          return rest;
        })()
      : null;

    const postObj: CommunityPost = existingWithoutPoll && existing
      ? {
          ...existingWithoutPoll,
          type: payload.type,
          title: payload.title,
          content: payload.content,
          category: payload.category,
          keywords: payload.keywords,
          tags: payload.tags,
          mentions: payload.mentions,
          media: payload.media,
          attachments: payload.attachments,
          ...(resolvedPoll ? { poll: resolvedPoll } : {}),
          status: nextStatus,
          isEdited: true,
          updatedAt: now,
          rejectionReason: nextStatus === 'pending' ? undefined : existing.rejectionReason,
          moderatorNote: nextStatus === 'pending' ? undefined : existing.moderatorNote,
        }
      : {
          id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authorId: currentUserId!,
          author: currentAuthorObj,
          type: payload.type,
          title: payload.title,
          content: payload.content,
          category: payload.category,
          keywords: payload.keywords,
          tags: payload.tags,
          mentions: payload.mentions,
          media: payload.media,
          attachments: payload.attachments,
          ...(resolvedPoll ? { poll: resolvedPoll } : {}),
          status: nextStatus,
          isOfficialAnnouncement: Boolean(payload.isOfficialAnnouncement && isAdmin),
          isPinned: Boolean(payload.isOfficialAnnouncement && isAdmin),
          createdAt: now,
          updatedAt: now,
          publishedAt: nextStatus === 'approved' ? now : undefined,
          viewsCount: 1,
          sharesCount: 0,
          bookmarksCount: 0,
          commentsCount: 0,
          reactionCounts: { like: 0, love: 0, celebrate: 0, helpful: 0, interesting: 0 },
          userReactions: {},
          reportsCount: 0,
        };

    setPosts((prev) => {
      const next = existing ? prev.map((p) => (p.id === postObj.id ? postObj : p)) : [postObj, ...prev];
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      await saveCommunityDocument(COLLECTIONS.POSTS, postObj);
    }

    // Notify mentioned users when approved or when created
    if (nextStatus === 'approved') {
      payload.mentions.forEach((m) => {
        pushNotification({
          recipientId: m.userId,
          actorId: currentUserId,
          actorName: currentAuthorObj.name,
          actorAvatar: currentAuthorObj.avatar,
          type: 'mention',
          title: `${currentAuthorObj.name} mentioned you`,
          message: payload.title || payload.content.slice(0, 90),
          targetPostId: postObj.id,
        });
      });
    }

    trackEvent({
      eventType: 'post_created',
      userId: currentUserId!,
      targetId: postObj.id,
      category: postObj.category,
    });

    if (payload.asDraft) {
      toast.success('Draft saved privately under My Posts -> Drafts.');
      setMyPostsInitialTab('draft');
      setActiveSection('my-posts');
    } else if (nextStatus === 'approved') {
      toast.success('Official announcement published live.');
      setActiveSection('feed');
    } else {
      toast.success('Post submitted for moderation review! Switch to Admin Account to review & approve.');
      setMyPostsInitialTab('pending');
      setActiveSection('my-posts');
    }
    setEditingPost(null);
    setComposerAutoPhoto(false);
    setComposerInitialPicker('none');
    setComposerInitialType('discussion');
    setComposerInitialAttachments(undefined);
    setComposerInitialTitle(undefined);
  };

  const handleDeletePost = (postId: string) => {
    if (!requireAuth('delete posts')) return;
    setPosts((prev) => {
      const next = prev.filter((p) => p.id !== postId);
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void deleteCommunityDocument(COLLECTIONS.POSTS, postId);
    }
    toast.success('Post deleted.');
  };

  const handleReact = (postId: string, reaction: ReactionType) => {
    if (!requireAuth('react to posts')) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const prevReaction = target.userReactions?.[currentUserId!];
    const nextCounts = { ...target.reactionCounts };
    const nextUserReactions = { ...(target.userReactions || {}) };

    if (prevReaction === reaction) {
      // Remove reaction
      nextCounts[reaction] = Math.max(0, (nextCounts[reaction] || 0) - 1);
      delete nextUserReactions[currentUserId!];
    } else {
      if (prevReaction) {
        nextCounts[prevReaction] = Math.max(0, (nextCounts[prevReaction] || 0) - 1);
      }
      nextCounts[reaction] = (nextCounts[reaction] || 0) + 1;
      nextUserReactions[currentUserId!] = reaction;
    }

    const updated: CommunityPost = {
      ...target,
      reactionCounts: nextCounts,
      userReactions: nextUserReactions,
    };

    setPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? updated : p));
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, updated);
    }

    if (prevReaction !== reaction) {
      trackEvent({ eventType: 'reaction_added', userId: currentUserId!, targetId: postId, category: target.category });
      pushNotification({
        recipientId: target.authorId,
        actorId: currentUserId,
        actorName: currentAuthorObj.name,
        actorAvatar: currentAuthorObj.avatar,
        type: 'reaction',
        title: `${currentAuthorObj.name} reacted (${reaction})`,
        message: target.title || target.content.slice(0, 80),
        targetPostId: postId,
      });
    }
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    if (!requireAuth('vote on polls')) return;
    const post = posts.find((p) => p.id === postId);
    if (!post?.poll) return;
    if (post.poll.closesAt && new Date(post.poll.closesAt).getTime() <= Date.now()) {
      toast.error('This poll has already closed.');
      return;
    }

    const uid = currentUserId!;
    const allowMultiple = Boolean(post.poll.allowMultiple);
    const nextOptions = post.poll.options.map((opt) => {
      const voters = Array.isArray(opt.voterIds) ? opt.voterIds : [];
      const hasVotedThis = voters.includes(uid);
      if (opt.id === optionId) {
        if (hasVotedThis) {
          return {
            ...opt,
            voterIds: voters.filter((id) => id !== uid),
            votesCount: Math.max(0, (opt.votesCount || 0) - 1),
          };
        }
        return {
          ...opt,
          voterIds: [...voters, uid],
          votesCount: (opt.votesCount || 0) + 1,
        };
      }
      if (!allowMultiple && hasVotedThis) {
        return {
          ...opt,
          voterIds: voters.filter((id) => id !== uid),
          votesCount: Math.max(0, (opt.votesCount || 0) - 1),
        };
      }
      return opt;
    });

    const totalVotes = nextOptions.reduce((sum, o) => sum + (o.votesCount || 0), 0);
    const updatedPost: CommunityPost = {
      ...post,
      poll: {
        ...post.poll,
        options: nextOptions,
        totalVotes,
      },
    };

    setPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? updatedPost : p));
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, updatedPost);
    }
    trackEvent({
      eventType: 'poll_voted',
      userId: uid,
      targetId: postId,
      category: post.category,
    });
  };

  const handleAcceptAnswer = (postId: string, commentId: string) => {
    if (!requireAuth('accept answers')) return;
    const post = posts.find((p) => p.id === postId);
    if (!post || post.type !== 'question' || post.authorId !== currentUserId) return;

    const isUnselecting = post.acceptedCommentId === commentId;
    const nextAcceptedId = isUnselecting ? null : commentId;
    const updatedPost: CommunityPost = {
      ...post,
      acceptedCommentId: nextAcceptedId,
    };

    setPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? updatedPost : p));
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, updatedPost);
    }

    if (!isUnselecting) {
      const answerCmt = comments.find((c) => c.id === commentId);
      if (answerCmt && answerCmt.authorId !== currentUserId) {
        pushNotification({
          recipientId: answerCmt.authorId,
          actorId: currentUserId,
          actorName: currentAuthorObj.name,
          actorAvatar: currentAuthorObj.avatar,
          type: 'accepted_answer',
          title: `${currentAuthorObj.name} marked your answer as Accepted`,
          message: post.title || post.content.slice(0, 80),
          targetPostId: postId,
        });
      }
      toast.success('Answer marked as Accepted.');
    } else {
      toast.success('Accepted answer cleared.');
    }
  };

  const handleAddComment = (
    postId: string,
    content: string,
    parentCommentId: string | null,
    mentions: CommunityMention[]
  ) => {
    if (!requireAuth('comment')) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const newComment: CommunityComment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      postId,
      parentCommentId,
      authorId: currentUserId!,
      author: currentAuthorObj,
      content,
      mentions,
      createdAt: new Date().toISOString(),
      likesCount: 0,
      likedByUserIds: [],
    };

    setComments((prev) => {
      const next = [...prev, newComment];
      cacheCollectionLocally('comments', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.COMMENTS, newComment);
    }

    const updatedPost: CommunityPost = { ...post, commentsCount: post.commentsCount + 1 };
    setPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? updatedPost : p));
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, updatedPost);
    }

    trackEvent({ eventType: 'comment_added', userId: currentUserId!, targetId: postId, category: post.category });

    if (parentCommentId) {
      const parentCmt = comments.find((c) => c.id === parentCommentId);
      if (parentCmt) {
        pushNotification({
          recipientId: parentCmt.authorId,
          actorId: currentUserId,
          actorName: currentAuthorObj.name,
          actorAvatar: currentAuthorObj.avatar,
          type: 'reply',
          title: `${currentAuthorObj.name} replied to your comment`,
          message: content.slice(0, 90),
          targetPostId: postId,
        });
      }
    } else {
      pushNotification({
        recipientId: post.authorId,
        actorId: currentUserId,
        actorName: currentAuthorObj.name,
        actorAvatar: currentAuthorObj.avatar,
        type: 'comment',
        title: `${currentAuthorObj.name} commented on your post`,
        message: content.slice(0, 90),
        targetPostId: postId,
      });
    }

    mentions.forEach((m) => {
      pushNotification({
        recipientId: m.userId,
        actorId: currentUserId,
        actorName: currentAuthorObj.name,
        actorAvatar: currentAuthorObj.avatar,
        type: 'mention',
        title: `${currentAuthorObj.name} mentioned you in a discussion`,
        message: content.slice(0, 90),
        targetPostId: postId,
      });
    });
  };

  const handleEditComment = (commentId: string, newContent: string) => {
    const existing = comments.find((c) => c.id === commentId);
    if (!existing || existing.authorId !== currentUserId) return;
    const updated: CommunityComment = {
      ...existing,
      content: newContent,
      isEdited: true,
      updatedAt: new Date().toISOString(),
    };
    setComments((prev) => {
      const next = prev.map((c) => (c.id === commentId ? updated : c));
      cacheCollectionLocally('comments', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.COMMENTS, updated);
    }
    toast.success('Comment updated.');
  };

  const handleDeleteComment = (commentId: string, postId: string) => {
    const existing = comments.find((c) => c.id === commentId);
    if (!existing || existing.authorId !== currentUserId) return;
    const softDeleted: CommunityComment = { ...existing, isDeleted: true };
    setComments((prev) => {
      const next = prev.map((c) => (c.id === commentId ? softDeleted : c));
      cacheCollectionLocally('comments', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.COMMENTS, softDeleted);
    }

    const post = posts.find((p) => p.id === postId);
    if (post) {
      const updatedPost = { ...post, commentsCount: Math.max(0, post.commentsCount - 1) };
      setPosts((prev) => prev.map((p) => (p.id === postId ? updatedPost : p)));
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.POSTS, updatedPost);
      }
    }
    toast.success('Comment deleted.');
  };

  const handleLikeComment = (commentId: string) => {
    if (!requireAuth('like comments')) return;
    const existing = comments.find((c) => c.id === commentId);
    if (!existing) return;
    const hasLiked = existing.likedByUserIds?.includes(currentUserId!);
    const nextIds = hasLiked
      ? existing.likedByUserIds.filter((id) => id !== currentUserId)
      : [...(existing.likedByUserIds || []), currentUserId!];
    const updated: CommunityComment = {
      ...existing,
      likedByUserIds: nextIds,
      likesCount: nextIds.length,
    };
    setComments((prev) => {
      const next = prev.map((c) => (c.id === commentId ? updated : c));
      cacheCollectionLocally('comments', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.COMMENTS, updated);
    }
  };

  const handleToggleBookmark = (postId: string) => {
    if (!requireAuth('bookmark posts')) return;
    const docId = `${currentUserId}_${postId}`;
    const exists = bookmarkDocs.some((b) => b.id === docId);
    const post = posts.find((p) => p.id === postId);

    if (exists) {
      setBookmarkDocs((prev) => {
        const next = prev.filter((b) => b.id !== docId);
        cacheCollectionLocally('bookmarks', next);
        return next;
      });
      if (canPersistCloud) {
        void deleteCommunityDocument(COLLECTIONS.BOOKMARKS, docId);
      }
      if (post) {
        const up = { ...post, bookmarksCount: Math.max(0, (post.bookmarksCount || 0) - 1) };
        setPosts((prev) => prev.map((p) => (p.id === postId ? up : p)));
        if (canPersistCloud) {
          void saveCommunityDocument(COLLECTIONS.POSTS, up);
        }
      }
      toast.success('Removed from bookmarks.');
    } else {
      const rec = { id: docId, userId: currentUserId!, postId, createdAt: new Date().toISOString() };
      setBookmarkDocs((prev) => {
        const next = [rec, ...prev];
        cacheCollectionLocally('bookmarks', next);
        return next;
      });
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.BOOKMARKS, rec);
      }
      if (post) {
        const up = { ...post, bookmarksCount: (post.bookmarksCount || 0) + 1 };
        setPosts((prev) => prev.map((p) => (p.id === postId ? up : p)));
        if (canPersistCloud) {
          void saveCommunityDocument(COLLECTIONS.POSTS, up);
        }
      }
      trackEvent({ eventType: 'post_bookmarked', userId: currentUserId!, targetId: postId });
      toast.success('Saved privately to Bookmarks.');
    }
  };

  const handleCopyLink = (post: CommunityPost) => {
    const url = `${window.location.origin}/#community?post=${post.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    const up = { ...post, sharesCount: (post.sharesCount || 0) + 1 };
    setPosts((prev) => prev.map((p) => (p.id === post.id ? up : p)));
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, up);
    }
    if (currentUserId) {
      trackEvent({ eventType: 'post_shared', userId: currentUserId, targetId: post.id });
    }
    toast.success('Post link copied to clipboard.');
  };

  // Follow / Unfollow (One-way)
  const handleToggleFollow = (targetUserId: string) => {
    if (!requireAuth('follow members')) return;
    if (targetUserId === currentUserId) return;
    const followId = `${currentUserId}_${targetUserId}`;
    const exists = follows.some((f) => f.id === followId);

    if (exists) {
      setFollows((prev) => {
        const next = prev.filter((f) => f.id !== followId);
        cacheCollectionLocally('follows', next);
        return next;
      });
      if (canPersistCloud) {
        void deleteCommunityDocument(COLLECTIONS.FOLLOWS, followId);
      }
      toast.success('Unfollowed member.');
    } else {
      const rec: CommunityFollow = {
        id: followId,
        followerId: currentUserId!,
        followingId: targetUserId,
        createdAt: new Date().toISOString(),
      };
      setFollows((prev) => {
        const next = [rec, ...prev];
        cacheCollectionLocally('follows', next);
        return next;
      });
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.FOLLOWS, rec);
      }
      pushNotification({
        recipientId: targetUserId,
        actorId: currentUserId,
        actorName: currentAuthorObj.name,
        actorAvatar: currentAuthorObj.avatar,
        type: 'new_follower',
        title: `${currentAuthorObj.name} started following you`,
        message: 'View their Community profile.',
        targetUserId: currentUserId,
      });
      toast.success('Now following member.');
    }
  };

  // Connection Privacy Enforcement
  const canSendConnectionTo = useCallback(
    (target: CommunityAuthor): { allowed: boolean; reason?: string } => {
      if (!currentUserId || target.id === currentUserId) {
        return { allowed: false, reason: 'Sign in required' };
      }
      if (blockedUserIds.has(target.id)) {
        return { allowed: false, reason: 'Blocked user' };
      }
      const privacy = target.connectionPrivacy || 'everyone';
      if (privacy === 'nobody') {
        return { allowed: false, reason: 'Member disabled connection requests' };
      }
      if (privacy === 'mutual') {
        const targetConnections = new Set<string>();
        connections.forEach((c) => {
          if (c.status === 'accepted') {
            if (c.senderId === target.id) targetConnections.add(c.receiverId);
            if (c.receiverId === target.id) targetConnections.add(c.senderId);
          }
        });
        let hasMutual = false;
        acceptedConnectionIds.forEach((id) => {
          if (targetConnections.has(id)) hasMutual = true;
        });
        if (!hasMutual) {
          return { allowed: false, reason: 'Mutual connection required' };
        }
      }
      return { allowed: true };
    },
    [currentUserId, blockedUserIds, connections, acceptedConnectionIds]
  );

  // Connections (Mutual)
  const handleSendConnectionRequest = (targetUserId: string) => {
    if (!requireAuth('send connection requests')) return;
    const target = members.find((m) => m.id === targetUserId);
    if (!target) return;
    const check = canSendConnectionTo(target);
    if (!check.allowed) {
      toast.error(check.reason || 'Cannot send connection request.');
      return;
    }

    const exists = connections.some(
      (c) =>
        (c.status === 'pending' || c.status === 'accepted') &&
        ((c.senderId === currentUserId && c.receiverId === targetUserId) ||
          (c.senderId === targetUserId && c.receiverId === currentUserId))
    );
    if (exists) {
      toast('Connection request already exists.');
      return;
    }

    const now = new Date().toISOString();
    const rec: CommunityConnectionRecord = {
      id: `conn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUserId!,
      receiverId: targetUserId,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    setConnections((prev) => {
      const next = [rec, ...prev];
      cacheCollectionLocally('connections', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.CONNECTIONS, rec);
    }

    pushNotification({
      recipientId: targetUserId,
      actorId: currentUserId,
      actorName: currentAuthorObj.name,
      actorAvatar: currentAuthorObj.avatar,
      type: 'connection_request',
      title: `${currentAuthorObj.name} sent a connection request`,
      message: 'Accept or decline in Connections.',
      targetUserId: currentUserId,
    });
    toast.success(`Connection request sent to ${target.name}.`);
  };

  const handleUpdateConnection = (connectionId: string, status: CommunityConnectionRecord['status']) => {
    const rec = connections.find((c) => c.id === connectionId);
    if (!rec) return;
    const updated: CommunityConnectionRecord = {
      ...rec,
      status,
      updatedAt: new Date().toISOString(),
    };
    setConnections((prev) => {
      const next = prev.map((c) => (c.id === connectionId ? updated : c));
      cacheCollectionLocally('connections', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.CONNECTIONS, updated);
    }

    if (status === 'accepted') {
      pushNotification({
        recipientId: rec.senderId,
        actorId: currentUserId,
        actorName: currentAuthorObj.name,
        actorAvatar: currentAuthorObj.avatar,
        type: 'connection_accepted',
        title: `${currentAuthorObj.name} accepted your connection`,
        message: 'You can now exchange 1-to-1 private messages.',
        targetUserId: currentUserId,
      });
      toast.success('Connection accepted! Private messaging unlocked.');
    } else if (status === 'declined') {
      toast.success('Connection request declined.');
    } else if (status === 'cancelled') {
      toast.success('Connection updated.');
    }
  };

  // Messaging (Strictly Accepted Connections Only)
  const handleSendMessage = (otherUserId: string, text: string, sharedPostId?: string) => {
    if (!requireAuth('send private messages')) return;
    if (!acceptedConnectionIds.has(otherUserId)) {
      toast.error('Private messaging is only available for accepted connections.');
      return;
    }
    if (blockedUserIds.has(otherUserId)) {
      toast.error('Unblock this user before sending messages.');
      return;
    }

    const convId = getConversationId(currentUserId!, otherUserId);
    const now = new Date().toISOString();

    const msg: CommunityMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId: convId,
      senderId: currentUserId!,
      receiverId: otherUserId,
      text,
      sharedPostId,
      readAt: null,
      createdAt: now,
    };

    setMessages((prev) => {
      const next = [...prev, msg];
      cacheCollectionLocally('messages', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.MESSAGES, msg);
    }

    const existingConv = conversations.find((c) => c.id === convId);
    const updatedConv: CommunityConversation = {
      id: convId,
      participantIds: [currentUserId!, otherUserId].sort() as [string, string],
      lastMessageText: text || 'Shared a Community post',
      lastMessageAt: now,
      lastSenderId: currentUserId!,
      unreadByUserId: {
        ...(existingConv?.unreadByUserId || {}),
        [currentUserId!]: 0,
        [otherUserId]: ((existingConv?.unreadByUserId?.[otherUserId] || 0) + 1),
      },
      createdAt: existingConv?.createdAt || now,
    };

    setConversations((prev) => {
      const next = existingConv
        ? prev.map((c) => (c.id === convId ? updatedConv : c))
        : [updatedConv, ...prev];
      cacheCollectionLocally('conversations', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.CONVERSATIONS, updatedConv);
    }

    pushNotification({
      recipientId: otherUserId,
      actorId: currentUserId,
      actorName: currentAuthorObj.name,
      actorAvatar: currentAuthorObj.avatar,
      type: 'private_message',
      title: `New message from ${currentAuthorObj.name}`,
      message: text || 'Shared a Community post with you.',
      targetConversationId: convId,
    });
  };

  const handleOpenConversation = (otherUserId: string) => {
    if (!requireAuth('message connections')) return;
    if (!acceptedConnectionIds.has(otherUserId)) {
      toast.error('You can only message accepted connections.');
      return;
    }
    const convId = getConversationId(currentUserId!, otherUserId);
    setActiveConversationId(convId);
    setActiveSection('messages');

    // Mark unread messages as read
    const conv = conversations.find((c) => c.id === convId);
    if (conv && (conv.unreadByUserId?.[currentUserId!] || 0) > 0) {
      const up: CommunityConversation = {
        ...conv,
        unreadByUserId: { ...conv.unreadByUserId, [currentUserId!]: 0 },
      };
      setConversations((prev) => prev.map((c) => (c.id === convId ? up : c)));
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.CONVERSATIONS, up);
      }
    }
  };

  const handleSharePostToConnections = (recipientIds: string[], postId: string, note: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    recipientIds.forEach((uid) => {
      handleSendMessage(uid, note || 'Thought you might find this FOGSLY Community post useful.', postId);
    });
    const up = { ...post, sharesCount: (post.sharesCount || 0) + recipientIds.length };
    setPosts((prev) => prev.map((p) => (p.id === postId ? up : p)));
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, up);
    }
    if (currentUserId) {
      trackEvent({ eventType: 'post_shared', userId: currentUserId, targetId: postId });
    }
    toast.success(`Shared post with ${recipientIds.length} ${recipientIds.length === 1 ? 'connection' : 'connections'}.`);
  };

  // Block / Unblock Enforcement
  const handleToggleBlock = (targetUserId: string) => {
    if (!requireAuth('manage blocked users')) return;
    const isCurrentlyBlocked = userSettings.blockedUserIds.includes(targetUserId);
    const nextBlocked = isCurrentlyBlocked
      ? userSettings.blockedUserIds.filter((id) => id !== targetUserId)
      : [...userSettings.blockedUserIds, targetUserId];
    const updatedSettings: CommunityUserSettings = {
      ...userSettings,
      blockedUserIds: nextBlocked,
      updatedAt: new Date().toISOString(),
    };
    handleSaveSettings(updatedSettings);

    if (!isCurrentlyBlocked) {
      // Also cancel any active connection with blocked user
      const activeConn = connections.find(
        (c) =>
          (c.status === 'accepted' || c.status === 'pending') &&
          ((c.senderId === currentUserId && c.receiverId === targetUserId) ||
            (c.senderId === targetUserId && c.receiverId === currentUserId))
      );
      if (activeConn) {
        handleUpdateConnection(activeConn.id, 'cancelled');
      }
      toast.success('User blocked. They can no longer message or connect with you.');
    } else {
      toast.success('User unblocked.');
    }
  };

  const handleSaveSettings = (updated: CommunityUserSettings) => {
    setUserSettings(updated);
    if (currentUserId) {
      try {
        localStorage.setItem(`fogsly_comm_profile_${currentUserId}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      if (canPersistCloud) {
        void saveCommunityDocument(COLLECTIONS.PROFILES, { id: currentUserId, ...updated });
      }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === currentUserId
            ? {
                ...m,
                name: updated.displayName,
                headline: updated.headline,
                bio: updated.bio,
                skills: updated.skills,
                interests: updated.interests,
                connectionPrivacy: updated.connectionPrivacy,
              }
            : m
        )
      );
    }
  };

  // Opportunity Ratings & Reviews
  const handleSubmitRating = (payload: {
    opportunity: ResolvedOpportunityPreview;
    stars: 1 | 2 | 3 | 4 | 5;
    reviewText: string;
    verifiedInteraction: boolean;
    interactionEvidence?: string;
  }) => {
    if (!requireAuth('rate opportunities')) return;
    const ratingId = `${payload.opportunity.entitySubtype}_${payload.opportunity.sourceEntityId}_${currentUserId}`;
    const existing = ratings.find((r) => r.id === ratingId);
    const now = new Date().toISOString();

    const record: OpportunityRating = existing
      ? {
          ...existing,
          stars: payload.stars,
          reviewText: payload.reviewText,
          verifiedInteraction: payload.verifiedInteraction,
          interactionEvidence: payload.interactionEvidence,
          editHistory: [
            ...(existing.editHistory || []),
            { stars: existing.stars, reviewText: existing.reviewText, editedAt: now },
          ],
          updatedAt: now,
        }
      : {
          id: ratingId,
          entityType: payload.opportunity.entitySubtype,
          sourceModule: payload.opportunity.sourceModule,
          entityId: payload.opportunity.sourceEntityId,
          entityTitle: payload.opportunity.title,
          entityCategory: payload.opportunity.category,
          providerId: payload.opportunity.providerId,
          providerName: payload.opportunity.providerName,
          providerAvatar: payload.opportunity.providerAvatar,
          reviewerId: currentUserId!,
          reviewerName: currentAuthorObj.name,
          reviewerAvatar: currentAuthorObj.avatar,
          stars: payload.stars,
          reviewText: payload.reviewText,
          verifiedInteraction: payload.verifiedInteraction,
          interactionEvidence: payload.interactionEvidence,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        };

    setRatings((prev) => {
      const next = existing ? prev.map((r) => (r.id === ratingId ? record : r)) : [record, ...prev];
      cacheCollectionLocally('ratings', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.RATINGS, record);
    }
    toast.success(existing ? 'Rating updated.' : 'Opportunity rating submitted.');
  };

  const handleDeleteRating = (ratingId: string) => {
    const existing = ratings.find((r) => r.id === ratingId);
    if (!existing || existing.reviewerId !== currentUserId) return;
    setRatings((prev) => {
      const next = prev.filter((r) => r.id !== ratingId);
      cacheCollectionLocally('ratings', next);
      return next;
    });
    if (canPersistCloud) {
      void deleteCommunityDocument(COLLECTIONS.RATINGS, ratingId);
    }
    toast.success('Rating deleted.');
  };

  // Reporting & Appeals
  const handleSubmitReport = (reason: ReportReason, explanation: string) => {
    if (!requireAuth('submit reports') || !reportTarget) return;
    const report: CommunityReport = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetType: reportTarget.targetType,
      targetId: reportTarget.targetId,
      targetPreview: reportTarget.targetPreview,
      targetOwnerId: reportTarget.targetOwnerId,
      reporterId: currentUserId!,
      reporterName: currentAuthorObj.name,
      reason,
      explanation,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => {
      const next = [report, ...prev];
      cacheCollectionLocally('reports', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.REPORTS, report);
    }
    toast.success('Report submitted to FOGSLY moderators for review.');
  };

  const handleAppealPost = (post: CommunityPost) => {
    if (!requireAuth('submit an appeal')) return;
    const appeal: CommunityAppeal = {
      id: `appeal-${Date.now()}`,
      userId: currentUserId!,
      userName: currentAuthorObj.name,
      targetType: 'post',
      targetId: post.id,
      reason: `Author requested moderation re-review for "${post.title || post.content.slice(0, 60)}"`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setAppeals((prev) => {
      const next = [appeal, ...prev];
      cacheCollectionLocally('appeals', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.APPEALS, appeal);
    }
    toast.success('Moderation appeal submitted.');
  };

  // Suggest Custom Category
  const handleSuggestCustomCategory = (name: string) => {
    if (!requireAuth('suggest categories')) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!slug || categories.some((c) => c.slug === slug || c.name.toLowerCase() === name.toLowerCase())) {
      toast.error('This category already exists or is pending review.');
      return;
    }
    const newCat: CommunityCategory = {
      id: `cat-${slug}-${Date.now()}`,
      name,
      slug,
      description: `Community-suggested category proposed by ${currentAuthorObj.name}`,
      isDefault: false,
      status: isAdmin ? 'active' : 'pending',
      requestedByUserId: currentUserId,
      requestedByName: currentAuthorObj.name,
      createdAt: new Date().toISOString(),
    };
    setCategories((prev) => {
      const next = [...prev, newCat];
      cacheCollectionLocally('categories', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.CATEGORIES, newCat);
    }
    toast.success(isAdmin ? `Category "${name}" created.` : `Category "${name}" submitted for admin review.`);
  };

  // Paid Event Promotion Submission
  const handleSubmitPromotion = (payload: {
    event: EventItem;
    pkg: PromotionPackage;
    campaignNote: string;
    paymentReference: string;
  }) => {
    if (!requireAuth('promote events')) return;
    const now = new Date().toISOString();
    const campaign: EventPromotionCampaign = {
      id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      eventId: payload.event.id,
      eventTitle: payload.event.title,
      eventDate: payload.event.startDate || `${payload.event.date || ''} ${payload.event.month || ''}`.trim(),
      eventLocation: payload.event.location || payload.event.city || payload.event.type,
      eventBanner: payload.event.bannerImage,
      organizerId: currentUserId!,
      organizerName: currentAuthorObj.name,
      packageId: payload.pkg.id,
      packageName: payload.pkg.name,
      placement: payload.pkg.placement,
      label: payload.pkg.label,
      durationDays: payload.pkg.durationDays,
      priceAmount: payload.pkg.priceAmount,
      currency: payload.pkg.currency,
      campaignNote: payload.campaignNote,
      paymentReference: payload.paymentReference || undefined,
      paymentStatus: payload.paymentReference ? 'pending_verification' : 'unpaid',
      status: 'pending_review',
      impressions: 0,
      uniqueViewerIds: [],
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };
    setPromotions((prev) => {
      const next = [campaign, ...prev];
      cacheCollectionLocally('promotions', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.PROMOTIONS, campaign);
    }
    toast.success('Event promotion submitted for review & payment verification.');
  };

  // Promotion Real Impressions & Clicks
  const handlePromotionImpression = useCallback(
    (promoId: string) => {
      setPromotions((prev) =>
        prev.map((p) => {
          if (p.id !== promoId) return p;
          const uid = currentUserId || 'guest';
          const uniqueViewerIds = p.uniqueViewerIds.includes(uid) ? p.uniqueViewerIds : [...p.uniqueViewerIds, uid];
          const up = { ...p, impressions: (p.impressions || 0) + 1, uniqueViewerIds };
          if (canPersistCloud) {
            void saveCommunityDocument(COLLECTIONS.PROMOTIONS, up);
          }
          return up;
        })
      );
      trackEvent({ eventType: 'promotion_impression', userId: currentUserId || 'guest', targetId: promoId });
    },
    [currentUserId, trackEvent, canPersistCloud]
  );

  const handlePromotionClick = (promo: EventPromotionCampaign) => {
    setPromotions((prev) =>
      prev.map((p) => {
        if (p.id !== promo.id) return p;
        const up = { ...p, clicks: (p.clicks || 0) + 1 };
        if (canPersistCloud) {
          void saveCommunityDocument(COLLECTIONS.PROMOTIONS, up);
        }
        return up;
      })
    );
    trackEvent({
      eventType: 'promotion_click',
      userId: currentUserId || 'guest',
      targetId: promo.id,
      sourceModule: 'events',
    });
    navigate('events');
  };

  // Source Attachment Navigation + Real Click Tracking
  const handleOpenAttachment = (preview: ResolvedOpportunityPreview) => {
    trackEvent({
      eventType: preview.sourceModule === 'fog-jobs' ? 'job_attachment_click' : 'event_attachment_click',
      userId: currentUserId || 'guest',
      targetId: preview.sourceEntityId,
      sourceModule: preview.sourceModule,
    });
    navigate(preview.sourceModule);
  };

  // ============================================================================
  // ADMIN MODERATION HANDLERS (PROTECTED BY isAdmin)
  // ============================================================================

  const handleModeratePost = (
    postId: string,
    decision: 'approved' | 'rejected' | 'changes_requested' | 'removed' | 'restored',
    reason: string
  ) => {
    if (!isAdmin) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const now = new Date().toISOString();
    const newStatus = decision === 'restored' ? 'approved' : decision;
    const updated: CommunityPost = {
      ...post,
      status: newStatus,
      reviewedBy: currentUserId,
      reviewedAt: now,
      publishedAt: newStatus === 'approved' ? post.publishedAt || now : post.publishedAt,
      rejectionReason: decision === 'rejected' ? reason : post.rejectionReason,
      moderatorNote: decision === 'changes_requested' ? reason : post.moderatorNote,
      updatedAt: now,
    };

    setPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? updated : p));
      cacheCollectionLocally('posts', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.POSTS, updated);
    }

    const actionMap: Record<typeof decision, ModerationAuditLog['action']> = {
      approved: 'approve_post',
      rejected: 'reject_post',
      changes_requested: 'request_changes',
      removed: 'remove_post',
      restored: 'restore_post',
    };
    appendAuditLog({
      action: actionMap[decision],
      targetType: 'post',
      targetId: postId,
      previousStatus: post.status,
      newStatus,
      reason,
    });

    const notifType =
      decision === 'approved' || decision === 'restored'
        ? 'post_approved'
        : decision === 'rejected'
        ? 'post_rejected'
        : 'post_changes_requested';

    pushNotification({
      recipientId: post.authorId,
      actorId: 'fogsly-moderation-team',
      actorName: 'FOGSLY Moderation',
      type: notifType,
      title:
        decision === 'approved'
          ? 'Your post was approved!'
          : decision === 'rejected'
          ? 'Your post was not approved'
          : decision === 'changes_requested'
          ? 'Changes requested on your post'
          : `Post moderation update (${decision})`,
      message: reason || post.title || post.content.slice(0, 80),
      targetPostId: postId,
    });
    toast.success(
      decision === 'approved'
        ? 'Post approved and published to the Community Feed!'
        : `Post marked as ${newStatus}.`
    );
  };

  const handleUpdateReportStatus = (reportId: string, status: ReportStatus, note: string) => {
    if (!isAdmin) return;
    const rep = reports.find((r) => r.id === reportId);
    if (!rep) return;
    const updated: CommunityReport = {
      ...rep,
      status,
      moderatorId: currentUserId,
      moderatorNote: note,
      resolvedAt: status === 'resolved' || status === 'dismissed' ? new Date().toISOString() : undefined,
    };
    setReports((prev) => {
      const next = prev.map((r) => (r.id === reportId ? updated : r));
      cacheCollectionLocally('reports', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.REPORTS, updated);
    }
    appendAuditLog({
      action: status === 'dismissed' ? 'dismiss_report' : status === 'escalated' ? 'escalate_report' : 'resolve_report',
      targetType: 'report',
      targetId: reportId,
      previousStatus: rep.status,
      newStatus: status,
      reason: note,
    });
    pushNotification({
      recipientId: rep.reporterId,
      actorId: currentUserId,
      type: 'moderation_outcome',
      title: 'Update on your Community report',
      message: `Report status updated to ${status.replace('_', ' ')}.`,
    });
    toast.success(`Report marked ${status.replace('_', ' ')}.`);
  };

  const handleResolveAppeal = (appealId: string, decision: 'approved' | 'rejected', note: string) => {
    if (!isAdmin) return;
    const ap = appeals.find((a) => a.id === appealId);
    if (!ap) return;
    const up: CommunityAppeal = { ...ap, status: decision, moderatorNote: note };
    setAppeals((prev) => {
      const next = prev.map((a) => (a.id === appealId ? up : a));
      cacheCollectionLocally('appeals', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.APPEALS, up);
    }
    if (decision === 'approved' && ap.targetType === 'post') {
      handleModeratePost(ap.targetId, 'approved', 'Approved upon appeal review');
    }
    toast.success(`Appeal ${decision}.`);
  };

  const handleModerateUser = (userId: string, status: UserModerationStatus, reason: string) => {
    if (!isAdmin) return;
    setMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, moderationStatus: status } : m)));
    appendAuditLog({
      action:
        status === 'warned'
          ? 'warn_user'
          : status === 'restricted'
          ? 'restrict_user'
          : status === 'suspended'
          ? 'suspend_user'
          : 'restore_user',
      targetType: 'user',
      targetId: userId,
      newStatus: status,
      reason,
    });
    pushNotification({
      recipientId: userId,
      actorId: currentUserId,
      type: 'moderation_outcome',
      title: `Account status update: ${status}`,
      message: reason,
    });
    toast.success(`Member moderation status set to ${status}.`);
  };

  const handleManageCategory = (action: {
    type: 'create' | 'rename' | 'disable' | 'enable' | 'approve' | 'merge';
    categoryId?: string;
    name?: string;
    description?: string;
    mergeTargetSlug?: string;
  }) => {
    if (!isAdmin) return;
    if (action.type === 'create' && action.name) {
      handleSuggestCustomCategory(action.name);
      return;
    }
    if (!action.categoryId) return;

    if (action.type === 'merge' && action.mergeTargetSlug) {
      const sourceCat = categories.find((c) => c.id === action.categoryId);
      const targetCat = categories.find((c) => c.slug === action.mergeTargetSlug);
      if (!sourceCat || !targetCat || sourceCat.id === targetCat.id) return;

      setCategories((prev) => {
        const next = prev.map((c) => {
          if (c.id !== sourceCat.id) return c;
          const updated: CommunityCategory = {
            ...c,
            status: 'merged',
            mergedIntoSlug: targetCat.slug,
          };
          if (canPersistCloud) {
            void saveCommunityDocument(COLLECTIONS.CATEGORIES, updated);
          }
          return updated;
        });
        cacheCollectionLocally('categories', next);
        return next;
      });

      // Reassign posts from merged category to target category
      setPosts((prev) => {
        const next = prev.map((p) => {
          if (p.category !== sourceCat.name) return p;
          const updatedPost = { ...p, category: targetCat.name };
          if (canPersistCloud) {
            void saveCommunityDocument(COLLECTIONS.POSTS, updatedPost);
          }
          return updatedPost;
        });
        cacheCollectionLocally('posts', next);
        return next;
      });

      appendAuditLog({
        action: 'manage_category',
        targetType: 'category',
        targetId: sourceCat.id,
        previousStatus: sourceCat.status,
        newStatus: 'merged',
        reason: `Merged "${sourceCat.name}" into "${targetCat.name}"`,
      });
      toast.success(`Merged "${sourceCat.name}" into "${targetCat.name}".`);
      return;
    }

    setCategories((prev) => {
      const next = prev.map((c) => {
        if (c.id !== action.categoryId) return c;
        let updated = { ...c };
        if (action.type === 'rename' && action.name) updated.name = action.name;
        if (action.type === 'disable') updated.status = 'disabled';
        if (action.type === 'enable' || action.type === 'approve') updated.status = 'active';
        if (canPersistCloud) {
          void saveCommunityDocument(COLLECTIONS.CATEGORIES, updated);
        }
        return updated;
      });
      cacheCollectionLocally('categories', next);
      return next;
    });
    appendAuditLog({
      action: 'manage_category',
      targetType: 'category',
      targetId: action.categoryId,
      reason: `Category action: ${action.type}`,
    });
    toast.success('Category updated.');
  };

  const handleRemoveRatingAdmin = (ratingId: string, reason: string) => {
    if (!isAdmin) return;
    const r = ratings.find((x) => x.id === ratingId);
    if (!r) return;
    const up: OpportunityRating = { ...r, status: 'removed', removalReason: reason, removedBy: currentUserId };
    setRatings((prev) => {
      const next = prev.map((x) => (x.id === ratingId ? up : x));
      cacheCollectionLocally('ratings', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.RATINGS, up);
    }
    appendAuditLog({
      action: 'remove_rating',
      targetType: 'rating',
      targetId: ratingId,
      previousStatus: r.status,
      newStatus: 'removed',
      reason,
    });
    toast.success('Rating removed and logged.');
  };

  const handlePublishAnnouncement = (title: string, content: string, category: string, pinned: boolean) => {
    if (!isAdmin) return;
    void handleCreateOrEditPost({
      type: 'announcement',
      title,
      content,
      category,
      keywords: ['official', 'announcement'],
      tags: ['fogsly-official'],
      mentions: [],
      media: [],
      attachments: [],
      asDraft: false,
      isOfficialAnnouncement: true,
    });
    if (!pinned) {
      // handled cleanly
    }
  };

  const handleSavePackage = (pkg: PromotionPackage) => {
    if (!isAdmin) return;
    setPromoPackages((prev) => {
      const exists = prev.some((p) => p.id === pkg.id);
      const next = exists ? prev.map((p) => (p.id === pkg.id ? pkg : p)) : [...prev, pkg];
      cacheCollectionLocally('promo_packages', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.PROMO_PACKAGES, pkg);
    }
    toast.success('Promotion package saved.');
  };

  const handleModeratePromotion = (
    promotionId: string,
    action: 'verify_payment' | 'approve' | 'reject' | 'refund',
    reason?: string
  ) => {
    if (!isAdmin) return;
    const camp = promotions.find((p) => p.id === promotionId);
    if (!camp) return;
    const now = new Date();
    let updated: EventPromotionCampaign = { ...camp, updatedAt: now.toISOString() };

    if (action === 'verify_payment') {
      updated.paymentStatus = 'verified';
      appendAuditLog({
        action: 'verify_payment',
        targetType: 'promotion',
        targetId: promotionId,
        previousStatus: camp.paymentStatus,
        newStatus: 'verified',
        reason: 'Payment verified by administrator',
      });
    } else if (action === 'approve') {
      if (camp.paymentStatus !== 'verified') {
        toast.error('Payment must be verified before activating a promotion.');
        return;
      }
      const expires = new Date(now.getTime() + camp.durationDays * 24 * 60 * 60 * 1000);
      updated.status = 'active';
      updated.startsAt = now.toISOString();
      updated.expiresAt = expires.toISOString();
      appendAuditLog({
        action: 'approve_promotion',
        targetType: 'promotion',
        targetId: promotionId,
        previousStatus: camp.status,
        newStatus: 'active',
        reason: 'Promotion approved and activated',
      });
    } else if (action === 'refund') {
      updated.paymentStatus = 'refunded';
      appendAuditLog({
        action: 'refund_promotion',
        targetType: 'promotion',
        targetId: promotionId,
        previousStatus: camp.paymentStatus,
        newStatus: 'refunded',
        reason: reason || 'Refund / FOGSLY credit issued for declined campaign',
      });
    } else {
      updated.status = 'rejected';
      updated.rejectionReason = reason || 'Promotion request declined';
      appendAuditLog({
        action: 'reject_promotion',
        targetType: 'promotion',
        targetId: promotionId,
        previousStatus: camp.status,
        newStatus: 'rejected',
        reason: updated.rejectionReason,
      });
    }

    setPromotions((prev) => {
      const next = prev.map((p) => (p.id === promotionId ? updated : p));
      cacheCollectionLocally('promotions', next);
      return next;
    });
    if (canPersistCloud) {
      void saveCommunityDocument(COLLECTIONS.PROMOTIONS, updated);
    }

    pushNotification({
      recipientId: camp.organizerId,
      actorId: currentUserId,
      type: 'promotion_update',
      title: `Event Promotion Update: ${camp.eventTitle}`,
      message:
        action === 'verify_payment'
          ? 'Your payment has been verified.'
          : action === 'approve'
          ? `Your ${camp.label} campaign is now live for ${camp.durationDays} days.`
          : action === 'refund'
          ? 'Your paid promotion refund / FOGSLY credit has been processed.'
          : updated.rejectionReason || 'Campaign was not approved.',
      targetPromotionId: camp.id,
    });
    toast.success('Promotion campaign updated.');
  };

  // Sign-In Quick Handler using existing FOGSLY authService
  const handleQuickSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = signInIdentifier.trim();
    if (!id) return;
    await signIn({ email: id, password: signInPassword || '123456' });
    setSignInModalOpen(false);
    setSignInIdentifier('');
    toast.success('Signed in to FOGSLY.');
  };

  // Helper to render PostCard consistently
  const renderPostCard = (post: CommunityPost, showStatusBanner = false, openCommentsInitially = false) => {
    const postAuthorLiveRank =
      typeof post.author.rank === 'number'
        ? post.author.rank
        : typeof userRankingsMap[post.author.id] === 'number'
          ? userRankingsMap[post.author.id]
          : post.author.id === currentAuthorObj.id
            ? currentAuthorObj.rank
            : undefined;
    const enrichedPost =
      typeof postAuthorLiveRank === 'number' && postAuthorLiveRank !== post.author.rank
        ? { ...post, author: { ...post.author, rank: postAuthorLiveRank } }
        : post;
    const postCommentsWithRanks = comments.map((c) => {
      if (c.postId !== post.id || typeof c.author.rank === 'number') return c;
      const liveRank =
        typeof userRankingsMap[c.author.id] === 'number'
          ? userRankingsMap[c.author.id]
          : c.author.id === currentAuthorObj.id
            ? currentAuthorObj.rank
            : undefined;
      return typeof liveRank === 'number'
        ? { ...c, author: { ...c.author, rank: liveRank } }
        : c;
    });
    return (
    <PostCard
      key={post.id}
      post={enrichedPost}
      comments={postCommentsWithRanks}
      allMembers={members}
      liveJobs={liveJobs}
      liveEvents={liveEvents}
      ratings={ratings}
      currentUserId={currentUserId}
      isBookmarked={myBookmarkedPostIds.has(post.id)}
      showStatusBanner={showStatusBanner}
      defaultCommentsOpen={openCommentsInitially || focusedPostId === post.id}
      onReact={handleReact}
      onAddComment={handleAddComment}
      onEditComment={handleEditComment}
      onDeleteComment={handleDeleteComment}
      onLikeComment={handleLikeComment}
      onToggleBookmark={handleToggleBookmark}
      onCopyLink={handleCopyLink}
      onShareWithConnection={(p) => {
        if (!requireAuth('share posts with connections')) return;
        setSharePost(p);
      }}
      onEditPost={(p) => {
        setComposerReturnSection(activeSection === 'create-post' ? 'feed' : activeSection);
        setEditingPost(p);
        setComposerAutoPhoto(false);
        setComposerInitialPicker('none');
        setActiveSection('create-post');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onDeletePost={handleDeletePost}
      onReportTarget={(target) => {
        if (!requireAuth('report content')) return;
        setReportTarget(target);
      }}
      onOpenProfile={(author) => setProfileModalMember(author)}
      onOpenAttachment={handleOpenAttachment}
      onRateAttachment={(preview) => setRatingOpportunity(preview)}
      onSelectTagOrCategory={(val, kind) => {
        setActiveSection('feed');
        if (kind === 'category') {
          setSelectedCategory(val);
        } else {
          setSearchQuery(val);
        }
      }}
      onAppealPost={handleAppealPost}
      onVotePoll={handleVotePoll}
      onAcceptAnswer={handleAcceptAnswer}
    />
    );
  };

  const openPostInFeed = (postId: string) => {
    setFocusedPostId(postId);
    setActiveSection('feed');
    setSelectedCategory('All');
    setSearchQuery('');
    setTimeout(() => {
      document.getElementById(`community-post-${postId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const openComposerWithOptions = (opts?: {
    type?: CommunityPostType;
    autoPhoto?: boolean;
    picker?: 'none' | 'fog-jobs' | 'events';
  }) => {
    if (!requireAuth('create a post')) return;
    setComposerReturnSection(activeSection === 'create-post' ? 'feed' : activeSection);
    setEditingPost(null);
    setComposerInitialType(opts?.type || 'discussion');
    setComposerAutoPhoto(Boolean(opts?.autoPhoto));
    setComposerInitialPicker(opts?.picker || 'none');
    setComposerInitialAttachments(undefined);
    setComposerInitialTitle(undefined);
    setActiveSection('create-post');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseComposerPage = () => {
    setEditingPost(null);
    setComposerAutoPhoto(false);
    setComposerInitialPicker('none');
    setComposerInitialType('discussion');
    setComposerInitialAttachments(undefined);
    setComposerInitialTitle(undefined);
    setActiveSection(composerReturnSection === 'create-post' ? 'feed' : composerReturnSection);
  };

  const pendingIncomingCount = connections.filter(
    (c) => c.status === 'pending' && c.receiverId === currentUserId
  ).length;
  const adminPendingPosts = posts.filter((p) => p.status === 'pending' || p.status === 'changes_requested').length;
  const adminOpenReports = reports.filter((r) => r.status === 'pending' || r.status === 'under_review' || r.status === 'escalated').length;

  const sidebarCounts = {
    myPosts: myPosts.length,
    publishedMyPosts: myPosts.filter((p) => p.status === 'approved').length,
    draftMyPosts: myPosts.filter((p) => p.status === 'draft').length,
    pendingMyPosts: myPosts.filter((p) => p.status === 'pending' || p.status === 'changes_requested').length,
    pendingConnectionRequests: pendingIncomingCount,
    unreadMessages: unreadMessagesCount,
    unreadNotifications: unreadNotifCount,
    bookmarks: myBookmarkedPostIds.size,
    adminPendingPosts,
    adminOpenReports,
  };

  const handleSwitchAccountRole = (nextRole?: 'member' | 'admin') => {
    const resolved = nextRole || (accountRoleOverride === 'admin' ? 'member' : 'admin');
    setAccountRoleOverride(resolved);
    try {
      localStorage.setItem('fogsly_comm_role_mode', resolved);
    } catch {
      // ignore
    }
    setUserMenuOpen(false);
    if (resolved === 'admin') {
      if (adminPendingPosts > 0) {
        setActiveSection('admin');
        toast.success(`Switched to Admin Account — ${adminPendingPosts} pending post(s) ready to review.`);
      } else {
        setActiveSection('admin');
        toast.success('Switched to Admin Account.');
      }
    } else {
      if (activeSection === 'admin') {
        setActiveSection('feed');
      }
      toast.success('Switched to Member Account.');
    }
  };

  const handleCommunityLogout = async () => {
    setUserMenuOpen(false);
    setAccountRoleOverride('member');
    try {
      localStorage.setItem('fogsly_comm_role_mode', 'member');
    } catch {
      // ignore
    }
    if (currentUser && onLogout) {
      await onLogout();
    } else {
      setActiveSection('feed');
      toast.success('Signed out of current Community session.');
    }
  };

  const handleSubmitVerificationRequest = (payload: {
    planId: 'blue-tick' | 'creator-pro' | 'verified-provider';
    planName: string;
    billingCycle: 'monthly' | 'annual';
    paymentReference: string;
    organizationOrHandle: string;
  }) => {
    const now = new Date().toISOString();
    const nextState: VerifiedMembershipState = {
      active: true,
      planId: payload.planId,
      planName: payload.planName,
      billingCycle: payload.billingCycle,
      status: 'active',
      paymentReference: payload.paymentReference,
      requestedAt: now,
      activatedAt: now,
    };
    setVerifiedMembership(nextState);
    try {
      localStorage.setItem('fogsly_comm_verified_plan', JSON.stringify(nextState));
    } catch {
      // ignore
    }
    toast.success(`${payload.planName} Blue Tick activated!`);
  };

  const topPromos = activePromotions.filter((p) => p.placement === 'community_top' || p.placement === 'feed_highlight');

  const headerAvatarInitial =
    isLocalPreviewIdentity ? (isAdmin ? 'F' : 'Y') : (currentAuthorObj.name || 'Y').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#070B14] pb-20 lg:pb-12 transition-colors">
      {/* Main 3-Column Responsive Workspace */}
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-3 sm:pt-4 space-y-4">
        {/* Integrated Community Search & Workspace Controls Bar */}
        <div className="relative bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl px-3 sm:px-4 py-2.5 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2.5">
            {/* Left: Mobile drawer trigger + Community Search */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open Community menu"
                className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div ref={headerSearchRef} className="hidden md:block relative flex-1 max-w-[520px]">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-community-search-input="true"
                    data-global-search-input="true"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setSearchFocused(false);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (activeSection !== 'feed') setActiveSection('feed');
                    }}
                    placeholder='Search discussions, jobs, events, or members...'
                    className="w-full pl-10 pr-12 py-2 text-[13px] rounded-full bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      /
                    </kbd>
                  )}
                </div>

                {searchFocused && headerSearchAutocomplete && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-40">
                    {headerSearchAutocomplete.matchedPosts.length === 0 &&
                    headerSearchAutocomplete.matchedJobs.length === 0 &&
                    headerSearchAutocomplete.matchedEvents.length === 0 &&
                    headerSearchAutocomplete.matchedMembers.length === 0 &&
                    headerSearchAutocomplete.matchedCategories.length === 0 ? (
                      <div className="p-3.5 text-xs text-slate-500 dark:text-slate-400">
                        No direct matches for &ldquo;{searchQuery}&rdquo;. Browse feed results below.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800 max-h-80 overflow-y-auto no-scrollbar">
                        {headerSearchAutocomplete.matchedPosts.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Discussions
                            </div>
                            {headerSearchAutocomplete.matchedPosts.map((post) => (
                              <button
                                key={post.id}
                                type="button"
                                onClick={() => {
                                  openPostInFeed(post.id);
                                  setSearchFocused(false);
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                  {post.title || post.content}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {post.author.name} · {post.category}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {headerSearchAutocomplete.matchedJobs.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Fog Jobs
                            </div>
                            {headerSearchAutocomplete.matchedJobs.map((job) => (
                              <button
                                key={job.id}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  navigate('fog-jobs');
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                  {job.title}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {job.companyName} · {job.jobType}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {headerSearchAutocomplete.matchedEvents.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Upcoming Events
                            </div>
                            {headerSearchAutocomplete.matchedEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  navigate('events');
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                  {ev.title}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {ev.date || ev.startDate} · {ev.type}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {headerSearchAutocomplete.matchedMembers.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Members
                            </div>
                            {headerSearchAutocomplete.matchedMembers.map((member) => (
                              <button
                                key={member.id}
                                type="button"
                                onClick={() => {
                                  setProfileModalMember(member);
                                  setSearchFocused(false);
                                }}
                                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
                              >
                                <MemberAvatar src={member.avatar} name={member.name} size="xs" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white truncate">
                                    <span className="truncate">{member.name}</span>
                                    <MemberRankBadge
                                      rank={member.rank}
                                      seedId={member.id || member.username}
                                      size="xs"
                                    />
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">@{member.username}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {headerSearchAutocomplete.matchedCategories.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Topics
                            </div>
                            <div className="flex flex-wrap gap-1.5 px-2 py-1">
                              {headerSearchAutocomplete.matchedCategories.map((cat) => (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCategory(cat.name);
                                    setActiveSection('feed');
                                    setSearchFocused(false);
                                  }}
                                  className="text-xs px-2 py-1 rounded-md bg-[#EBF3FF] dark:bg-slate-800 text-[#081440] dark:text-[#489FFF] font-medium"
                                >
                                  {cat.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <span className="md:hidden text-xs font-bold text-[#081440] dark:text-white">
                FOGSLY Community
              </span>
            </div>

            {/* Right Community Controls */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Search community"
                className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <div ref={notifRef} className="sm:relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Community Notifications"
                  className="relative p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {(unreadNotifCount > 0 || (isAdmin && adminPendingPosts > 0)) && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifCount + (isAdmin ? adminPendingPosts : 0)}
                    </span>
                  )}
                </button>
                <NotificationDropdown
                  isOpen={notifOpen}
                  onClose={() => setNotifOpen(false)}
                  notifications={myNotifications}
                  onMarkRead={(id) => {
                    setNotifications((prev) => {
                      const next = prev.map((n) => {
                        if (n.id !== id) return n;
                        const up = { ...n, read: true };
                        if (canPersistCloud) void saveCommunityDocument(COLLECTIONS.NOTIFICATIONS, up);
                        return up;
                      });
                      cacheCollectionLocally('notifications', next);
                      return next;
                    });
                  }}
                  onMarkAllRead={() => {
                    setNotifications((prev) => {
                      const next = prev.map((n) => {
                        if (n.recipientId !== currentUserId || n.read) return n;
                        const up = { ...n, read: true };
                        if (canPersistCloud) void saveCommunityDocument(COLLECTIONS.NOTIFICATIONS, up);
                        return up;
                      });
                      cacheCollectionLocally('notifications', next);
                      return next;
                    });
                  }}
                  onSelectNotification={(n) => {
                    if (n.targetPostId) openPostInFeed(n.targetPostId);
                    else if (n.targetConversationId) {
                      setActiveConversationId(n.targetConversationId);
                      setActiveSection('messages');
                    } else if (n.type === 'connection_request' || n.type === 'connection_accepted') {
                      setActiveSection('connections');
                    } else if (n.type === 'promotion_update') {
                      setActiveSection('verification');
                    } else if (n.targetUserId) {
                      const m = members.find((x) => x.id === n.targetUserId);
                      if (m) setProfileModalMember(m);
                    }
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveSection('messages')}
                aria-label="Community Messages"
                className="relative p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Mail className="w-[18px] h-[18px]" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSwitchAccountRole()}
                title="Quick switch between Member and Admin account"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F1F5F9] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                )}
                <span>{isAdmin ? 'Admin account' : 'Member account'}</span>
                {isAdmin && adminPendingPosts > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                    {adminPendingPosts}
                  </span>
                )}
              </button>

              {/* 3-Lines Menu Icon Dropdown (Replaced circular profile avatar next to notification icon) */}
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  aria-label="Open account navigation menu"
                  className="p-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#081440] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Menu className="w-[18px] h-[18px]" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-2xl shadow-xl py-1.5 z-40 text-xs">
                    <div className="px-3.5 py-2.5 border-b border-[#E5EAF2] dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#081440] dark:text-white truncate flex items-center gap-1.5">
                          <span className="truncate">{currentAuthorObj.name}</span>
                          {currentAuthorObj.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#489FFF] shrink-0" />
                          )}
                          <MemberRankBadge
                            rank={currentAuthorObj.rank}
                            seedId={currentAuthorObj.id || currentAuthorObj.username}
                            size="xs"
                          />
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isAdmin
                              ? 'bg-[#EBF3FF] text-[#2563EB] dark:bg-[#489FFF]/20 dark:text-[#489FFF]'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {isAdmin ? 'Admin' : 'Member'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {currentUser?.email && !isLocalPreviewIdentity
                          ? currentUser.email
                          : `@${currentAuthorObj.username} · ${currentAuthorObj.headline}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate('profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <User className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                      <span>Profile</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('messages');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5">
                        <Mail className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                        <span>Messages</span>
                      </span>
                      {unreadMessagesCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#2563EB] text-white text-[10px] font-bold tabular-nums">
                          {unreadMessagesCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('settings');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                      <span>Settings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('verification');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5">
                        <BadgeCheck className="w-3.5 h-3.5 text-[#489FFF]" />
                        <span>FOGSLY Verified (Blue Tick)</span>
                      </span>
                      {verifiedMembership.active && (
                        <span className="text-[10px] font-bold text-[#2563EB] dark:text-[#489FFF]">Active</span>
                      )}
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('admin');
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3.5 py-2 text-[#2563EB] dark:text-[#489FFF] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Admin Console</span>
                        </span>
                        {adminPendingPosts + adminOpenReports > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                            {adminPendingPosts + adminOpenReports}
                          </span>
                        )}
                      </button>
                    )}

                    <div className="my-1 border-t border-[#E5EAF2] dark:border-slate-800" />
                    <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Switch Account
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSwitchAccountRole('member')}
                      className={`w-full flex items-center justify-between px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${
                        !isAdmin
                          ? 'text-[#2563EB] dark:text-[#489FFF] font-semibold'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>Member Account</span>
                      </span>
                      {!isAdmin && <span className="text-[10px] font-bold">Current</span>}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchAccountRole('admin')}
                      className={`w-full flex items-center justify-between px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${
                        isAdmin
                          ? 'text-[#2563EB] dark:text-[#489FFF] font-semibold'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Admin Account</span>
                      </span>
                      {isAdmin ? (
                        <span className="text-[10px] font-bold">Current</span>
                      ) : adminPendingPosts > 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                          {adminPendingPosts} pending
                        </span>
                      ) : null}
                    </button>

                    {!currentUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSignInModalOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-[#489FFF] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <LogIn className="w-3.5 h-3.5" /> Sign in with FOGSLY
                      </button>
                    )}

                    <PWAInstallButton
                      variant="menu"
                      onActionComplete={() => setUserMenuOpen(false)}
                    />

                    <div className="my-1 border-t border-[#E5EAF2] dark:border-slate-800" />
                    <button
                      type="button"
                      onClick={() => void handleCommunityLogout()}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 dark:text-rose-400 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Expandable Search */}
          {mobileSearchOpen && (
            <div className="md:hidden mt-2.5 pt-2.5 border-t border-[#E5EAF2] dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  data-community-search-input="true"
                  data-global-search-input="true"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setActiveSection('feed');
                  }}
                  placeholder='Search the community (e.g. "portfolio", "freelancing", "career")'
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-full bg-[#F7F9FC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT SIDEBAR (Desktop) */}
          <div className="hidden lg:block lg:col-span-3 xl:col-span-3 sticky top-20">
            <CommunitySidebarLeft
              currentAuthor={currentAuthorObj}
              isSignedIn={Boolean(currentUser)}
              isPreviewMode={isPreviewMode}
              activeSection={activeSection}
              activeFeedTab={activeFeedTab}
              selectedCategory={selectedCategory}
              categories={categoriesWithCounts}
              isAdmin={isAdmin}
              isVerified={verifiedMembership.active}
              activeMyPostsTab={myPostsInitialTab}
              activeFeedTypeFilter={feedTypeFilter}
              counts={sidebarCounts}
              onSelectFeedTab={(tab) => {
                setActiveSection('feed');
                setActiveFeedTab(tab);
                setVisibleCount(PAGE_SIZE);
              }}
              onSelectSection={(sec) => {
                if (
                  sec !== 'feed' &&
                  sec !== 'top-people' &&
                  sec !== 'bookmarks' &&
                  sec !== 'verification' &&
                  !isPreviewMode &&
                  !requireAuth('access this section')
                ) {
                  return;
                }
                if (sec === 'my-posts') {
                  setMyPostsInitialTab('all');
                }
                setActiveSection(sec);
              }}
              onSelectMyPostsTab={(tab) => {
                setMyPostsInitialTab(tab);
                setActiveSection('my-posts');
              }}
              onSelectFeedType={(type) => {
                setFeedTypeFilter(type);
                setActiveSection('feed');
                setVisibleCount(PAGE_SIZE);
              }}
              onSelectCategory={(cat) => {
                setActiveSection('feed');
                setSelectedCategory(cat);
                setVisibleCount(PAGE_SIZE);
              }}
              onOpenComposer={() => openComposerWithOptions()}
              onRequestCustomCategory={() => openComposerWithOptions()}
              onOpenNotifications={() => setNotifOpen((v) => !v)}
              onOpenSignIn={() => setSignInModalOpen(true)}
              onOpenFullProfile={() => navigate('profile')}
            />
          </div>

          {/* CENTER COLUMN */}
          <main
            className={
              activeSection === 'admin' ||
              activeSection === 'messages' ||
              activeSection === 'create-post' ||
              activeSection === 'verification'
                ? 'lg:col-span-9 xl:col-span-9'
                : 'lg:col-span-9 xl:col-span-6'
            }
          >
            {/* DEDICATED FULL-PAGE POST COMPOSER */}
            {activeSection === 'create-post' && (
              <CreatePostPage
                onBack={handleCloseComposerPage}
                currentAuthor={currentAuthorObj}
                editingPost={editingPost}
                initialPostType={composerInitialType}
                autoOpenPhotoPicker={composerAutoPhoto}
                initialPickerMode={composerInitialPicker}
                initialAttachments={composerInitialAttachments}
                initialTitle={composerInitialTitle}
                categories={categoriesWithCounts}
                members={members}
                liveJobs={liveJobs}
                liveEvents={liveEvents}
                currentUserId={currentUserId || 'guest'}
                isAdmin={isAdmin}
                onSubmitPost={handleCreateOrEditPost}
                onSuggestCategory={handleSuggestCustomCategory}
              />
            )}
            {/* SUB-VIEW BREADCRUMB HEADER */}
            {activeSection !== 'feed' && activeSection !== 'create-post' && (
              <div className="mb-4 flex items-center justify-between gap-2 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl px-4 py-2.5 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveSection('feed')}
                    className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline shrink-0"
                  >
                    Home Feed
                  </button>
                  <span className="text-slate-400">/</span>
                  <span className="font-bold text-[#081440] dark:text-white truncate">
                    {
                      (
                        {
                          'my-posts': 'My Posts & Drafts',
                          'my-activity': 'My Activity',
                          following: 'Following',
                          connections: 'Professional Connections',
                          messages: 'Messages',
                          bookmarks: 'Saved Posts',
                          'top-people': 'Top People Leaderboard',
                          'promote-event': 'Promote an Event',
                          settings: 'Profile & Privacy Settings',
                          verification: 'FOGSLY Verified (Blue Tick)',
                          admin: 'Admin Console',
                        } as Record<string, string>
                      )[activeSection] || 'Community'
                    }
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('feed')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#489FFF] shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Feed</span>
                </button>
              </div>
            )}
            {/* FEED VIEW */}
            {activeSection === 'feed' && (
              <div className="space-y-4">
                {/* Community Hero Banner Card */}
                <motion.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="relative overflow-hidden bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(8,20,64,0.03)] space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2563EB] dark:text-[#489FFF]">
                        FOGSLY COMMUNITY
                      </div>
                      <h1 className="mt-1 text-2xl sm:text-[27px] font-extrabold tracking-tight text-[#081440] dark:text-white leading-[1.15] font-['Plus_Jakarta_Sans']">
                        Discover. Discuss. Connect. Grow.
                      </h1>
                      <p className="mt-2 text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                        A professional space for sharing knowledge, meeting people and finding opportunities across FOGSLY.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'discussion' })}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold shrink-0 whitespace-nowrap transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Post</span>
                    </button>
                  </div>

                  {/* Community Pulse Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[#E5EAF2] dark:border-slate-800">
                    <div className="px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                      <div className="text-sm font-bold text-[#081440] dark:text-white tabular-nums">
                        {approvedPostsCount}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Active Discussions</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('fog-jobs')}
                      className="text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF] transition-colors"
                    >
                      <div className="flex items-center justify-between text-sm font-bold text-[#081440] dark:text-white tabular-nums">
                        <span>{liveJobs.length}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#489FFF]" />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Fog Jobs</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('events')}
                      className="text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF] transition-colors"
                    >
                      <div className="flex items-center justify-between text-sm font-bold text-[#081440] dark:text-white tabular-nums">
                        <span>{liveEvents.filter((e) => e.status !== 'past').length}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#489FFF]" />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Upcoming Events</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('top-people')}
                      className="text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF] transition-colors"
                    >
                      <div className="flex items-center justify-between text-sm font-bold text-[#081440] dark:text-white tabular-nums">
                        <span>{members.length}</span>
                        <Trophy className="w-3.5 h-3.5 text-[#489FFF]" />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Members</div>
                    </button>
                  </div>

                  {/* Quick Topic Filter Strip (Expandable, never clipped mid-word) */}
                  <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                        selectedCategory === 'All'
                          ? 'bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] border-[#081440] dark:border-[#489FFF]'
                          : 'bg-[#F8FAFC] dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#E5EAF2] dark:border-slate-700 hover:border-[#489FFF]'
                      }`}
                    >
                      All Topics ({approvedPostsCount})
                    </button>
                    {categoriesWithCounts
                      .filter((c) => c.status === 'active')
                      .slice(0, showAllTopics ? undefined : 5)
                      .map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.name);
                            setVisibleCount(PAGE_SIZE);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                            selectedCategory === cat.name
                              ? 'bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] border-[#081440] dark:border-[#489FFF]'
                              : 'bg-[#F8FAFC] dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#E5EAF2] dark:border-slate-700 hover:border-[#489FFF]'
                          }`}
                        >
                          {cat.name}
                          {cat.postsCount > 0 ? ` (${cat.postsCount})` : ''}
                        </button>
                      ))}
                    {categoriesWithCounts.filter((c) => c.status === 'active').length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllTopics((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:bg-[#EFF6FF] dark:hover:bg-[#13223F] transition-colors whitespace-nowrap"
                      >
                        {showAllTopics ? 'Show fewer' : `+${categoriesWithCounts.filter((c) => c.status === 'active').length - 5} more`}
                      </button>
                    )}
                  </div>
                </motion.section>

                {/* LinkedIn-Style Inline Quick-Post Launcher */}
                <section
                  aria-label="Start a post"
                  className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)] space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('profile')}
                      aria-label="Open your FOGSLY profile"
                      className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <img
                        src={currentAuthorObj.avatar}
                        alt={currentAuthorObj.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-[#E5EAF2] dark:border-slate-700"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'discussion' })}
                      className="flex-1 text-left px-4 py-2.5 rounded-full bg-[#F5F7FB] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 hover:border-[#2563EB] dark:hover:border-[#489FFF] text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 transition-colors min-h-[44px]"
                    >
                      Share a win, ask a question, or attach a Fog Job / Event...
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'discussion', autoPhoto: true })}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 hover:bg-[#EFF6FF] dark:hover:bg-[#13223F] border border-[#E5EAF2] dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[40px]"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                      <span>Photo / Media</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'question' })}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 hover:bg-[#EFF6FF] dark:hover:bg-[#13223F] border border-[#E5EAF2] dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[40px]"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Ask Question</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'poll' })}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 hover:bg-[#EFF6FF] dark:hover:bg-[#13223F] border border-[#E5EAF2] dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[40px]"
                    >
                      <BarChart2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Create Poll</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openComposerWithOptions({ type: 'discussion', picker: 'fog-jobs' })}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 hover:bg-[#EFF6FF] dark:hover:bg-[#13223F] border border-[#E5EAF2] dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[40px]"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-[#081440] dark:text-[#489FFF]" />
                      <span>Attach Job</span>
                    </button>
                  </div>
                </section>

                {/* Member Pending & Draft Posts Quick Status Strip */}
                {(sidebarCounts.pendingMyPosts > 0 || sidebarCounts.draftMyPosts > 0) && (
                  <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <FileText className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      <span>
                        Your workspace:{' '}
                        {sidebarCounts.pendingMyPosts > 0 && (
                          <strong className="tabular-nums text-[#081440] dark:text-white">
                            {sidebarCounts.pendingMyPosts} pending review
                          </strong>
                        )}
                        {sidebarCounts.pendingMyPosts > 0 && sidebarCounts.draftMyPosts > 0 && ' · '}
                        {sidebarCounts.draftMyPosts > 0 && (
                          <strong className="tabular-nums text-[#081440] dark:text-white">
                            {sidebarCounts.draftMyPosts} draft{sidebarCounts.draftMyPosts === 1 ? '' : 's'}
                          </strong>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {sidebarCounts.pendingMyPosts > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMyPostsInitialTab('pending');
                            setActiveSection('my-posts');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#EBF3FF] dark:bg-[#489FFF]/15 text-[#081440] dark:text-[#489FFF] font-semibold hover:bg-[#DCEBFF]"
                        >
                          View Pending
                        </button>
                      )}
                      {sidebarCounts.draftMyPosts > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMyPostsInitialTab('draft');
                            setActiveSection('my-posts');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          Resume Drafts
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Admin Pending Moderation Alert */}
                {isAdmin && adminPendingPosts > 0 && (
                  <div className="bg-[#EFF6FF] dark:bg-[#0D1A33] border border-[#93C5FD] dark:border-[#1E3A5F] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-[#081440] dark:text-white">
                      <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      <span>
                        <strong>{adminPendingPosts} member post{adminPendingPosts === 1 ? '' : 's'}</strong> waiting for your approval before going live.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('admin')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                    >
                      Review & Accept
                    </button>
                  </div>
                )}

                {/* Feed Tabs & Filters Bar */}
                <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-2.5 shadow-[0_1px_2px_rgba(8,20,64,0.03)] space-y-2">
                  {/* Desktop 1-click Segmented Feed Tabs (flex-wrap prevents any clipping) */}
                  <div className="hidden sm:flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'for-you', label: 'For You', icon: Sparkles },
                        { id: 'trending', label: 'Trending', icon: Flame },
                        { id: 'latest', label: 'Latest', icon: Clock },
                        { id: 'network', label: 'Network', icon: Users },
                        { id: 'following', label: 'Following', icon: User },
                      ] as const
                    ).map((t) => {
                      const TabIcon = t.icon;
                      const isActive = activeFeedTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setActiveFeedTab(t.id);
                            setVisibleCount(PAGE_SIZE);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <TabIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        aria-label="Filter by post type (desktop)"
                        value={feedTypeFilter}
                        onChange={(e) => {
                          setFeedTypeFilter(e.target.value as 'all' | CommunityPostType);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                      >
                        <option value="all">All types</option>
                        <option value="question">Questions</option>
                        <option value="poll">Polls</option>
                        <option value="discussion">Discussions</option>
                        <option value="knowledge_sharing">Knowledge</option>
                      </select>
                      <select
                        aria-label="Sort feed posts (desktop)"
                        value={feedSortBy}
                        onChange={(e) => {
                          setFeedSortBy(e.target.value as CommunitySortBy);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                      >
                        <option value="relevant">Relevant</option>
                        <option value="recent">Recent</option>
                        <option value="top">Top</option>
                      </select>
                    </div>
                  </div>

                  {/* Mobile Feed View Select + Type & Sort Controls */}
                  <div className="grid grid-cols-3 sm:hidden gap-1.5 shrink-0">
                    <select
                      aria-label="Feed view"
                      value={activeFeedTab}
                      onChange={(e) => {
                        setActiveFeedTab(e.target.value as CommunityFeedTab);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className="sm:hidden w-full min-w-0 px-2 py-1.5 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                    >
                      <option value="for-you">For You</option>
                      <option value="trending">Trending</option>
                      <option value="latest">Latest</option>
                      <option value="network">Network</option>
                      <option value="following">Following</option>
                      {activeFeedTab === 'discussions' && (
                        <option value="discussions">Discussions</option>
                      )}
                      {activeFeedTab === 'opportunities' && (
                        <option value="opportunities">Opportunities</option>
                      )}
                    </select>

                    <select
                      aria-label="Filter by post type"
                      value={feedTypeFilter}
                      onChange={(e) => {
                        setFeedTypeFilter(e.target.value as 'all' | CommunityPostType);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className="w-full sm:w-auto min-w-0 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                    >
                      <option value="all">All types</option>
                      <option value="question">Questions</option>
                      <option value="poll">Polls</option>
                      <option value="discussion">Discussions</option>
                      <option value="knowledge_sharing">Knowledge</option>
                    </select>

                    <select
                      aria-label="Sort feed posts"
                      value={feedSortBy}
                      onChange={(e) => {
                        setFeedSortBy(e.target.value as CommunitySortBy);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className="w-full sm:w-auto min-w-0 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                    >
                      <option value="relevant">Relevant</option>
                      <option value="recent">Recent</option>
                      <option value="top">Top</option>
                    </select>
                  </div>
                </div>

                {/* Active Search Filter Strip */}
                {(searchQuery || selectedCategory !== 'All' || feedTypeFilter !== 'all' || activeFeedTab === 'discussions' || activeFeedTab === 'opportunities') && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      Showing <strong className="tabular-nums text-[#081440] dark:text-white">{feedPosts.length}</strong>{' '}
                      {feedTypeFilter !== 'all'
                        ? `${feedTypeFilter.replace('_', ' ')} posts`
                        : activeFeedTab === 'discussions'
                        ? 'discussions, polls & questions'
                        : activeFeedTab === 'opportunities'
                        ? 'opportunity posts'
                        : 'posts'}
                      {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                      {searchQuery ? ` matching "${searchQuery}"` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('All');
                        setFeedTypeFilter('all');
                        if (activeFeedTab === 'discussions' || activeFeedTab === 'opportunities') {
                          setActiveFeedTab('for-you');
                        }
                      }}
                      className="font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                    >
                      Reset filters
                    </button>
                  </div>
                )}

                {/* Approved Top/Feed Sponsored Event Placement (Explicitly labeled) */}
                {topPromos.length > 0 && (
                  <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#489FFF]">
                          {topPromos[0].label}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          {topPromos[0].eventDate} · {topPromos[0].eventLocation}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#081440] dark:text-white mt-1">
                        {topPromos[0].eventTitle}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Hosted by {topPromos[0].organizerName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePromotionClick(topPromos[0])}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold shrink-0 whitespace-nowrap"
                    >
                      View Event <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Feed Posts List */}
                {isFeedHydrating ? (
                  <CommunityFeedSkeletonList count={3} />
                ) : feedPosts.length === 0 ? (
                  <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
                    <div className="text-sm font-bold text-[#081440] dark:text-white">
                      No matching discussions found
                    </div>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Try clearing your filters or start a new discussion, question, or poll in this topic.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('All');
                        setFeedTypeFilter('all');
                        setActiveFeedTab('for-you');
                      }}
                      className="mt-2 px-4 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                    >
                      Reset Feed Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {feedPosts.slice(0, visibleCount).map((p, idx) => renderPostCard(p, false, idx === 0))}
                    {feedPosts.length > visibleCount && (
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                        className="w-full py-3 rounded-2xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 text-xs font-semibold text-[#081440] dark:text-[#489FFF] hover:border-[#2563EB] dark:hover:border-[#489FFF] transition-colors"
                      >
                        Load more discussions ({feedPosts.length - visibleCount} remaining)
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* MY POSTS */}
            {activeSection === 'my-posts' && (
              <MyPostsView
                posts={myPosts}
                initialTab={myPostsInitialTab}
                renderPostCard={(p) => renderPostCard(p, true)}
                onOpenComposer={() => openComposerWithOptions()}
              />
            )}

            {/* MY ACTIVITY */}
            {activeSection === 'my-activity' && currentUserId && (
              <MyActivityView
                currentUserId={currentUserId}
                posts={posts}
                comments={comments}
                ratings={ratings}
                onOpenPost={openPostInFeed}
              />
            )}

            {/* FOLLOWING */}
            {activeSection === 'following' && currentUserId && (
              <FollowingView
                currentUserId={currentUserId}
                members={members}
                follows={follows}
                blockedUserIds={blockedUserIds}
                onToggleFollow={handleToggleFollow}
                onOpenProfile={(m) => setProfileModalMember(m)}
              />
            )}

            {/* CONNECTIONS */}
            {activeSection === 'connections' && currentUserId && (
              <ConnectionsView
                currentUserId={currentUserId}
                members={members}
                connections={connections}
                blockedUserIds={blockedUserIds}
                canSendConnectionTo={canSendConnectionTo}
                onSendConnectionRequest={handleSendConnectionRequest}
                onAcceptRequest={(id) => handleUpdateConnection(id, 'accepted')}
                onDeclineRequest={(id) => handleUpdateConnection(id, 'declined')}
                onCancelRequest={(id) => handleUpdateConnection(id, 'cancelled')}
                onRemoveConnection={(id) => handleUpdateConnection(id, 'cancelled')}
                onMessageUser={handleOpenConversation}
                onOpenProfile={(m) => setProfileModalMember(m)}
                onOpenSettings={() => setActiveSection('settings')}
              />
            )}

            {/* MESSAGES */}
            {activeSection === 'messages' && currentUserId && (
              <CommunityMessagesPanel
                currentUserId={currentUserId}
                acceptedConnections={acceptedConnectionMembers}
                blockedUserIds={blockedUserIds}
                conversations={conversations}
                messages={messages}
                posts={posts}
                activeConversationId={activeConversationId}
                onSelectConversation={(convId) => setActiveConversationId(convId)}
                onStartConversation={(otherId) => handleOpenConversation(otherId)}
                onSendMessage={(otherId, text, sharedPostId) => handleSendMessage(otherId, text, sharedPostId)}
                onOpenSharedPost={openPostInFeed}
                onOpenProfile={(m) => setProfileModalMember(m)}
                onBlockUser={handleToggleBlock}
                onReportMessage={(msg) =>
                  setReportTarget({
                    targetType: 'message',
                    targetId: msg.id,
                    targetPreview: msg.text || 'Shared post message',
                    targetOwnerId: msg.senderId,
                  })
                }
                onGoToConnections={() => setActiveSection('connections')}
              />
            )}

            {/* BOOKMARKS */}
            {activeSection === 'bookmarks' && (
              <BookmarksView
                posts={bookmarkedPosts}
                renderPostCard={(p) => renderPostCard(p, false)}
              />
            )}

            {/* TOP PEOPLE */}
            {activeSection === 'top-people' && (
              <TopPeopleView
                ratings={ratings}
                members={members}
                onOpenProfile={(m) => setProfileModalMember(m)}
              />
            )}

            {/* PROMOTE EVENT */}
            {activeSection === 'promote-event' && currentUserId && (
              <PromoteEventView
                currentUserId={currentUserId}
                currentUserName={currentAuthorObj.name}
                liveEvents={liveEvents}
                packages={promoPackages}
                myCampaigns={promotions.filter((p) => p.organizerId === currentUserId)}
                onSubmitCampaign={handleSubmitPromotion}
                onNavigateEvents={() => navigate('events')}
              />
            )}

            {/* COMMUNITY SETTINGS */}
            {activeSection === 'settings' && currentUserId && (
              <CommunitySettingsView
                settings={userSettings}
                allMembers={members}
                onSaveSettings={(up) => {
                  handleSaveSettings(up);
                  toast.success('Community profile & privacy settings updated.');
                }}
                onUnblockUser={handleToggleBlock}
              />
            )}

            {/* FOGSLY VERIFIED (BLUE TICK & PAID PLANS) */}
            {activeSection === 'verification' && (
              <VerifiedPerksView
                currentUserName={currentAuthorObj.name}
                isPreviewMode={isPreviewMode}
                membership={verifiedMembership}
                onSubmitVerificationRequest={handleSubmitVerificationRequest}
                onDeactivatePreview={() => {
                  const reset: VerifiedMembershipState = { active: false, planId: null, status: 'none' };
                  setVerifiedMembership(reset);
                  try {
                    localStorage.removeItem('fogsly_comm_verified_plan');
                  } catch {
                    // ignore
                  }
                  toast.success('Verification preview reset.');
                }}
              />
            )}

            {/* ADMIN DASHBOARD */}
            {activeSection === 'admin' && (
              <AdminDashboardView
                isAdmin={isAdmin}
                initialTab={adminPendingPosts > 0 ? 'posts' : 'overview'}
                posts={posts}
                comments={comments}
                members={members}
                categories={categoriesWithCounts}
                connections={connections}
                messages={messages}
                ratings={ratings}
                reports={reports}
                appeals={appeals}
                auditLogs={auditLogs}
                packages={promoPackages}
                promotions={promotions}
                analyticsEvents={analyticsEvents}
                onModeratePost={handleModeratePost}
                onUpdateReportStatus={handleUpdateReportStatus}
                onResolveAppeal={handleResolveAppeal}
                onModerateUser={handleModerateUser}
                onManageCategory={handleManageCategory}
                onRemoveRating={handleRemoveRatingAdmin}
                onPublishAnnouncement={handlePublishAnnouncement}
                onSavePackage={handleSavePackage}
                onModeratePromotion={handleModeratePromotion}
              />
            )}
          </main>

          {/* RIGHT SIDEBAR (Desktop xl+) */}
          {activeSection !== 'admin' &&
            activeSection !== 'messages' &&
            activeSection !== 'create-post' &&
            activeSection !== 'verification' && (
            <div className="hidden xl:block xl:col-span-3 sticky top-20">
              <CommunitySidebarRight
                posts={posts}
                members={members}
                currentUserId={currentUserId}
                isPreviewMode={isPreviewMode}
                activeTopic={searchQuery}
                followingIds={followingIds}
                topPeople={topPeoplePreview}
                liveJobs={liveJobs}
                liveEvents={liveEvents}
                activePromotions={activePromotions}
                onToggleFollow={handleToggleFollow}
                onOpenProfile={(m) => setProfileModalMember(m)}
                onSelectTopic={(topic) => {
                  setSearchQuery((prev) =>
                    prev.trim().toLowerCase() === topic.trim().toLowerCase() ? '' : topic
                  );
                  setActiveSection('feed');
                }}
                onOpenTopPeople={() => setActiveSection('top-people')}
                onNavigateModule={(mod, entityId) => {
                  trackEvent({
                    eventType: mod === 'fog-jobs' ? 'job_attachment_click' : 'event_attachment_click',
                    userId: currentUserId || 'guest',
                    targetId: entityId,
                    sourceModule: mod,
                  });
                  navigate(mod);
                }}
                onPromotionClick={handlePromotionClick}
                onPromotionImpression={handlePromotionImpression}
              />
            </div>
          )}
        </div>
      </div>

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Community navigation drawer"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-[#F5F7FB] dark:bg-[#070B14] h-full overflow-y-auto no-scrollbar p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-[#081440] dark:text-white">
                FOGSLY Community
              </span>
              <button
                type="button"
                aria-label="Close Community menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CommunitySidebarLeft
              currentAuthor={currentAuthorObj}
              isSignedIn={Boolean(currentUser)}
              isPreviewMode={isPreviewMode}
              activeSection={activeSection}
              activeFeedTab={activeFeedTab}
              selectedCategory={selectedCategory}
              categories={categoriesWithCounts}
              isAdmin={isAdmin}
              isVerified={verifiedMembership.active}
              activeMyPostsTab={myPostsInitialTab}
              activeFeedTypeFilter={feedTypeFilter}
              counts={sidebarCounts}
              onSelectFeedTab={(tab) => {
                setActiveSection('feed');
                setActiveFeedTab(tab);
                setMobileMenuOpen(false);
              }}
              onSelectSection={(sec) => {
                setMobileMenuOpen(false);
                if (
                  sec !== 'feed' &&
                  sec !== 'top-people' &&
                  sec !== 'bookmarks' &&
                  sec !== 'verification' &&
                  !isPreviewMode &&
                  !requireAuth('access this section')
                ) {
                  return;
                }
                if (sec === 'my-posts') {
                  setMyPostsInitialTab('all');
                }
                setActiveSection(sec);
              }}
              onSelectMyPostsTab={(tab) => {
                setMyPostsInitialTab(tab);
                setActiveSection('my-posts');
                setMobileMenuOpen(false);
              }}
              onSelectFeedType={(type) => {
                setFeedTypeFilter(type);
                setActiveSection('feed');
                setMobileMenuOpen(false);
              }}
              onSelectCategory={(cat) => {
                setActiveSection('feed');
                setSelectedCategory(cat);
                setMobileMenuOpen(false);
              }}
              onOpenComposer={() => {
                setMobileMenuOpen(false);
                openComposerWithOptions();
              }}
              onRequestCustomCategory={() => {
                setMobileMenuOpen(false);
                openComposerWithOptions();
              }}
              onOpenNotifications={() => {
                setMobileMenuOpen(false);
                if (!requireAuth('view notifications')) return;
                setNotifOpen(true);
              }}
              onOpenSignIn={() => {
                setMobileMenuOpen(false);
                setSignInModalOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* DEDICATED MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile community navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0D1527]/95 backdrop-blur-md border-t border-[#E5EAF2] dark:border-slate-800 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {[
          { id: 'feed', label: 'Feed', icon: Home },
          { id: 'connections', label: 'Network', icon: Users, badge: pendingIncomingCount },
          { id: 'create', label: 'Post', icon: Plus },
          { id: 'messages', label: 'Chat', icon: MessageSquare, badge: unreadMessagesCount },
          { id: 'top-people', label: 'Top', icon: Trophy },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            activeSection === item.id ||
            (item.id === 'create' && activeSection === 'create-post');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'create') {
                  openComposerWithOptions();
                  return;
                }
                if ((item.id === 'connections' || item.id === 'messages') && !requireAuth('access this view')) {
                  return;
                }
                setActiveSection(item.id as CommunityNavSection);
              }}
              className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                item.id === 'create'
                  ? active
                    ? 'bg-[#2563EB] text-white dark:bg-[#3b8ee6] dark:text-white'
                    : 'bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440]'
                  : active
                  ? 'text-[#081440] dark:text-[#489FFF] bg-[#EFF6FF] dark:bg-[#489FFF]/10'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="mt-0.5">{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute top-1 right-2.5 min-w-[14px] h-3.5 px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* MODALS */}

      <ShareToConnectionModal
        isOpen={Boolean(sharePost)}
        onClose={() => setSharePost(null)}
        post={sharePost}
        acceptedConnections={acceptedConnectionMembers}
        onSendShare={handleSharePostToConnections}
        onGoToConnections={() => setActiveSection('connections')}
      />

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        target={reportTarget}
        onSubmitReport={handleSubmitReport}
      />

      <OpportunityRatingsModal
        isOpen={Boolean(ratingOpportunity)}
        onClose={() => setRatingOpportunity(null)}
        opportunity={ratingOpportunity}
        ratings={ratings}
        currentUserId={currentUserId}
        onSubmitRating={handleSubmitRating}
        onDeleteRating={handleDeleteRating}
        onReportRating={(r) => {
          setRatingOpportunity(null);
          setReportTarget({
            targetType: 'rating',
            targetId: r.id,
            targetPreview: `${r.stars}★ rating on ${r.entityTitle}: ${r.reviewText || '(no text)'}`,
            targetOwnerId: r.reviewerId,
          });
        }}
      />

      <UserProfileModal
        isOpen={Boolean(resolvedProfileModalMember)}
        onClose={() => setProfileModalMember(null)}
        member={resolvedProfileModalMember}
        currentUserId={currentUserId}
        posts={posts}
        comments={comments}
        follows={follows}
        connections={connections}
        isBlocked={Boolean(resolvedProfileModalMember && blockedUserIds.has(resolvedProfileModalMember.id))}
        canConnectResult={
          resolvedProfileModalMember
            ? canSendConnectionTo(resolvedProfileModalMember)
            : { allowed: false }
        }
        onToggleFollow={handleToggleFollow}
        onSendConnectionRequest={handleSendConnectionRequest}
        onMessageUser={handleOpenConversation}
        onToggleBlock={handleToggleBlock}
        onReportUser={(m) =>
          setReportTarget({
            targetType: 'user',
            targetId: m.id,
            targetPreview: `${m.name} (@${m.username})`,
            targetOwnerId: m.id,
          })
        }
        onOpenPost={openPostInFeed}
        onOpenFullProfile={(m) => navigate(`profile?user=${encodeURIComponent(m.id)}`)}
      />

      {/* Sign In Modal (Reuses existing FOGSLY authService) */}
      {signInModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to FOGSLY"
          onClick={() => setSignInModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
                <h3 className="text-sm font-bold text-[#081440] dark:text-white">
                  Sign in to FOGSLY
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close sign in dialog"
                onClick={() => setSignInModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSignIn} className="p-5 space-y-3.5">
              <p className="text-xs text-slate-500">
                Sign in with your FOGSLY account to create posts, connect with members, rate opportunities, and message connections.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email or Username
                </label>
                <input
                  type="text"
                  required
                  value={signInIdentifier}
                  onChange={(e) => setSignInIdentifier(e.target.value)}
                  placeholder="e.g. hafinain69@gmail.com or nain123"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-[#489FFF] shrink-0" />
                <span>Admin accounts automatically unlock the Admin Console.</span>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold hover:opacity-95 transition-opacity"
              >
                Continue to FOGSLY Community
              </button>
              <button
                type="button"
                onClick={() => {
                  void signIn({ email: 'nain123', password: '123456' }).then(() => {
                    setSignInModalOpen(false);
                    setSignInIdentifier('');
                    toast.success('Signed in as Demo Member (@nain123).');
                  });
                }}
                className="w-full py-2 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-[#081440] dark:text-slate-200 hover:border-[#489FFF] text-xs font-semibold transition-colors"
              >
                Quick Sign In as Demo Member (@nain123)
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
