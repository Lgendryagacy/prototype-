import React from 'react';
import { getTierFromRank, getTierLabel, RankTier } from '../../utils/rankUtils';

interface MemberRankBadgeProps {
  rank?: number | null;
  seedId?: string;
  size?: 'xs' | 'sm';
  className?: string;
}

const TIER_META: Record<
  RankTier,
  {
    title: string;
    pillClass: string;
    bannerBg: string;
    bannerText: string;
    circleBg: string;
    tagBg: string;
  }
> = {
  founder: {
    title: 'FOGSLY FOUNDER',
    pillClass:
      'bg-gradient-to-r from-[#081440] via-[#1C1917] to-amber-700 text-amber-200 border border-amber-400/80 ring-1 ring-inset ring-amber-200/25',
    bannerBg: 'bg-gradient-to-r from-[#081440] via-[#1C1917] to-amber-700 border border-amber-400/70',
    bannerText: 'text-amber-100',
    circleBg: 'bg-amber-400/20 text-amber-200',
    tagBg: 'bg-amber-100 text-[#081440]',
  },
  legend: {
    title: 'FOGSLY LEGEND',
    pillClass:
      'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-[#5C2D00] border border-amber-300 ring-1 ring-inset ring-white/40',
    bannerBg: 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 border border-amber-200',
    bannerText: 'text-[#5C2D00]',
    circleBg: 'bg-white/30 text-[#5C2D00]',
    tagBg: 'bg-white/95 text-[#5C2D00]',
  },
  master: {
    title: 'FOGSLY MASTER',
    pillClass:
      'bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#D97706] text-[#5C2D00] border border-[#FEF08A] ring-1 ring-inset ring-white/45',
    bannerBg: 'bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#CA8A04] border border-[#FEF08A]',
    bannerText: 'text-[#5C2D00]',
    circleBg: 'bg-[#FEF08A]/50 text-[#5C2D00]',
    tagBg: 'bg-[#FFFBEB] text-[#1C1917]',
  },
  vanguard: {
    title: 'FOGSLY VANGUARD',
    pillClass:
      'bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 text-slate-900 border border-slate-300 ring-1 ring-inset ring-white/60',
    bannerBg: 'bg-gradient-to-r from-slate-200 via-slate-300 to-slate-500 border border-slate-300',
    bannerText: 'text-slate-900',
    circleBg: 'bg-white/40 text-slate-900',
    tagBg: 'bg-white/95 text-slate-900',
  },
  earlybird: {
    title: 'FOGSLY EARLYBIRD',
    pillClass:
      'bg-gradient-to-r from-orange-400 via-orange-500 to-amber-600 text-white border border-orange-300/80 ring-1 ring-inset ring-white/30',
    bannerBg: 'bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 border border-orange-300',
    bannerText: 'text-white',
    circleBg: 'bg-white/20 text-white',
    tagBg: 'bg-white/95 text-orange-900',
  },
  champion: {
    title: 'FOGSLY CHAMPION',
    pillClass:
      'bg-gradient-to-r from-[#081440] to-[#489FFF] text-white border border-[#489FFF]/70 ring-1 ring-inset ring-white/25',
    bannerBg: 'bg-gradient-to-r from-[#081440] via-[#1E3A8A] to-[#489FFF] border border-[#489FFF]/60',
    bannerText: 'text-white',
    circleBg: 'bg-white/15 text-white',
    tagBg: 'bg-white/95 text-[#081440]',
  },
  rookie: {
    title: 'FOGSLY MEMBER',
    pillClass:
      'bg-[#EBF3FF] dark:bg-[#489FFF]/15 text-[#081440] dark:text-[#489FFF] border border-[#489FFF]/40',
    bannerBg: 'bg-[#EBF3FF] dark:bg-[#13223F] border border-[#489FFF]/40',
    bannerText: 'text-[#081440] dark:text-white',
    circleBg: 'bg-[#489FFF]/20 text-[#081440] dark:text-[#489FFF]',
    tagBg: 'bg-white dark:bg-[#081440] text-[#081440] dark:text-[#489FFF]',
  },
};

/**
 * Resolves a member's FOGSLY login rank number. Uses the live Firestore/member rank
 * whenever present, and falls back deterministically from seedId so every member
 * always displays a consistent FOGSLY login rank badge next to their name.
 */
export function resolveMemberRank(rank?: number | null, seedId?: string): number | null {
  if (typeof rank === 'number' && !Number.isNaN(rank) && rank >= 0) {
    return rank;
  }
  if (!seedId) return null;
  const key = seedId.trim().toLowerCase();
  if (!key) return null;
  if (key === 'user-fogsly-official' || key === 'fogsly') return 0;
  if (key === 'admin-fogsly' || key === 'fogsly_admin') return 1;
  if (key === 'guest' || key === 'preview-you' || key === 'you') return 6;

  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return 7 + (hash % 290);
}

/**
 * Compact inline NFT rank number pill rendered right after a member's name
 * across Community posts, comments, sidebars, search, messages, network lists, and profiles.
 */
export const MemberRankBadge: React.FC<MemberRankBadgeProps> = ({
  rank,
  seedId,
  size = 'sm',
  className = '',
}) => {
  const effectiveRank = resolveMemberRank(rank, seedId);
  if (effectiveRank === null) {
    return null;
  }

  const tier = getTierFromRank(effectiveRank);
  const meta = TIER_META[tier];
  const tierLabel = getTierLabel(tier);

  return (
    <span
      title={`#${effectiveRank} · ${meta.title} (${tierLabel})`}
      aria-label={`FOGSLY Member #${effectiveRank} ${meta.title}`}
      className={`inline-flex items-center justify-center rounded-full font-extrabold tabular-nums tracking-tight leading-none shrink-0 shadow-[0_1px_2px_rgba(8,20,64,0.12)] select-none transition-transform duration-150 hover:scale-105 ${
        size === 'xs' ? 'px-1.5 py-[2.5px] text-[10px]' : 'px-2 py-[3px] text-[10.5px]'
      } ${meta.pillClass} ${className}`}
    >
      #{effectiveRank}
    </span>
  );
};

/**
 * Compact NFT Rank Banner Card shown inside Member Profiles matching the FOGSLY NFT banner design.
 */
export const MemberNftBannerCard: React.FC<{ rank?: number | null; seedId?: string }> = ({
  rank,
  seedId,
}) => {
  const effectiveRank = resolveMemberRank(rank, seedId);
  if (effectiveRank === null) {
    return null;
  }

  const tier = getTierFromRank(effectiveRank);
  const meta = TIER_META[tier];
  const tierLabel = getTierLabel(tier);

  return (
    <div
      className={`relative inline-flex items-center gap-3 rounded-2xl px-3.5 py-2.5 shadow-sm overflow-hidden ${meta.bannerBg}`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm tabular-nums shrink-0 ${meta.circleBg}`}
      >
        #{effectiveRank}
      </div>
      <div className="pr-14 sm:pr-16">
        <div className={`text-xs sm:text-sm font-extrabold tracking-wide leading-tight ${meta.bannerText}`}>
          {meta.title}
        </div>
        <div className={`text-[10px] opacity-80 font-medium ${meta.bannerText}`}>
          Verified FOGSLY Member Number
        </div>
      </div>
      <span
        className={`absolute top-0 right-0 rounded-bl-xl px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${meta.tagBg}`}
      >
        {tierLabel}
      </span>
    </div>
  );
};
