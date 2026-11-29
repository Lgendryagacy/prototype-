import React, { useMemo, useEffect, useRef } from 'react';
import {
  TrendingUp,
  Users,
  Calendar,
  Star,
  Check,
  ArrowUpRight,
  Briefcase,
  BadgeCheck,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityPost,
  EventPromotionCampaign,
  TopPersonRankEntry,
} from './types';
import { JobItem } from '../jobs/jobsData';
import { EventItem } from '../events/eventsData';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface CommunitySidebarRightProps {
  posts: CommunityPost[];
  members: CommunityAuthor[];
  currentUserId?: string;
  isPreviewMode: boolean;
  followingIds: Set<string>;
  topPeople: TopPersonRankEntry[];
  liveJobs: JobItem[];
  liveEvents: EventItem[];
  activePromotions: EventPromotionCampaign[];
  onToggleFollow: (targetUserId: string) => void;
  onOpenProfile: (author: CommunityAuthor) => void;
  onSelectTopic: (topic: string) => void;
  onOpenTopPeople: () => void;
  onNavigateModule: (module: 'fog-jobs' | 'events', entityId?: string) => void;
  onPromotionClick: (promo: EventPromotionCampaign) => void;
  onPromotionImpression: (promoId: string) => void;
  activeTopic?: string;
}

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const PREVIEW_TOPICS = ['career', 'freelancing', 'portfolio', 'programming', 'technology', 'business'];

interface PreviewEventCardItem {
  id: string;
  month: string;
  day: string;
  title: string;
  scheduleLine: string;
  description: string;
}

const PREVIEW_UPCOMING_EVENTS: PreviewEventCardItem[] = [
  {
    id: 'event-preview-1',
    month: 'JAN',
    day: '18',
    title: 'Free Client Hunting Masterclass',
    scheduleLine: 'Sat, Jan 18 · 7:00 PM (PKT) · Online',
    description: 'Learn practical strategies to find and win clients as a freelancer.',
  },
  {
    id: 'event-preview-2',
    month: 'JAN',
    day: '25',
    title: '2-Day Resin Art Workshop',
    scheduleLine: 'Sat–Sun, Jan 25–26 · 11:00 AM (PKT) · Online',
    description: 'A hands-on, beginner-friendly workshop to create beautiful resin art pieces.',
  },
];

const parseEventDateTile = (dateStr?: string): { month: string; day: string } => {
  if (!dateStr) return { month: 'SOON', day: '•' };
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      month: MONTH_ABBR[parsed.getMonth()] || 'EVT',
      day: String(parsed.getDate()).padStart(2, '0'),
    };
  }
  const monthMatch = dateStr.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/i);
  const dayMatch = dateStr.match(/\b(\d{1,2})\b/);
  return {
    month: monthMatch ? monthMatch[1].slice(0, 3).toUpperCase() : 'EVT',
    day: dayMatch ? dayMatch[1].padStart(2, '0') : '•',
  };
};

export const CommunitySidebarRight: React.FC<CommunitySidebarRightProps> = ({
  posts,
  members,
  currentUserId,
  isPreviewMode,
  followingIds,
  topPeople,
  liveJobs,
  liveEvents,
  activePromotions,
  onToggleFollow,
  onOpenProfile,
  onSelectTopic,
  onOpenTopPeople,
  onNavigateModule,
  onPromotionClick,
  onPromotionImpression,
  activeTopic = '',
}) => {
  const trackedPromoIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    activePromotions.forEach((promo) => {
      if (!trackedPromoIds.current.has(promo.id)) {
        trackedPromoIds.current.add(promo.id);
        onPromotionImpression(promo.id);
      }
    });
  }, [activePromotions, onPromotionImpression]);

  const trendingTopics = useMemo(() => {
    if (isPreviewMode) {
      return PREVIEW_TOPICS;
    }
    const freq = new Map<string, number>();
    posts
      .filter((p) => p.status === 'approved')
      .forEach((p) => {
        [...p.tags, ...p.keywords].forEach((raw) => {
          const clean = raw.trim().replace(/^#/, '');
          if (!clean) return;
          freq.set(clean, (freq.get(clean) || 0) + 1);
        });
      });
    const sorted = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([topic]) => topic);
    return sorted.length > 0 ? sorted : PREVIEW_TOPICS;
  }, [posts, isPreviewMode]);

  const peopleShowcase = useMemo(() => {
    const items: Array<{
      id: string;
      name: string;
      username: string;
      avatar: string;
      rank?: number;
      authorObj?: CommunityAuthor;
    }> = [];
    const seen = new Set<string>();

    topPeople.forEach((entry) => {
      if (items.length >= 3) return;
      const authorObj = members.find((m) => m.id === entry.providerId);
      seen.add(entry.providerId);
      items.push({
        id: entry.providerId,
        name: entry.providerName,
        username: entry.providerUsername,
        avatar: entry.providerAvatar,
        rank: authorObj?.rank,
        authorObj,
      });
    });

    members.forEach((m) => {
      if (items.length >= 3) return;
      if (
        m.id === currentUserId ||
        m.id === 'user-fogsly-official' ||
        seen.has(m.id)
      ) {
        return;
      }
      seen.add(m.id);
      items.push({
        id: m.id,
        name: m.name,
        username: m.username,
        avatar: m.avatar,
        rank: m.rank,
        authorObj: m,
      });
    });

    return items;
  }, [topPeople, members, currentUserId]);

  const upcomingEventsList = useMemo<PreviewEventCardItem[]>(() => {
    if (isPreviewMode || liveEvents.length === 0) {
      return PREVIEW_UPCOMING_EVENTS;
    }
    return liveEvents.slice(0, 2).map((ev) => {
      const tile = parseEventDateTile(ev.startDate);
      return {
        id: ev.id,
        month: tile.month,
        day: tile.day,
        title: ev.title,
        scheduleLine: `${ev.startDate}${ev.startTime ? ` · ${ev.startTime}` : ''} · ${ev.location || ev.city || 'Online'}`,
        description: ev.shortDescription || ev.tagline || '',
      };
    });
  }, [isPreviewMode, liveEvents]);

  return (
    <aside className="space-y-4">
      {/* 1. Trending topics */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
          <h3 className="text-[14px] font-bold text-[#081440] dark:text-white">
            Trending topics
          </h3>
        </div>
        <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
          Topics the community is actively discussing.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {trendingTopics.map((topic) => {
            const isSelected = activeTopic.trim().toLowerCase() === topic.toLowerCase();
            return (
              <button
                key={topic}
                type="button"
                onClick={() => onSelectTopic(topic)}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-[#F1F5F9] dark:bg-slate-800/80 hover:bg-[#EBF3FF] hover:text-[#1D4ED8] dark:hover:bg-[#489FFF]/15 dark:hover:text-[#489FFF] text-[#1E293B] dark:text-slate-200'
                }`}
              >
                #{topic}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Top people */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
            <h3 className="text-[14px] font-bold text-[#081440] dark:text-white">
              Top people
            </h3>
          </div>
          <button
            type="button"
            onClick={onOpenTopPeople}
            className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
          >
            Leaderboard
          </button>
        </div>
        <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
          Active and helpful members in the community.
        </p>

        <div className="mt-3.5 space-y-3">
          {peopleShowcase.map((person) => {
            const isFollowing = followingIds.has(person.id);
            const isSelf = currentUserId === person.id;
            return (
              <div key={person.id} className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => person.authorObj && onOpenProfile(person.authorObj)}
                  className="flex items-center gap-2.5 min-w-0 text-left group"
                >
                  <MemberAvatar
                    src={person.avatar}
                    name={person.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[13px] font-bold text-[#081440] dark:text-white truncate group-hover:text-[#2563EB] dark:group-hover:text-[#489FFF] leading-tight">
                      <span className="truncate">{person.name}</span>
                      {person.authorObj?.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      )}
                      <MemberRankBadge
                        rank={person.rank}
                        seedId={person.id || person.username}
                        size="xs"
                      />
                    </div>
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      @{person.username}
                    </div>
                  </div>
                </button>

                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(person.id)}
                    className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      isFollowing
                        ? 'bg-[#EFF6FF] dark:bg-slate-800 text-[#1D4ED8] dark:text-[#489FFF] border border-[#BFDBFE] dark:border-slate-700'
                        : 'border border-[#93C5FD] dark:border-[#2B4C7E] text-[#2563EB] dark:text-[#489FFF] hover:bg-[#EFF6FF] dark:hover:bg-[#489FFF]/10'
                    }`}
                  >
                    {isFollowing ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> Following
                      </span>
                    ) : (
                      'Follow'
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Transparent Scoring Note Bar */}
        <button
          type="button"
          onClick={onOpenTopPeople}
          className="mt-3.5 w-full text-left rounded-xl bg-[#EFF6FF] dark:bg-[#0D1A33] border border-[#DBEAFE] dark:border-[#1E3A5F] px-3 py-2 flex items-start gap-2 hover:bg-[#DBEAFE]/60 dark:hover:bg-[#13223F] transition-colors"
        >
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0 mt-0.5" />
          <span className="text-[11px] text-[#081440] dark:text-slate-200 leading-snug">
            <strong className="font-semibold">Verified scoring.</strong> Ranked by opportunity ratings across Fog Jobs &amp; Events.
          </span>
        </button>
      </div>

      {/* Approved Paid Event Spotlight (When Active in Cloud Mode) */}
      {activePromotions.length > 0 && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-[#081440] dark:text-white">
              Featured Spotlight
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#489FFF]">
              {activePromotions[0].label}
            </span>
          </div>
          <div className="space-y-3">
            {activePromotions.slice(0, 2).map((promo) => {
              const tile = parseEventDateTile(promo.eventDate);
              return (
                <div key={promo.id} className="flex items-start gap-3">
                  <div className="w-11 h-12 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] border border-[#DBEAFE] dark:border-[#1E3A5F] flex flex-col items-center justify-center shrink-0 tabular-nums">
                    <span className="text-[9px] font-bold tracking-wider text-[#2563EB] dark:text-[#489FFF]">
                      {tile.month}
                    </span>
                    <span className="text-base font-extrabold text-[#081440] dark:text-white leading-tight">
                      {tile.day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                      {promo.eventTitle}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {promo.organizerName} · {promo.eventLocation}
                    </div>
                    <button
                      type="button"
                      onClick={() => onPromotionClick(promo)}
                      className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#93C5FD] dark:border-[#2B4C7E] text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:bg-[#EFF6FF] dark:hover:bg-slate-800"
                    >
                      <span>View details</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Coming up on FOGSLY */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
          <h3 className="text-[14px] font-bold text-[#081440] dark:text-white">
            Coming up on FOGSLY
          </h3>
        </div>
        <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
          Workshops, masterclasses and community events.
        </p>

        <div className="mt-3.5 space-y-4">
          {upcomingEventsList.map((ev) => (
            <div key={ev.id} className="flex items-start gap-3">
              <div className="w-11 h-12 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] border border-[#DBEAFE] dark:border-[#1E3A5F] flex flex-col items-center justify-center shrink-0 tabular-nums">
                <span className="text-[9px] font-bold tracking-wider text-[#2563EB] dark:text-[#489FFF]">
                  {ev.month}
                </span>
                <span className="text-[16px] font-extrabold text-[#081440] dark:text-white leading-tight">
                  {ev.day}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-[#081440] dark:text-white leading-snug line-clamp-2">
                  {ev.title}
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums leading-snug">
                  {ev.scheduleLine}
                </div>
                {ev.description && (
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {ev.description}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateModule('events', ev.id)}
                  className="mt-2.5 inline-flex items-center justify-center px-3.5 py-1 rounded-full border border-[#93C5FD] dark:border-[#2B4C7E] text-[11.5px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:bg-[#EFF6FF] dark:hover:bg-[#489FFF]/10 transition-colors"
                >
                  View details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Fog Jobs Spotlight */}
      {liveJobs.length > 0 && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#081440] dark:text-[#489FFF]" />
              <h3 className="text-[14px] font-bold text-[#081440] dark:text-white">
                Fog Jobs spotlight
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('fog-jobs')}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline whitespace-nowrap"
            >
              All jobs
            </button>
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
            Open roles shared across the FOGSLY network.
          </p>

          <div className="mt-3 space-y-2.5">
            {liveJobs.slice(0, 2).map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => onNavigateModule('fog-jobs', job.id)}
                className="w-full text-left p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 hover:border-[#489FFF] transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[12.5px] font-bold text-[#081440] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#489FFF] line-clamp-1">
                    {job.title}
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-[#489FFF] shrink-0" />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {job.companyName} · {job.jobType}
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mt-1 truncate tabular-nums">
                  {job.compensation || job.location}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
