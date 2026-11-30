import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  User,
  LayoutDashboard,
  TrendingUp,
  Calendar,
  PlayCircle,
  BadgeDollarSign,
  LogOut,
  LogIn,
  Sparkles,
  HeadphonesIcon,
  Home,
  UserCircle,
  HelpCircle,
  Settings,
  Clipboard,
  Package,
  MessageCircle,
  Loader2,
  Gift,
  Bookmark,
  Briefcase,
  LucideLayoutDashboard,
  UserSearch,
  Users,
  Bell,
  ChevronDown,
  LayoutGrid,
  ArrowLeftRight,
  Search,
  CheckCheck,
  MessageSquare,
} from 'lucide-react';
import { type Theme, type Route } from '../types';
import { Button } from './ui/Button';
import ModulesDropdown from './ModulesDropdown';
import { User as AppUser } from '../types/user';
import { getUserData } from '../services/userService';
import { subscribeToUnreadCount as subscribeToP2PUnreadCount, subscribeToConversations as subscribeToP2PConversations } from '../services/publicChatService';
import { subscribeToConversations as subscribeToBrandConversations } from '../services/messageService';
import { useScrollingNavigate } from '../utils/navigationUtils';
import { useBrand } from '../hooks/useBrand';
import { getUserEarnings } from '../services/earningsService';
import { formatFog } from '../utils/fogCoinUtils';
import { INITIAL_JOBS } from './jobs/jobsData';
import { INITIAL_EVENTS } from './events/eventsData';
import { SEED_COMMUNITY_POSTS } from './community/communityData';
import { PWAInstallButton } from './common/PWAInstallButton';

interface HeaderProps {
  currentTheme: Theme;
  setCurrentTheme: (theme: Theme) => void;
  navigate: (route: Route, params?: 'login' | 'signup' | Record<string, any>) => void;
  isLoggedIn: boolean;
  onLogout: () => void;
  currentUser: AppUser | null;
  enableBottomMobileBar?: boolean;
  currentRoute?: Route;
  onOpenShortcuts?: () => void;
}

// Bottom navigation items for mobile
const bottomNavItems: { label: string; route: Route; icon: React.ReactNode }[] = [
  { label: 'Home', route: 'home', icon: <Home className="w-5 h-5" /> },
  { label: 'Jobs', route: 'fog-jobs', icon: <Briefcase className="w-5 h-5" /> },
  { label: 'Events', route: 'events', icon: <Calendar className="w-5 h-5" /> },
  { label: 'Community', route: 'community', icon: <Users className="w-5 h-5" /> },
];

const themeSwatches: { value: Theme; label: string; colorClass: string }[] = [
  { value: 'light', label: 'Light', colorClass: 'bg-white border border-slate-300' },
  { value: 'dark', label: 'Dark', colorClass: 'bg-[#081440] border border-[#489fff]' },
];



export const Header: React.FC<HeaderProps> = ({
  currentTheme,
  setCurrentTheme,
  navigate,
  isLoggedIn,
  onLogout,
  currentUser,
  enableBottomMobileBar = true,
  currentRoute = 'home',
  onOpenShortcuts,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [hasReferralCode, setHasReferralCode] = useState(false);
  const [userBalance, setUserBalance] = useState<number>(0);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [recentMessages, setRecentMessages] = useState<Array<{
    id: string;
    type: 'p2p' | 'brand';
    otherUser?: {
      id: string;
      displayName?: string;
      name?: string;
      avatar?: string;
    };
    brandData?: {
      brandId: string;
      brandName: string;
      brandLogo?: string;
    };
    lastMessage: string;
    unreadCount: number;
    timestamp: Date;
  }>>([]);
  const [showModulesDropdown, setShowModulesDropdown] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [showGlobalSearchDropdown, setShowGlobalSearchDropdown] = useState(false);
  const [showMobileSearchBar, setShowMobileSearchBar] = useState(false);
  const [activityNotifications, setActivityNotifications] = useState<Array<{
    id: string;
    category: 'comment' | 'job' | 'event' | 'community';
    title: string;
    description: string;
    timeAgo: string;
    route: Route;
    read: boolean;
  }>>([
    {
      id: 'act-comment-1',
      category: 'comment',
      title: 'New comment on your post',
      description: 'Ayesha Khalid commented on "How are remote teams evaluating AI portfolios?"',
      timeAgo: '12m ago',
      route: 'community',
      read: false,
    },
    {
      id: 'act-job-1',
      category: 'job',
      title: 'Job application status updated',
      description: 'Your application for Senior Full-Stack AI Engineer moved to Shortlisted.',
      timeAgo: '1h ago',
      route: 'fog-jobs',
      read: false,
    },
    {
      id: 'act-event-1',
      category: 'event',
      title: 'Upcoming event reminder',
      description: 'FOGSLY AI & Cloud Builders Summit registration is open with limited seats.',
      timeAgo: '3h ago',
      route: 'events',
      read: false,
    },
    {
      id: 'act-comment-2',
      category: 'community',
      title: 'Reply to your community question',
      description: 'Zainab Tariq shared a breakdown on structuring client retainers.',
      timeAgo: '5h ago',
      route: 'community',
      read: true,
    },
  ]);

  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const notificationDropdownRef = useRef<HTMLDivElement>(null);
  const globalSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const modulesTimeoutRef = useRef<number | null>(null);

  const unreadActivityCount = useMemo(
    () => activityNotifications.filter((n) => !n.read).length + unreadCount,
    [activityNotifications, unreadCount]
  );

  const globalSearchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) {
      return {
        jobs: INITIAL_JOBS.slice(0, 3),
        discussions: SEED_COMMUNITY_POSTS.filter((p) => p.status === 'approved').slice(0, 3),
        events: INITIAL_EVENTS.filter((e) => e.status !== 'past').slice(0, 3),
      };
    }

    const jobs = INITIAL_JOBS.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.companyName.toLowerCase().includes(q) ||
        j.category.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.tags.some((t) => t.toLowerCase().includes(q))
    ).slice(0, 4);

    const discussions = SEED_COMMUNITY_POSTS.filter(
      (p) =>
        p.status === 'approved' &&
        ((p.title || '').toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.author.name.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)))
    ).slice(0, 4);

    const events = INITIAL_EVENTS.filter(
      (ev) =>
        ev.status !== 'past' &&
        (ev.title.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          (ev.organizerName || '').toLowerCase().includes(q) ||
          (ev.city || ev.location || '').toLowerCase().includes(q) ||
          ev.tags.some((t) => t.toLowerCase().includes(q)))
    ).slice(0, 4);

    return { jobs, discussions, events };
  }, [globalSearchQuery]);

  const markActivityRead = (id: string) => {
    setActivityNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const markAllActivityRead = () => {
    setActivityNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  // Use brand hook to check if user has a brand
  const { brand } = useBrand(currentUser?.uid);

  const openModulesMenu = () => {
    if (modulesTimeoutRef.current) {
      window.clearTimeout(modulesTimeoutRef.current);
      modulesTimeoutRef.current = null;
    }
    setShowModulesDropdown(true);
  };

  const closeModulesMenuDelayed = () => {
    if (modulesTimeoutRef.current) window.clearTimeout(modulesTimeoutRef.current);
    modulesTimeoutRef.current = window.setTimeout(() => {
      setShowModulesDropdown(false);
    }, 140);
  };

  // Mobile sidebar links - includes all modules
  const mobileSidebarLinks: { label: string; route: Route; icon: React.ReactNode }[] = [
    { label: 'Home', route: 'home', icon: <Home className="w-5 h-5" /> },
    { label: 'Jobs', route: 'fog-jobs', icon: <Briefcase className="w-5 h-5" /> },
    { label: 'Events', route: 'events', icon: <Calendar className="w-5 h-5" /> },
    { label: 'Community', route: 'community', icon: <Users className="w-5 h-5" /> },
    { label: 'Buy Coin', route: 'fog-coins', icon: <HeadphonesIcon className="w-5 h-5" /> },
    { label: 'Help & Payments', route: 'customer-service', icon: <HelpCircle className="w-5 h-5" /> },
    { label: 'Dashboard', route: 'dashboard', icon: <LucideLayoutDashboard className="w-5 h-5" /> },
    { label: 'Fog e-Services', route: 'fog-services', icon: <Package className="w-5 h-5" /> },
    { label: 'Fog Coins', route: 'fog-coins', icon: <BadgeDollarSign className="w-5 h-5" /> },
    { label: 'Referral System', route: 'referrals', icon: <Gift className="w-5 h-5" /> },
    { label: 'Freelance Hub', route: 'find-work', icon: <UserSearch className="w-5 h-5" /> },
  ];

  // Enhanced navigate function with scroll-to-top
  const navigateWithScroll = useScrollingNavigate(navigate);

  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 10);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (currentUser?.uid) {
        try {
          const userData = await getUserData(currentUser.uid);
          setIsAdmin(userData?.role === 'admin');
          setHasReferralCode(!!userData?.referralCode);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
          setHasReferralCode(false);
        }
      } else {
        setIsAdmin(false);
        setHasReferralCode(false);
      }
    };
    checkAdminStatus();
  }, [currentUser]);

  // Fetch user balance with auto-refresh every 1 minute
  useEffect(() => {
    const fetchUserBalance = async () => {
      if (!currentUser?.uid) {
        setUserBalance(0);
        setIsLoadingBalance(false);
        return;
      }

      try {
        setIsLoadingBalance(true);
        const userEarnings = await getUserEarnings(currentUser.uid);
        setUserBalance(userEarnings?.availableBalance || 0);
      } catch (error) {
        console.error('Error fetching user balance:', error);
        setUserBalance(0);
      } finally {
        setIsLoadingBalance(false);
      }
    };

    // Initial fetch
    fetchUserBalance();

    // Set up auto-refresh every 1 minute (60000 milliseconds)
    const intervalId = setInterval(() => {
      fetchUserBalance();
    }, 60000);

    // Cleanup interval on unmount
    return () => clearInterval(intervalId);
  }, [currentUser]);

  // Subscribe to unread chat count and recent messages (both P2P and Brand)
  useEffect(() => {
    if (!currentUser?.uid) return;

    const unsubscribers: (() => void)[] = [];
    let p2pUnreadCount = 0;
    let brandUnreadCount = 0;
    let p2pMessages: any[] = [];
    let brandMessages: any[] = [];

    // Subscribe to P2P conversations
    const unsubP2PCount = subscribeToP2PUnreadCount(currentUser.uid, (count) => {
      p2pUnreadCount = count;
      setUnreadCount(p2pUnreadCount + brandUnreadCount);
    });
    unsubscribers.push(unsubP2PCount);

    const unsubP2PConvos = subscribeToP2PConversations(currentUser.uid, (convos) => {
      // Get P2P conversations with unread messages
      p2pMessages = convos
        .filter(c => c.unreadCount[currentUser.uid] > 0)
        .map(c => {
          const otherUserId = c.participants.find((p: string) => p !== currentUser.uid);
          const otherUser = c.participantsData[otherUserId];
          return {
            id: c.id,
            type: 'p2p' as const,
            otherUser: otherUser ? {
              id: otherUserId,
              displayName: otherUser.displayName,
              name: otherUser.name,
              avatar: otherUser.avatar
            } : undefined,
            lastMessage: c.lastMessage?.text || 'Media file',
            unreadCount: c.unreadCount[currentUser.uid] || 0,
            timestamp: new Date(c.updatedAt)
          };
        });
      
      // Merge and sort all messages
      const merged = [...p2pMessages, ...brandMessages]
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 5); // Show top 5 recent messages
      setRecentMessages(merged);
    });
    unsubscribers.push(unsubP2PConvos);

    // Subscribe to Brand conversations
    const unsubBrandConvos = subscribeToBrandConversations(currentUser.uid, (convos) => {
      // Count unread brand messages
      brandUnreadCount = convos.reduce((sum, c) => {
        return sum + (c.unreadBy === 'user' ? c.unreadCount : 0);
      }, 0);
      setUnreadCount(p2pUnreadCount + brandUnreadCount);

      // Get brand conversations with unread messages
      brandMessages = convos
        .filter(c => c.unreadBy === 'user' && c.unreadCount > 0)
        .map(c => ({
          id: c.id,
          type: 'brand' as const,
          brandData: {
            brandId: c.brandId,
            brandName: c.brandName,
            brandLogo: c.brandLogo
          },
          lastMessage: c.lastMessage || 'New message',
          unreadCount: c.unreadCount,
          timestamp: c.lastMessageTime
        }));
      
      // Merge and sort all messages
      const merged = [...p2pMessages, ...brandMessages]
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 5); // Show top 5 recent messages
      setRecentMessages(merged);
    });
    unsubscribers.push(unsubBrandConvos);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (mobileOpen) {
      document.documentElement.classList.add('overflow-hidden', 'touch-none');
    } else {
      document.documentElement.classList.remove('overflow-hidden', 'touch-none');
    }
  }, [mobileOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setShowGlobalSearchDropdown(false);
        setShowNotificationDropdown(false);
        setShowProfileDropdown(false);
        setShowMobileSearchBar(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Close header dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target as Node)) {
        setShowNotificationDropdown(false);
      }
      if (globalSearchRef.current && !globalSearchRef.current.contains(event.target as Node)) {
        setShowGlobalSearchDropdown(false);
      }
    };

    if (showProfileDropdown || showNotificationDropdown || showGlobalSearchDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileDropdown, showNotificationDropdown, showGlobalSearchDropdown]);

  const toggleMobile = () => setMobileOpen(o => !o);

  const handleNavClick = (route: Route) => {
    if ((route === 'dashboard' || route === 'earnings-dashboard') && !isLoggedIn) {
      navigateWithScroll('auth', 'login');
    } else {
      navigateWithScroll(route);
    }
    setMobileOpen(false);
  };

  const handleProfileClick = () => {
    if (isAdmin) {
      navigateWithScroll('admin-dashboard');
    } else {
      navigateWithScroll('profile');
    }
    setMobileOpen(false);
  };

  const handleBottomNavClick = (route: Route, authRequired?: boolean) => {
    if (authRequired && !isLoggedIn) {
      navigateWithScroll('auth');
    } else if (route === 'profile') {
      if (isAdmin) {
        navigateWithScroll('admin-dashboard');
      } else {
        navigateWithScroll('profile');
      }
    } else if (route === 'messages') {
      handleMessagesClick();
    } else {
      navigateWithScroll(route);
    }
  };

  const handleMessagesClick = () => {
    if (!isLoggedIn) {
      navigateWithScroll('auth', 'login');
      return;
    }

    if (brand && brand.status !== 'frozen') {
      navigateWithScroll('brand-messages');
    } else {
      navigateWithScroll('messages');
    }
  };

  const ThemeSelector = () => (
    <div className="flex items-center gap-2">
      <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded-full bg-[--color-bg-secondary]/70 backdrop-blur-sm">
        {themeSwatches.map(ts => (
          <motion.button
            key={ts.value}
            onClick={() => setCurrentTheme(ts.value)}
            className={`w-4 h-4 md:w-6 md:h-6 rounded-full transition-all border border-transparent ${currentTheme === ts.value
              ? 'ring-2 ring-[--color-primary] ring-offset-2 ring-offset-[--color-bg-secondary]'
              : 'hover:ring-2 hover:ring-[--color-primary]/50'
              } ${ts.colorClass}`}
            aria-label={`${ts.label} theme`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          />
        ))}
      </div>
      <motion.button
        onClick={() => {
          const order: Theme[] = ['light', 'dark'];
          const idx = order.indexOf(currentTheme);
          const next = order[(idx + 1) % order.length];
          setCurrentTheme(next);
        }}
        whileTap={{ scale: 0.9 }}
        className="md:hidden relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[--color-bg-secondary]/70 backdrop-blur-sm border border-white/10 hover:border-[--color-primary]/50 transition"
        aria-label="Cycle theme"
      >
        <Sparkles className="w-5 h-5 text-[--color-primary]" />
        <span className="sr-only">Change theme</span>
      </motion.button>
    </div>
  );

  return (
    <>
      <style>{`
        @supports (height: 100dvh) {
          .mobile-sidebar {
            height: 100dvh !important;
            max-height: 100dvh !important;
          }
        }
        @supports not (height: 100dvh) {
          .mobile-sidebar {
            height: 100vh !important;
            max-height: 100vh !important;
          }
        }
        /* Fix for iOS Safari */
        @media screen and (max-width: 768px) {
          .mobile-sidebar {
            height: 100vh !important;
            height: calc(var(--vh, 1vh) * 100) !important;
          }
        }
      `}</style>
      <header
        className={[
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          currentRoute !== 'home' || isScrolled
            ? 'bg-white/95 dark:bg-[#0D1527]/95 backdrop-blur-md border-b border-[#E5EAF2] dark:border-slate-800 shadow-[0_1px_3px_rgba(8,20,64,0.05)]'
            : 'bg-transparent',
        ].join(' ')}
        role="banner"
      >
        <div className="mx-auto max-w-[1400px] px-3 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-2">
          <motion.button
            onClick={() => {
              navigateWithScroll('home');
              setMobileOpen(false);
            }}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 group focus:outline-none cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
              <img 
                src="/images/quick-actions/badge-discover-3d.svg" 
                alt="FOGSLY 3D Logo" 
                className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,82,255,0.25)]" 
              />
            </div>
            <span className="text-lg xl:text-xl font-bold tracking-tight bg-gradient-to-r from-[--color-primary] to-[--color-accent] bg-clip-text text-transparent">
              FOGSLY
            </span>
          </motion.button>

          <nav className="hidden md:flex items-center gap-3.5 lg:gap-5 shrink-0" aria-label="Primary">
            {/* Home */}
            <motion.button
              onClick={() => handleNavClick('home')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer ${
                currentRoute === 'home'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[#489fff]'
              }`}
            >
              Home
              {currentRoute === 'home' && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>

            {/* Jobs */}
            <motion.button
              onClick={() => handleNavClick('fog-jobs')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer ${
                currentRoute === 'fog-jobs' || currentRoute === 'jobs'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[#489fff]'
              }`}
            >
              Jobs
              {(currentRoute === 'fog-jobs' || currentRoute === 'jobs') && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>

            {/* Events */}
            <motion.button
              onClick={() => handleNavClick('events')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer ${
                currentRoute === 'events'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[#489fff]'
              }`}
            >
              Events
              {currentRoute === 'events' && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>

            {/* Community */}
            <motion.button
              onClick={() => handleNavClick('community')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer ${
                currentRoute === 'community'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[#489fff]'
              }`}
            >
              Community
              {currentRoute === 'community' && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>

            {/* Ecosystem Modules Mega-Dropdown Trigger */}
            <div
              className="relative"
              onMouseEnter={openModulesMenu}
              onMouseLeave={closeModulesMenuDelayed}
            >
              <button
                type="button"
                onClick={() => setShowModulesDropdown((v) => !v)}
                className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors py-1 cursor-pointer ${
                  showModulesDropdown
                    ? 'text-[#489fff] font-semibold'
                    : 'text-[--color-text-primary]/80 hover:text-[#489fff]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Ecosystem</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showModulesDropdown ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Profile */}
            <motion.button
              onClick={() => handleNavClick('profile')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer whitespace-nowrap ${
                currentRoute === 'profile' || currentRoute === 'public-profile'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[--color-primary]'
              }`}
            >
              Profile
              {(currentRoute === 'profile' || currentRoute === 'public-profile') && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>

            {/* Dashboard */}
            <motion.button
              onClick={() => handleNavClick('dashboard')}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`relative text-sm font-medium transition-colors py-1 cursor-pointer ${
                currentRoute === 'dashboard'
                  ? 'text-[#489fff] font-bold'
                  : 'text-[--color-text-primary]/80 hover:text-[--color-primary]'
              }`}
            >
              Dashboard
              {currentRoute === 'dashboard' && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#489fff] to-[#081440] rounded-full"
                />
              )}
            </motion.button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop Global Search Bar (Jobs, Community Discussions, Upcoming Events) */}
            <div ref={globalSearchRef} className="hidden xl:block relative w-48 2xl:w-60">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-global-search-input="true"
                  value={globalSearchQuery}
                  onFocus={() => setShowGlobalSearchDropdown(true)}
                  onChange={(e) => {
                    setGlobalSearchQuery(e.target.value);
                    setShowGlobalSearchDropdown(true);
                  }}
                  placeholder="Search jobs, discussions, events..."
                  aria-label="Global search for jobs, community discussions, and upcoming events"
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-full bg-[#F5F7FB] dark:bg-slate-800/90 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF] transition-colors"
                />
                {globalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <AnimatePresence>
                {showGlobalSearchDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-[110]"
                  >
                    <div className="px-3.5 py-2 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>{globalSearchQuery.trim() ? 'Search Results' : 'Quick Discovery'}</span>
                      <span>Jobs · Community · Events</span>
                    </div>
                    <div className="max-h-96 overflow-y-auto no-scrollbar divide-y divide-[#E5EAF2] dark:divide-slate-800">
                      {globalSearchResults.jobs.length === 0 &&
                      globalSearchResults.discussions.length === 0 &&
                      globalSearchResults.events.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                          No matching jobs, discussions, or events for &ldquo;{globalSearchQuery}&rdquo;.
                        </div>
                      ) : (
                        <>
                          {globalSearchResults.jobs.length > 0 && (
                            <div className="p-2">
                              <div className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                <Briefcase className="w-3 h-3 text-[#2563EB] dark:text-[#489FFF]" />
                                <span>Fog Jobs</span>
                              </div>
                              {globalSearchResults.jobs.map((job) => (
                                <button
                                  key={job.id}
                                  type="button"
                                  onClick={() => {
                                    setShowGlobalSearchDropdown(false);
                                    setGlobalSearchQuery('');
                                    navigateWithScroll('fog-jobs');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5F7FB] dark:hover:bg-slate-800/80 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                                    {job.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {job.companyName} · {job.jobType} · {job.location}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}

                          {globalSearchResults.discussions.length > 0 && (
                            <div className="p-2">
                              <div className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                <MessageSquare className="w-3 h-3 text-[#2563EB] dark:text-[#489FFF]" />
                                <span>Community Discussions</span>
                              </div>
                              {globalSearchResults.discussions.map((post) => (
                                <button
                                  key={post.id}
                                  type="button"
                                  onClick={() => {
                                    setShowGlobalSearchDropdown(false);
                                    setGlobalSearchQuery('');
                                    navigateWithScroll('community');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5F7FB] dark:hover:bg-slate-800/80 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                                    {post.title || post.content}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {post.author.name} · {post.category}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}

                          {globalSearchResults.events.length > 0 && (
                            <div className="p-2">
                              <div className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                <Calendar className="w-3 h-3 text-[#2563EB] dark:text-[#489FFF]" />
                                <span>Upcoming Events</span>
                              </div>
                              {globalSearchResults.events.map((ev) => (
                                <button
                                  key={ev.id}
                                  type="button"
                                  onClick={() => {
                                    setShowGlobalSearchDropdown(false);
                                    setGlobalSearchQuery('');
                                    navigateWithScroll('events');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5F7FB] dark:hover:bg-slate-800/80 transition-colors"
                                >
                                  <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                                    {ev.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {ev.date || ev.startDate} · {ev.type} · {ev.organizerName}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile / Tablet Global Search Toggle */}
            <button
              type="button"
              onClick={() => {
                setShowMobileSearchBar((v) => !v);
                setShowNotificationDropdown(false);
                setTimeout(() => mobileSearchInputRef.current?.focus(), 60);
              }}
              aria-label="Search jobs, discussions, and events"
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center bg-[#F5F7FB] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {isLoggedIn && (
              <Button
                size="sm"
                onClick={() => handleNavClick('fog-coins')}
                className="hidden sm:block bg-[--color-badge-herobg] text-[--color-badge-text] rounded-[34px] text-xs md:text-md px-3 py-1 font-bold cursor-pointer"
              >
                {isLoadingBalance ? 'Loading...' : `Wallet: ${formatFog(userBalance)}`}
              </Button>
            )}
            <PWAInstallButton variant="header" />
            <ThemeSelector />
            {onOpenShortcuts && (
              <button
                type="button"
                onClick={onOpenShortcuts}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="hidden sm:inline-flex w-8 h-8 rounded-full items-center justify-center bg-[#F5F7FB] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors text-xs font-bold shrink-0 cursor-pointer"
              >
                ?
              </button>
            )}

            {/* Activity Notification Bell Dropdown (Desktop & Mobile) */}
            <div className="relative" ref={notificationDropdownRef}>
              <motion.button
                type="button"
                onClick={() => {
                  setShowNotificationDropdown((v) => !v);
                  setShowGlobalSearchDropdown(false);
                  setShowMobileSearchBar(false);
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[#F5F7FB] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white relative hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                aria-label="Recent activity notifications"
                title="Notifications"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadActivityCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#2563EB] rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-white dark:border-[#0D1527] tabular-nums">
                    {unreadActivityCount > 9 ? '9+' : unreadActivityCount}
                  </span>
                )}
              </motion.button>

              {/* Recent Activity Notification Dropdown */}
              <AnimatePresence>
                {showNotificationDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-[110]"
                  >
                    <div className="px-3.5 py-3 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-[#081440] dark:text-white">
                          Recent Activity
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Comments, job updates, and upcoming events
                        </p>
                      </div>
                      {unreadActivityCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllActivityRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline shrink-0"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto no-scrollbar divide-y divide-[#E5EAF2] dark:divide-slate-800">
                      {activityNotifications.map((item) => {
                        const Icon =
                          item.category === 'job'
                            ? Briefcase
                            : item.category === 'event'
                            ? Calendar
                            : MessageSquare;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              markActivityRead(item.id);
                              setShowNotificationDropdown(false);
                              navigateWithScroll(item.route);
                            }}
                            className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors hover:bg-[#F5F7FB] dark:hover:bg-slate-800/70 ${
                              !item.read ? 'bg-[#EFF6FF]/60 dark:bg-[#13223F]/40' : ''
                            }`}
                          >
                            <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] text-[#2563EB] dark:text-[#489FFF] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-[#081440] dark:text-white truncate">
                                  {item.title}
                                </p>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {item.timeAgo}
                                </span>
                              </div>
                              <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                                {item.description}
                              </p>
                            </div>
                            {!item.read && (
                              <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#489FFF] shrink-0 mt-2" />
                            )}
                          </button>
                        );
                      })}

                      {isLoggedIn && recentMessages.length > 0 && (
                        <>
                          <div className="px-3.5 py-1.5 bg-[#F8FAFC] dark:bg-slate-900/60 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Unread Messages
                          </div>
                          {recentMessages.map((message) => {
                            if (message.type === 'p2p' && message.otherUser) {
                              return (
                                <button
                                  key={message.id}
                                  type="button"
                                  onClick={() => {
                                    setShowNotificationDropdown(false);
                                    navigate('messages', { selectedUserId: message.otherUser!.id });
                                  }}
                                  className="w-full px-3.5 py-2.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800/70 transition-colors flex items-start gap-3 text-left"
                                >
                                  <div className="w-8 h-8 rounded-full bg-[#081440] dark:bg-[#489FFF] flex items-center justify-center text-white dark:text-[#081440] text-xs font-bold shrink-0 overflow-hidden">
                                    {message.otherUser.avatar ? (
                                      <img src={message.otherUser.avatar} alt={message.otherUser.name} className="w-full h-full object-cover" />
                                    ) : (
                                      message.otherUser.displayName?.charAt(0)?.toUpperCase() ||
                                      message.otherUser.name?.charAt(0)?.toUpperCase() ||
                                      '?'
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="font-semibold text-xs text-[#081440] dark:text-white truncate">
                                        {message.otherUser.displayName || message.otherUser.name}
                                      </p>
                                      {message.unreadCount > 0 && (
                                        <span className="px-1.5 py-0.5 bg-[#2563EB] rounded-full text-white font-bold text-[10px]">
                                          {message.unreadCount}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                      {message.lastMessage}
                                    </p>
                                  </div>
                                </button>
                              );
                            }
                            if (message.type === 'brand' && message.brandData) {
                              return (
                                <button
                                  key={message.id}
                                  type="button"
                                  onClick={() => {
                                    setShowNotificationDropdown(false);
                                    navigate('messages', { brandId: message.brandData!.brandId });
                                  }}
                                  className="w-full px-3.5 py-2.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800/70 transition-colors flex items-start gap-3 text-left"
                                >
                                  <div className="w-8 h-8 rounded-full bg-[#081440] dark:bg-[#489FFF] flex items-center justify-center text-white dark:text-[#081440] text-xs font-bold shrink-0 overflow-hidden">
                                    {message.brandData.brandLogo ? (
                                      <img src={message.brandData.brandLogo} alt={message.brandData.brandName} className="w-full h-full object-cover" />
                                    ) : (
                                      message.brandData.brandName.charAt(0).toUpperCase()
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="font-semibold text-xs text-[#081440] dark:text-white truncate">
                                        {message.brandData.brandName}
                                      </p>
                                      {message.unreadCount > 0 && (
                                        <span className="px-1.5 py-0.5 bg-[#2563EB] rounded-full text-white font-bold text-[10px]">
                                          {message.unreadCount}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                      {message.lastMessage}
                                    </p>
                                  </div>
                                </button>
                              );
                            }
                            return null;
                          })}
                        </>
                      )}
                    </div>

                    <div className="px-3.5 py-2.5 border-t border-[#E5EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotificationDropdown(false);
                          navigateWithScroll('community');
                        }}
                        className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                      >
                        Open Community Feed
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotificationDropdown(false);
                          navigateWithScroll('fog-jobs');
                        }}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#081440] dark:hover:text-white"
                      >
                        View Fog Jobs
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="hidden md:flex items-center gap-2">
              {isLoggedIn ? (
                <>

                  {/* 3-Lines Account & Quick Actions Menu (next to Notifications) */}
                  <div ref={profileDropdownRef} className="relative">
                    <motion.button
                      type="button"
                      onClick={() => setShowProfileDropdown((prev) => !prev)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.94 }}
                      aria-label="Open account menu"
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[#F5F7FB] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                    >
                      <Menu className="w-[18px] h-[18px]" />
                    </motion.button>

                    <AnimatePresence>
                      {showProfileDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-2xl shadow-2xl py-1.5 z-[100] text-xs"
                        >
                          <div className="px-3.5 py-2.5 border-b border-[#E5EAF2] dark:border-slate-800">
                            <div className="font-bold text-[#081440] dark:text-white truncate">
                              {currentUser?.displayName || currentUser?.email?.split('@')[0] || 'FOGSLY Member'}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {currentUser?.email || 'Active session'}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              handleProfileClick();
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors text-left font-medium"
                          >
                            <UserCircle className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                            <span>Profile</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              navigateWithScroll('messages');
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors text-left font-medium"
                          >
                            <MessageCircle className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                            <span>Messages</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              navigateWithScroll('community');
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors text-left font-medium"
                          >
                            <Users className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                            <span>Community</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              handleProfileClick();
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors text-left font-medium"
                          >
                            <Settings className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                            <span>Settings</span>
                          </button>

                          <div className="my-1 border-t border-[#E5EAF2] dark:border-slate-800" />

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              navigateWithScroll('auth', 'login');
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#081440] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 transition-colors text-left font-medium"
                          >
                            <ArrowLeftRight className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                            <span>Switch Account</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileDropdown(false);
                              onLogout();
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-left font-semibold"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <>
                  <Button variant="ghost" onClick={() => navigateWithScroll('auth', 'login')}>
                    <LogIn className="w-4 h-4" /> Log In
                  </Button>
                  <Button onClick={() => navigateWithScroll('auth', 'signup')}>
                    <span>Sign Up</span>
                  </Button>
                </>
              )}
            </div>

            <div className="flex md:hidden items-center gap-1 shrink-0">
              {!isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => navigateWithScroll('auth', 'login')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Sign In</span>
                </button>
              ) : (
                <>
                  {/* Messages Icon for Mobile - Next to hamburger menu */}
                  {/* <motion.button
                    onClick={handleMessagesClick}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    className="w-9 h-9 rounded-full flex items-center justify-center bg-[--color-bg-secondary]/70 border border-white/10"
                    disabled={brandLoading}
                    title={brandLoading ? 'Loading...' : 'Messages'}
                  >
                    {brandLoading ? (
                      <Loader2 className="w-4 h-4 text-[--color-text-primary] animate-spin" />
                    ) : (
                      <MessageCircle className="w-4 h-4 text-[--color-text-primary]" />
                    )}
                  </motion.button> */}
                </>
              )}
              <motion.button
                onClick={toggleMobile}
                aria-expanded={mobileOpen}
                aria-label="Toggle menu"
                whileTap={{ scale: 0.9 }}
                className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/10 bg-[--color-bg-secondary]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Expandable Global Search Panel */}
        <AnimatePresence>
          {showMobileSearchBar && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-[#E5EAF2] dark:border-slate-800 bg-white dark:bg-[#0D1527] px-4 py-3 shadow-lg overflow-hidden"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Search jobs, community discussions, events..."
                  className="w-full pl-10 pr-8 py-2 text-xs rounded-full bg-[#F5F7FB] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#081440] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (globalSearchQuery) setGlobalSearchQuery('');
                    else setShowMobileSearchBar(false);
                  }}
                  aria-label="Close search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-2.5 max-h-72 overflow-y-auto no-scrollbar divide-y divide-[#E5EAF2] dark:divide-slate-800">
                {globalSearchResults.jobs.length === 0 &&
                globalSearchResults.discussions.length === 0 &&
                globalSearchResults.events.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    No results found for &ldquo;{globalSearchQuery}&rdquo;.
                  </div>
                ) : (
                  <>
                    {globalSearchResults.jobs.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-1.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Fog Jobs
                        </div>
                        {globalSearchResults.jobs.map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => {
                              setShowMobileSearchBar(false);
                              setGlobalSearchQuery('');
                              navigateWithScroll('fog-jobs');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                          >
                            <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                              {job.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {job.companyName} · {job.jobType}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {globalSearchResults.discussions.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-1.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Community Discussions
                        </div>
                        {globalSearchResults.discussions.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => {
                              setShowMobileSearchBar(false);
                              setGlobalSearchQuery('');
                              navigateWithScroll('community');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                          >
                            <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                              {post.title || post.content}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {post.author.name} · {post.category}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {globalSearchResults.events.length > 0 && (
                      <div className="py-1.5">
                        <div className="px-1.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Upcoming Events
                        </div>
                        {globalSearchResults.events.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setShowMobileSearchBar(false);
                              setGlobalSearchQuery('');
                              navigateWithScroll('events');
                            }}
                            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                          >
                            <div className="text-xs font-semibold text-[#081440] dark:text-white truncate">
                              {ev.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {ev.date || ev.startDate} · {ev.type}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Sidebar */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                key="backdrop"
                className="fixed inset-0 z-40 bg-black/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
              />
              <motion.div
                key="panel"
                className="mobile-sidebar fixed top-0 right-0 bottom-0 z-50 w-[80%] max-w-sm bg-[--color-bg-primary] border-l border-[--color-border] flex flex-col overflow-hidden"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              >
                <div className="h-16 flex items-center justify-between px-5 border-b border-[--color-border] flex-shrink-0">
                  <button
                    onClick={() => {
                      navigateWithScroll('home');
                      setMobileOpen(false);
                    }}
                    className="text-lg font-bold bg-gradient-to-r from-[--color-primary] to-[--color-accent] bg-clip-text text-transparent"
                  >
                    FOGSLY
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setMobileOpen(false)}
                    className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-white/5"
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6 min-h-0">
                  <ul className="space-y-2">
                    {mobileSidebarLinks.map(link => (
                      <li key={link.label}>
                        <motion.button
                          onClick={() => handleNavClick(link.route)}
                          whileTap={{ scale: 0.97 }}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-left hover:bg-white/[0.06] text-[--color-text-primary]"
                        >
                          {link.icon}
                          {link.label}
                        </motion.button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Auth Buttons inside Sidebar - Always visible at bottom */}
                <div className="flex-shrink-0 p-5 border-t border-[--color-border] space-y-3 bg-[--color-bg-primary]"
                  style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
                >
                  {isLoggedIn ? (
                    <>
                      <Button
                        variant="ghost"
                        className="w-full flex items-center justify-center gap-2"
                        onClick={onLogout}
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full flex items-center justify-center gap-2"
                        onClick={handleProfileClick}
                      >
                        <User className="w-4 h-4" /> Profile
                      </Button>

                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        className="w-full flex items-center justify-center gap-2"
                        onClick={() => {
                          navigateWithScroll('auth', 'login');
                          setMobileOpen(false);
                        }}
                      >
                        <LogIn className="w-4 h-4" /> Log In
                      </Button>
                      <Button
                        className="w-full"
                        onClick={() => {
                          navigateWithScroll('auth', 'signup');
                          setMobileOpen(false);
                        }}
                      >
                        Sign Up
                      </Button>
                    </>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>
      <ModulesDropdown
        visible={showModulesDropdown}
        navigate={(route) => handleNavClick(route)}
        onClose={() => setShowModulesDropdown(false)}
        onMouseEnter={openModulesMenu}
        onMouseLeave={closeModulesMenuDelayed}
      />
      <div className="h-16" />

      {/* Mobile Bottom Navigation */}
      {enableBottomMobileBar && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40">
          <div className="bg-[--color-bg-primary]/95 backdrop-blur-md border-t border-[--color-border] px-2 py-1"
            style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-around">
              {bottomNavItems.map((item) => {
                const isActive =
                  currentRoute === item.route ||
                  (item.route === 'fog-jobs' && currentRoute === 'jobs');

                return (
                  <motion.button
                    key={item.route}
                    onClick={() => handleBottomNavClick(item.route)}
                    whileTap={{ scale: 0.9 }}
                    className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[60px] ${isActive
                      ? 'text-[--color-primary] bg-[--color-primary]/10'
                      : 'text-[--color-text-secondary] hover:text-[--color-primary] hover:bg-[--color-bg-secondary]/50'
                      }`}
                  >
                    <div className={`transition-transform ${isActive ? 'scale-110' : ''}`}>
                      <div className={`w-5 h-5 ${isActive ? 'text-[--color-primary]' : ''}`}>
                        {item.icon}
                      </div>
                    </div>
                    <span className={`text-xs font-medium ${isActive ? 'text-[--color-primary]' : ''}`}>
                      {item.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;

