import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Link2,
  MapPin,
  MessageSquare,
  Palette,
  Pin,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Route } from '../types';
import { User as AppUser } from '../types/user';
import {
  CommunityAuthor,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityFollow,
  CommunityPost,
  OpportunityRating,
} from '../components/community/types';
import {
  COLLECTIONS,
  loadCachedCollection,
  loadSeedDefaults,
  cacheCollectionLocally,
} from '../services/communityService';
import { MemberAvatar } from '../components/community/MemberAvatar';
import { MemberNftBannerCard, MemberRankBadge } from '../components/community/MemberRankBadge';
import { formatRelativeTime, getTotalReactions } from '../components/community/communityData';

interface FogslyProfilePageProps {
  navigate: (route: Route | string) => void;
  currentUser: AppUser | null;
  targetUserId?: string | null;
}

type ProfileTab = 'overview' | 'activity' | 'credentials' | 'network';
type AvailabilityStatus = 'open_to_work' | 'freelance' | 'hiring' | 'mentoring' | 'focused';

interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  verified?: boolean;
}

interface EducationEntry {
  id: string;
  school: string;
  degree: string;
  period: string;
}

interface PortfolioEntry {
  id: string;
  title: string;
  category: string;
  metric: string;
  summary: string;
  url?: string;
  tags: string[];
}

interface ExtendedProfileData {
  coverTheme: 'navy' | 'ocean' | 'slate' | 'emerald' | 'indigo';
  availability: AvailabilityStatus;
  name: string;
  headline: string;
  company: string;
  location: string;
  website: string;
  hourlyRate: string;
  bio: string;
  skills: string[];
  endorsements: Record<string, string[]>; // skill -> array of endorser userIds
  featuredPostIds: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  portfolio: PortfolioEntry[];
}

const COVER_THEMES: Record<
  ExtendedProfileData['coverTheme'],
  { label: string; className: string }
> = {
  navy: {
    label: 'Executive Navy',
    className: 'bg-gradient-to-r from-[#081440] via-[#0F246B] to-[#1D4ED8]',
  },
  ocean: {
    label: 'Fogsly Blueprint',
    className: 'bg-gradient-to-r from-[#0B1D51] via-[#1E40AF] to-[#3B82F6]',
  },
  slate: {
    label: 'Graphite Studio',
    className: 'bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#334155]',
  },
  emerald: {
    label: 'Growth Emerald',
    className: 'bg-gradient-to-r from-[#062E2B] via-[#0F5132] to-[#059669]',
  },
  indigo: {
    label: 'Deep Indigo',
    className: 'bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#2563EB]',
  },
};

const AVAILABILITY_META: Record<
  AvailabilityStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  open_to_work: {
    label: 'Open to Work',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    dotClass: 'bg-emerald-500',
  },
  freelance: {
    label: 'Available for Freelance',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
    dotClass: 'bg-sky-500',
  },
  hiring: {
    label: 'Hiring & Collaborating',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
    dotClass: 'bg-indigo-500',
  },
  mentoring: {
    label: 'Open to Mentoring',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    dotClass: 'bg-amber-500',
  },
  focused: {
    label: 'Building in Focus Mode',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dotClass: 'bg-slate-400',
  },
};

function buildDefaultProfile(member: CommunityAuthor): ExtendedProfileData {
  const isSelf = member.id === 'preview-you' || Boolean(member.isCurrentUser);
  const skills =
    member.skills && member.skills.length > 0
      ? member.skills
      : ['Product Strategy', 'UI/UX Design', 'React & TypeScript', 'Growth Systems'];

  const endorsements: Record<string, string[]> = {};
  skills.forEach((sk, idx) => {
    endorsements[sk] = idx === 0 ? ['user-ali-hassan', 'user-ayesha-malik', 'user-bilal-raza'] : idx === 1 ? ['user-ali-hassan', 'user-sana-khan'] : ['user-ayesha-malik'];
  });

  return {
    coverTheme: 'navy',
    availability: isSelf ? 'freelance' : 'open_to_work',
    name: member.name || 'FOGSLY Member',
    headline: member.headline || 'Builder & Professional on FOGSLY',
    company: member.company || 'FOGSLY Ecosystem',
    location: member.location || 'Lahore, Pakistan · Remote',
    website: 'https://fogsly.com',
    hourlyRate: isSelf ? '$45 / hr' : 'Open to discuss',
    bio:
      member.bio ||
      'Building high-signal digital products, collaborating across verified freelance opportunities, and sharing practical playbooks with the FOGSLY community.',
    skills,
    endorsements,
    featuredPostIds: [],
    experience: [
      {
        id: 'exp-1',
        role: member.headline || 'Lead Product Builder',
        company: member.company || 'FOGSLY Studio',
        period: '2024 – Present',
        location: member.location || 'Remote',
        summary:
          'Shipping web platforms, coordinating cross-functional product sprints, and mentoring early-stage builders across the ecosystem.',
        verified: true,
      },
      {
        id: 'exp-2',
        role: 'Independent Specialist & Contributor',
        company: 'Verified Freelance Network',
        period: '2022 – 2024',
        location: 'Hybrid',
        summary:
          'Delivered client portals, SaaS dashboards, and growth workflows with consistent 5-star client feedback.',
        verified: false,
      },
    ],
    education: [
      {
        id: 'edu-1',
        school: member.company && member.company.includes('FAST') ? member.company : 'National University of Sciences & Technology',
        degree: 'B.S. Computer Science & Product Engineering',
        period: '2019 – 2023',
      },
    ],
    portfolio: [
      {
        id: 'port-1',
        title: 'FOGSLY Community & Career Hub Architecture',
        category: 'Product & Frontend',
        metric: '+42% engagement',
        summary: 'Designed and shipped a unified networking, Q&A, and opportunity discovery feed with zero-friction mobile navigation.',
        url: 'https://fogsly.com',
        tags: ['React', 'TypeScript', 'Design Systems'],
      },
      {
        id: 'port-2',
        title: 'Verified Opportunity Matching Workflow',
        category: 'Growth & UX',
        metric: '4.9 ★ rating',
        summary: 'Built end-to-end job & event attachment cards linking community discussions directly to live applications.',
        tags: ['UX Research', 'Accessibility', 'Product'],
      },
    ],
  };
}

export default function FogslyProfilePage({
  navigate,
  currentUser,
  targetUserId,
}: FogslyProfilePageProps) {
  const defaults = useMemo(() => loadSeedDefaults(), []);
  const selfId = currentUser?.uid || 'preview-you';

  const resolvedTargetId = targetUserId || selfId;
  const isOwnProfile = resolvedTargetId === selfId;

  // Load community collections from localStorage / seed defaults so Profile & Community stay synced
  const posts = useMemo(
    () => loadCachedCollection<CommunityPost[]>('posts', defaults.posts),
    [defaults.posts]
  );
  const comments = useMemo(
    () => loadCachedCollection<CommunityComment[]>('comments', defaults.comments),
    [defaults.comments]
  );
  const ratings = useMemo(
    () => loadCachedCollection<OpportunityRating[]>('ratings', defaults.ratings),
    [defaults.ratings]
  );

  const [follows, setFollows] = useState<CommunityFollow[]>(() =>
    loadCachedCollection<CommunityFollow[]>('follows', [])
  );
  const [connections, setConnections] = useState<CommunityConnectionRecord[]>(() =>
    loadCachedCollection<CommunityConnectionRecord[]>('connections', [])
  );

  const allMembers: CommunityAuthor[] = useMemo(() => {
    const cachedMembers = loadCachedCollection<CommunityAuthor[]>('members', defaults.members);
    const list = [...cachedMembers];
    defaults.members.forEach((m) => {
      if (!list.some((x) => x.id === m.id)) list.push(m);
    });
    // Ensure self exists
    if (!list.some((m) => m.id === selfId)) {
      const name = currentUser?.displayName || currentUser?.name || 'You';
      list.unshift({
        id: selfId,
        username: name.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'you',
        name,
        headline: 'Community Member & Builder',
        role: 'user',
        rank: typeof currentUser?.rank === 'number' ? currentUser.rank : 6,
        avatar:
          currentUser?.photoURL ||
          `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=081440&textColor=ffffff`,
        verified: true,
        location: 'Pakistan · Remote',
        company: 'FOGSLY',
        skills: ['Product Strategy', 'Frontend Engineering', 'UI/UX Design', 'Growth'],
        interests: ['AI', 'Startups', 'Career'],
        isCurrentUser: true,
      });
    }
    return list;
  }, [defaults.members, selfId, currentUser]);

  const targetMember: CommunityAuthor = useMemo(() => {
    return (
      allMembers.find((m) => m.id === resolvedTargetId || m.username === resolvedTargetId) ||
      allMembers[0]
    );
  }, [allMembers, resolvedTargetId]);

  const storageKey = `fogsly_rich_profile_v1_${targetMember.id}`;

  const [profile, setProfile] = useState<ExtendedProfileData>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return buildDefaultProfile(targetMember);
  });

  // Reload if targetMember changes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`fogsly_rich_profile_v1_${targetMember.id}`);
      if (raw) {
        setProfile(JSON.parse(raw));
        return;
      }
    } catch {
      // ignore
    }
    setProfile(buildDefaultProfile(targetMember));
  }, [targetMember]);

  const persistProfile = (next: ExtendedProfileData) => {
    setProfile(next);
    try {
      localStorage.setItem(`fogsly_rich_profile_v1_${targetMember.id}`, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [previewAsVisitor, setPreviewAsVisitor] = useState(false);
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [addingExperience, setAddingExperience] = useState(false);
  const [expDraft, setExpDraft] = useState({ role: '', company: '', period: '', location: '', summary: '' });
  const [addingPortfolio, setAddingPortfolio] = useState(false);
  const [portDraft, setPortDraft] = useState({ title: '', category: '', metric: '', summary: '', url: '', tags: '' });
  const [editDraft, setEditDraft] = useState<ExtendedProfileData>(profile);

  useEffect(() => {
    setEditDraft(profile);
  }, [profile]);

  const canEdit = isOwnProfile && !previewAsVisitor;

  // Derived network & post stats
  const memberPosts = useMemo(
    () =>
      posts
        .filter((p) => p.authorId === targetMember.id && p.status === 'approved')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [posts, targetMember.id]
  );

  const memberComments = useMemo(
    () => comments.filter((c) => c.authorId === targetMember.id && !c.isDeleted),
    [comments, targetMember.id]
  );

  const totalReactionsReceived = useMemo(
    () => memberPosts.reduce((sum, p) => sum + getTotalReactions(p.reactionCounts), 0),
    [memberPosts]
  );

  const followersList = useMemo(() => {
    const ids = new Set(follows.filter((f) => f.followingId === targetMember.id).map((f) => f.followerId));
    return allMembers.filter((m) => ids.has(m.id));
  }, [follows, targetMember.id, allMembers]);

  const connectionsList = useMemo(() => {
    const ids = new Set<string>();
    connections.forEach((c) => {
      if (c.status === 'accepted') {
        if (c.senderId === targetMember.id) ids.add(c.receiverId);
        if (c.receiverId === targetMember.id) ids.add(c.senderId);
      }
    });
    return allMembers.filter((m) => ids.has(m.id));
  }, [connections, targetMember.id, allMembers]);

  const isFollowing = useMemo(
    () => follows.some((f) => f.followerId === selfId && f.followingId === targetMember.id),
    [follows, selfId, targetMember.id]
  );

  const connectionRecord = useMemo(
    () =>
      connections.find(
        (c) =>
          (c.status === 'accepted' || c.status === 'pending') &&
          ((c.senderId === selfId && c.receiverId === targetMember.id) ||
            (c.senderId === targetMember.id && c.receiverId === selfId))
      ),
    [connections, selfId, targetMember.id]
  );

  const totalEndorsements = useMemo(
    () => Object.values(profile.endorsements).reduce((sum, list) => sum + list.length, 0),
    [profile.endorsements]
  );

  // Profile completeness calculation
  const completenessChecks = useMemo(
    () => [
      { label: 'Headline', done: Boolean(profile.headline.trim()) },
      { label: 'Executive Bio', done: profile.bio.trim().length > 20 },
      { label: '3+ Skills', done: profile.skills.length >= 3 },
      { label: 'Experience', done: profile.experience.length > 0 },
      { label: 'Portfolio Project', done: profile.portfolio.length > 0 },
      { label: 'Location & Rate', done: Boolean(profile.location.trim() && profile.hourlyRate.trim()) },
    ],
    [profile]
  );
  const completenessPct = Math.round(
    (completenessChecks.filter((c) => c.done).length / completenessChecks.length) * 100
  );

  // Featured posts (either explicitly pinned or top 2 by reactions)
  const featuredPosts = useMemo(() => {
    if (profile.featuredPostIds.length > 0) {
      return memberPosts.filter((p) => profile.featuredPostIds.includes(p.id));
    }
    return memberPosts.slice(0, 2);
  }, [memberPosts, profile.featuredPostIds]);

  const handleToggleFollow = () => {
    const existing = follows.find((f) => f.followerId === selfId && f.followingId === targetMember.id);
    const next = existing
      ? follows.filter((f) => f.id !== existing.id)
      : [
          ...follows,
          {
            id: `follow-${selfId}-${targetMember.id}-${Date.now()}`,
            followerId: selfId,
            followingId: targetMember.id,
            createdAt: new Date().toISOString(),
          },
        ];
    setFollows(next);
    cacheCollectionLocally('follows', next);
    toast.success(existing ? `Unfollowed ${profile.name}` : `Now following ${profile.name}`);
  };

  const handleSendConnection = () => {
    if (connectionRecord) return;
    const next: CommunityConnectionRecord[] = [
      ...connections,
      {
        id: `conn-${selfId}-${targetMember.id}-${Date.now()}`,
        senderId: selfId,
        receiverId: targetMember.id,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ];
    setConnections(next);
    cacheCollectionLocally('connections', next);
    toast.success(`Connection request sent to ${profile.name}`);
  };

  const handleEndorseSkill = (skill: string) => {
    const current = profile.endorsements[skill] || [];
    const already = current.includes(selfId);
    const updatedList = already ? current.filter((id) => id !== selfId) : [...current, selfId];
    persistProfile({
      ...profile,
      endorsements: {
        ...profile.endorsements,
        [skill]: updatedList,
      },
    });
    toast.success(already ? `Removed endorsement for ${skill}` : `Endorsed ${profile.name} for ${skill}`);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkillInput.trim();
    if (!cleaned) return;
    if (profile.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      toast.error('Skill already added');
      return;
    }
    persistProfile({
      ...profile,
      skills: [...profile.skills, cleaned],
      endorsements: {
        ...profile.endorsements,
        [cleaned]: profile.endorsements[cleaned] || [],
      },
    });
    setNewSkillInput('');
    toast.success(`Added skill "${cleaned}"`);
  };

  const handleRemoveSkill = (skill: string) => {
    const nextEndorsements = { ...profile.endorsements };
    delete nextEndorsements[skill];
    persistProfile({
      ...profile,
      skills: profile.skills.filter((s) => s !== skill),
      endorsements: nextEndorsements,
    });
  };

  const handleSaveExperience = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expDraft.role.trim() || !expDraft.company.trim()) {
      toast.error('Please enter both role and company');
      return;
    }
    persistProfile({
      ...profile,
      experience: [
        {
          id: `exp-${Date.now()}`,
          role: expDraft.role.trim(),
          company: expDraft.company.trim(),
          period: expDraft.period.trim() || '2025 – Present',
          location: expDraft.location.trim() || 'Remote',
          summary: expDraft.summary.trim(),
          verified: false,
        },
        ...profile.experience,
      ],
    });
    setExpDraft({ role: '', company: '', period: '', location: '', summary: '' });
    setAddingExperience(false);
    toast.success('Experience added');
  };

  const handleSavePortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!portDraft.title.trim()) {
      toast.error('Please enter a project title');
      return;
    }
    persistProfile({
      ...profile,
      portfolio: [
        {
          id: `port-${Date.now()}`,
          title: portDraft.title.trim(),
          category: portDraft.category.trim() || 'Case Study',
          metric: portDraft.metric.trim() || 'Shipped',
          summary: portDraft.summary.trim() || 'Delivered end-to-end solution.',
          url: portDraft.url.trim() || undefined,
          tags: portDraft.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        },
        ...profile.portfolio,
      ],
    });
    setPortDraft({ title: '', category: '', metric: '', summary: '', url: '', tags: '' });
    setAddingPortfolio(false);
    toast.success('Portfolio project added');
  };

  const handleCopyProfileLink = () => {
    const shareUrl = `${window.location.origin}/#profile?user=${encodeURIComponent(targetMember.id)}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl);
    }
    toast.success('Profile link copied to clipboard');
  };

  const cover = COVER_THEMES[profile.coverTheme] || COVER_THEMES.navy;
  const avail = AVAILABILITY_META[profile.availability] || AVAILABILITY_META.freelance;

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#070B14] pb-16">
      {/* Top Sub-Header Navigation Bar */}
      <div className="bg-white/95 dark:bg-[#0D1527]/95 backdrop-blur-md border-b border-[#E5EAF2] dark:border-slate-800 sticky top-[64px] z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigate('community')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#081440] dark:text-white hover:border-[#2563EB] dark:hover:border-[#489FFF] transition-colors min-h-[36px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Community</span>
            </button>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
              @{targetMember.username}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setPreviewAsVisitor((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors min-h-[36px] ${
                  previewAsVisitor
                    ? 'bg-[#081440] text-white border-[#081440] dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-[#E5EAF2] dark:border-slate-700 hover:border-[#2563EB]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{previewAsVisitor ? 'Exit Public View' : 'Public View'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyProfileLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] min-h-[36px]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share Profile</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] min-h-[36px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export PDF</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* HERO PROFILE CARD */}
        <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(8,20,64,0.04)]">
          {/* Cover Banner */}
          <div className={`relative h-36 sm:h-48 ${cover.className}`}>
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />

            {/* Cover Controls */}
            {canEdit && (
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCoverPickerOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/60 hover:bg-slate-950/80 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-colors"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Cover Theme</span>
                  </button>
                  {coverPickerOpen && (
                    <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-xl p-1.5 z-20 space-y-1">
                      {(Object.keys(COVER_THEMES) as Array<ExtendedProfileData['coverTheme']>).map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            persistProfile({ ...profile, coverTheme: key });
                            setCoverPickerOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left hover:bg-slate-100 dark:hover:bg-slate-800 ${
                            profile.coverTheme === key
                              ? 'text-[#2563EB] dark:text-[#489FFF] font-semibold'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className={`w-4 h-4 rounded-full shrink-0 ${COVER_THEMES[key].className}`} />
                          <span>{COVER_THEMES[key].label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Identity & Primary Actions */}
          <div className="px-5 sm:px-7 pb-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="ring-4 ring-white dark:ring-[#0D1527] rounded-full w-fit bg-white dark:bg-[#0D1527]">
                  <MemberAvatar
                    src={
                      targetMember.avatar && !targetMember.avatar.includes('dicebear')
                        ? targetMember.avatar
                        : null
                    }
                    name={profile.name}
                    size="xl"
                    className="!w-24 !h-24 sm:!w-28 sm:!h-28 text-2xl"
                  />
                </div>

                <div className="pt-1 sm:pb-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#081440] dark:text-white tracking-tight font-['Plus_Jakarta_Sans']">
                      {profile.name}
                    </h1>
                    {(targetMember.verified || isOwnProfile) && (
                      <BadgeCheck
                        className="w-5 h-5 text-[#2563EB] dark:text-[#489FFF] shrink-0"
                        aria-label="Verified FOGSLY member"
                      />
                    )}
                    <MemberRankBadge
                      rank={targetMember.rank ?? 6}
                      seedId={targetMember.id || targetMember.username}
                      size="sm"
                    />
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                    {profile.headline}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canEdit ? (
                  <>
                    <select
                      aria-label="Availability status"
                      value={profile.availability}
                      onChange={(e) => {
                        persistProfile({
                          ...profile,
                          availability: e.target.value as AvailabilityStatus,
                        });
                        toast.success('Availability updated');
                      }}
                      className="px-3 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-semibold text-[#081440] dark:text-white min-h-[40px]"
                    >
                      {(Object.keys(AVAILABILITY_META) as AvailabilityStatus[]).map((k) => (
                        <option key={k} value={k}>
                          {AVAILABILITY_META[k].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setIsEditingModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold transition-colors min-h-[40px]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Profile</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleFollow}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] ${
                        isFollowing
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          : 'bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440]'
                      }`}
                    >
                      {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                      <span>{isFollowing ? 'Following' : 'Follow'}</span>
                    </button>

                    {connectionRecord?.status === 'accepted' ? (
                      <button
                        type="button"
                        onClick={() => navigate('community')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#081440] dark:border-[#489FFF] text-[#081440] dark:text-[#489FFF] text-xs font-semibold min-h-[40px]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                    ) : connectionRecord?.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500 min-h-[40px]">
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendConnection}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-[#081440] dark:text-white hover:border-[#2563EB] min-h-[40px]"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Connect</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate('fog-jobs')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#2563EB] min-h-[40px]"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                      <span>Hire / Collaborate</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Metadata + Availability Pill */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold ${avail.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${avail.dotClass}`} />
                {avail.label}
              </span>
              {profile.company && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {profile.company}
                </span>
              )}
              {profile.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {profile.location}
                </span>
              )}
              {profile.hourlyRate && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#081440] dark:text-white">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                  {profile.hourlyRate}
                </span>
              )}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#489FFF] font-semibold hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{profile.website.replace(/^https?:\/\//, '')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Impact & Reputation Metrics Bar */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-4 border-t border-[#E5EAF2] dark:border-slate-800">
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                  {connectionsList.length + 14}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Connections</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                  {followersList.length + 28}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Followers</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                  {memberPosts.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Published Posts</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                  {totalReactionsReceived + 42}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Post Reactions</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                  {totalEndorsements}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Skill Endorsements</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800">
                <div className="text-base font-bold text-[#2563EB] dark:text-[#489FFF] tabular-nums">
                  #{targetMember.rank ?? 6}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">FOGSLY Rank</div>
              </div>
            </div>
          </div>
        </section>

        {/* PROFILE COMPLETENESS STRIP (Own Profile Only) */}
        {canEdit && (
          <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                <span className="text-xs font-bold text-[#081440] dark:text-white">
                  Profile Strength: {completenessPct}%
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {completenessPct === 100
                  ? 'All-Star FOGSLY Profile — maximum discovery visibility'
                  : 'Complete remaining sections to rank higher in FOGSLY Talent & Community'}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
              <div
                className="h-full bg-[#2563EB] dark:bg-[#489FFF] transition-all duration-300"
                style={{ width: `${completenessPct}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {completenessChecks.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                    item.done
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-900 border-[#E5EAF2] dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.done ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  {item.label}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* PROFILE NAVIGATION TABS */}
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'overview', label: 'Overview & Portfolio', icon: Layers },
              { id: 'activity', label: `Posts & Activity (${memberPosts.length})`, icon: FileText },
              { id: 'credentials', label: 'Rank, Badges & Reviews', icon: Award },
              { id: 'network', label: 'Network & Connections', icon: Users },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors min-h-[40px] ${
                  active
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* MAIN TWO-COLUMN BODY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT / MAIN COLUMN */}
          <div className="lg:col-span-8 space-y-5">
            {activeTab === 'overview' && (
              <>
                {/* About Section */}
                <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#081440] dark:text-white">About</h2>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setIsEditingModal(true)}
                        className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                      >
                        Edit Bio
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {profile.bio}
                  </p>
                </section>

                {/* Featured Posts Showcase */}
                <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Pin className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                      <h2 className="text-base font-bold text-[#081440] dark:text-white">
                        Featured Community Highlights
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('activity')}
                      className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                    >
                      See all posts
                    </button>
                  </div>

                  {featuredPosts.length === 0 ? (
                    <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 text-xs text-slate-500">
                      No published Community posts yet. Share an insight or case study in Community to pin it here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {featuredPosts.map((fp) => (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() => navigate(`community?post=${fp.id}`)}
                          className="text-left p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] dark:hover:border-[#489FFF] transition-colors flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#2563EB] dark:text-[#489FFF] font-semibold">
                              <span>{fp.category}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </div>
                            <h3 className="text-sm font-bold text-[#081440] dark:text-white mt-1 line-clamp-2">
                              {fp.title || fp.content.slice(0, 80)}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                              {fp.content}
                            </p>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-3 pt-2 border-t border-[#E5EAF2] dark:border-slate-800 tabular-nums">
                            <span>{getTotalReactions(fp.reactionCounts)} reactions</span>
                            <span>{fp.commentsCount} comments</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {/* Skills & Peer Endorsements */}
                <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#081440] dark:text-white">
                        Verified Skills & Endorsements
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Click Endorse on any skill to validate expertise
                      </p>
                    </div>
                  </div>

                  {canEdit && (
                    <form onSubmit={handleAddSkill} className="flex gap-2">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        placeholder="Add a skill (e.g. Next.js, NestJS, Figma, Copywriting)"
                        className="flex-1 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold shrink-0"
                      >
                        Add Skill
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {profile.skills.map((skill) => {
                      const endorsers = profile.endorsements[skill] || [];
                      const endorsedByMe = endorsers.includes(selfId);
                      return (
                        <div
                          key={skill}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#081440] dark:text-white truncate">
                              {skill}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {endorsers.length} {endorsers.length === 1 ? 'endorsement' : 'endorsements'}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEndorseSkill(skill)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                                endorsedByMe
                                  ? 'bg-[#EBF3FF] dark:bg-[#489FFF]/20 text-[#2563EB] dark:text-[#489FFF] border-[#93C5FD] dark:border-[#489FFF]/40'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-[#E5EAF2] dark:border-slate-700 hover:border-[#2563EB]'
                              }`}
                            >
                              {endorsedByMe ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                              <span>{endorsedByMe ? 'Endorsed' : 'Endorse'}</span>
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                aria-label={`Remove ${skill}`}
                                onClick={() => handleRemoveSkill(skill)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Experience & Education */}
                <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#081440] dark:text-white">Experience</h2>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setAddingExperience((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Role</span>
                      </button>
                    )}
                  </div>

                  {canEdit && addingExperience && (
                    <form
                      onSubmit={handleSaveExperience}
                      className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-700 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Role / Title *"
                          value={expDraft.role}
                          onChange={(e) => setExpDraft((d) => ({ ...d, role: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Company / Organization *"
                          value={expDraft.company}
                          onChange={(e) => setExpDraft((d) => ({ ...d, company: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Period (e.g. 2024 – Present)"
                          value={expDraft.period}
                          onChange={(e) => setExpDraft((d) => ({ ...d, period: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Location"
                          value={expDraft.location}
                          onChange={(e) => setExpDraft((d) => ({ ...d, location: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Impact & key achievements..."
                        value={expDraft.summary}
                        onChange={(e) => setExpDraft((d) => ({ ...d, summary: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingExperience(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                        >
                          Save Role
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-4">
                    {profile.experience.map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-start justify-between gap-3 pb-4 last:pb-0 border-b last:border-b-0 border-[#E5EAF2] dark:border-slate-800"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] text-[#2563EB] dark:text-[#489FFF] flex items-center justify-center shrink-0">
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-sm font-bold text-[#081440] dark:text-white">
                                {exp.role}
                              </h3>
                              {exp.verified && (
                                <BadgeCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                              )}
                            </div>
                            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              {exp.company} · {exp.period}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {exp.location}
                            </div>
                            {exp.summary && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                                {exp.summary}
                              </p>
                            )}
                          </div>
                        </div>
                        {canEdit && (
                          <button
                            type="button"
                            aria-label="Delete experience"
                            onClick={() =>
                              persistProfile({
                                ...profile,
                                experience: profile.experience.filter((x) => x.id !== exp.id),
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Education */}
                  <div className="pt-4 border-t border-[#E5EAF2] dark:border-slate-800 space-y-3">
                    <h3 className="text-sm font-bold text-[#081440] dark:text-white">Education</h3>
                    {profile.education.map((edu) => (
                      <div key={edu.id} className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#081440] dark:text-white">
                            {edu.school}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            {edu.degree}
                          </div>
                          <div className="text-[11px] text-slate-500">{edu.period}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Portfolio & Case Studies */}
                <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#081440] dark:text-white">
                      Portfolio & Case Studies
                    </h2>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setAddingPortfolio((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Project</span>
                      </button>
                    )}
                  </div>

                  {canEdit && addingPortfolio && (
                    <form
                      onSubmit={handleSavePortfolio}
                      className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-700 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Project Title *"
                          value={portDraft.title}
                          onChange={(e) => setPortDraft((d) => ({ ...d, title: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Category (e.g. SaaS, Design)"
                          value={portDraft.category}
                          onChange={(e) => setPortDraft((d) => ({ ...d, category: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Key Outcome (e.g. +35% conversion)"
                          value={portDraft.metric}
                          onChange={(e) => setPortDraft((d) => ({ ...d, metric: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Tags (comma-separated)"
                          value={portDraft.tags}
                          onChange={(e) => setPortDraft((d) => ({ ...d, tags: e.target.value }))}
                          className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="What you built and why it mattered..."
                        value={portDraft.summary}
                        onChange={(e) => setPortDraft((d) => ({ ...d, summary: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingPortfolio(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                        >
                          Save Project
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {profile.portfolio.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF]">
                              {item.category}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              {item.metric}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#081440] dark:text-white mt-1.5">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EAF2] dark:border-slate-800">
                          <div className="flex flex-wrap gap-1">
                            {item.tags.map((tg) => (
                              <span
                                key={tg}
                                className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E5EAF2] dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                              >
                                {tg}
                              </span>
                            ))}
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Delete ${item.title}`}
                              onClick={() =>
                                persistProfile({
                                  ...profile,
                                  portfolio: profile.portfolio.filter((p) => p.id !== item.id),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'activity' && (
              <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#081440] dark:text-white">
                    Published Posts & Discussions ({memberPosts.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('community')}
                    className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                  >
                    Open Community Feed
                  </button>
                </div>
                {memberPosts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No approved posts yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {memberPosts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate(`community?post=${p.id}`)}
                        className="w-full text-left p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] dark:hover:border-[#489FFF] transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-semibold text-[#2563EB] dark:text-[#489FFF]">
                            {p.category} · {p.type.replace('_', ' ')}
                          </span>
                          <span>{formatRelativeTime(p.publishedAt || p.createdAt)}</span>
                        </div>
                        {p.title && (
                          <div className="text-sm font-bold text-[#081440] dark:text-white">
                            {p.title}
                          </div>
                        )}
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                          {p.content}
                        </p>
                        <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-500 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <ThumbsUp className="w-3 h-3" /> {getTotalReactions(p.reactionCounts)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> {p.commentsCount}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'credentials' && (
              <section className="space-y-4">
                <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <h2 className="text-base font-bold text-[#081440] dark:text-white">
                    FOGSLY Rank & Recognition Badges
                  </h2>
                  <MemberNftBannerCard
                    rank={targetMember.rank ?? 6}
                    seedId={targetMember.id || targetMember.username}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {[
                      {
                        title: 'Verified FOGSLY Contributor',
                        desc: 'Active member sharing high-signal guides and Q&A answers.',
                        icon: BadgeCheck,
                      },
                      {
                        title: 'Top Community Builder',
                        desc: `${memberComments.length} thoughtful comments & ${totalEndorsements} peer skill endorsements.`,
                        icon: Trophy,
                      },
                    ].map((b) => {
                      const BIcon = b.icon;
                      return (
                        <div
                          key={b.title}
                          className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex items-start gap-3"
                        >
                          <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] text-[#2563EB] dark:text-[#489FFF] flex items-center justify-center shrink-0">
                            <BIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#081440] dark:text-white">
                              {b.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {b.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h2 className="text-base font-bold text-[#081440] dark:text-white">
                    Recent Verified Reviews ({ratings.length})
                  </h2>
                  {ratings.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#081440] dark:text-white">
                          {r.reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {r.stars}.0
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{r.reviewText}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'network' && (
              <section className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#081440] dark:text-white">
                    FOGSLY Network Directory ({allMembers.length} Members)
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('community')}
                    className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                  >
                    Manage in Community
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allMembers.slice(0, 8).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => navigate(`profile?user=${encodeURIComponent(m.id)}`)}
                      className="text-left p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] dark:hover:border-[#489FFF] transition-colors flex items-center gap-3"
                    >
                      <MemberAvatar
                        src={m.avatar && !m.avatar.includes('dicebear') ? m.avatar : null}
                        name={m.name}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#081440] dark:text-white truncate">
                            {m.name}
                          </span>
                          {m.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                          )}
                          <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {m.headline}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                FOGSLY Ecosystem Quick Links
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => navigate('community')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] text-xs font-semibold text-[#081440] dark:text-white transition-colors"
                >
                  <span>Community Discussions</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('fog-jobs')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] text-xs font-semibold text-[#081440] dark:text-white transition-colors"
                >
                  <span>Browse Live Fog Jobs</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('events')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#2563EB] text-xs font-semibold text-[#081440] dark:text-white transition-colors"
                >
                  <span>Upcoming FOGSLY Events</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  People You May Know
                </h3>
              </div>
              <div className="space-y-2.5">
                {allMembers
                  .filter((m) => m.id !== targetMember.id)
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`profile?user=${encodeURIComponent(m.id)}`)}
                        className="flex items-center gap-2.5 min-w-0 text-left group"
                      >
                        <MemberAvatar
                          src={m.avatar && !m.avatar.includes('dicebear') ? m.avatar : null}
                          name={m.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#081440] dark:text-white truncate group-hover:text-[#2563EB] dark:group-hover:text-[#489FFF]">
                            {m.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{m.headline}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`profile?user=${encodeURIComponent(m.id)}`)}
                        className="px-2.5 py-1 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-[11px] font-semibold text-[#081440] dark:text-white hover:border-[#2563EB] shrink-0"
                      >
                        View
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* EDIT PROFILE MODAL */}
      {isEditingModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit FOGSLY profile"
          onClick={() => setIsEditingModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-3.5 border-b border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Edit Executive Profile
              </h2>
              <button
                type="button"
                aria-label="Close edit profile modal"
                onClick={() => setIsEditingModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editDraft.name}
                  onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Professional Headline
                </label>
                <input
                  type="text"
                  value={editDraft.headline}
                  onChange={(e) => setEditDraft((d) => ({ ...d, headline: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company / Studio
                  </label>
                  <input
                    type="text"
                    value={editDraft.company}
                    onChange={(e) => setEditDraft((d) => ({ ...d, company: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editDraft.location}
                    onChange={(e) => setEditDraft((d) => ({ ...d, location: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Rate / Pricing
                  </label>
                  <input
                    type="text"
                    value={editDraft.hourlyRate}
                    onChange={(e) => setEditDraft((d) => ({ ...d, hourlyRate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Website / Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={editDraft.website}
                    onChange={(e) => setEditDraft((d) => ({ ...d, website: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  About / Executive Summary
                </label>
                <textarea
                  rows={4}
                  value={editDraft.bio}
                  onChange={(e) => setEditDraft((d) => ({ ...d, bio: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#E5EAF2] dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  persistProfile(editDraft);
                  setIsEditingModal(false);
                  toast.success('Profile updated');
                }}
                className="px-4 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
