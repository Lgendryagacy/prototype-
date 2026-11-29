import React, { useState, useMemo } from 'react';
import { Trophy, Star, ShieldCheck, Info, Briefcase, Calendar, Award, Search, BadgeCheck, X } from 'lucide-react';
import { CommunityAuthor, OpportunityRating } from './types';
import { computeTopPeopleLeaderboard } from '../../services/communityService';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface TopPeopleViewProps {
  ratings: OpportunityRating[];
  members: CommunityAuthor[];
  onOpenProfile: (author: CommunityAuthor) => void;
}

export const TopPeopleView: React.FC<TopPeopleViewProps> = ({
  ratings,
  members,
  onOpenProfile,
}) => {
  const [providerFilter, setProviderFilter] = useState<'all' | 'job' | 'event'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    ratings
      .filter((r) => r.status === 'active')
      .forEach((r) => {
        if (r.entityCategory) set.add(r.entityCategory);
      });
    return Array.from(set).sort();
  }, [ratings]);

  const rankedBase = useMemo(
    () => computeTopPeopleLeaderboard(ratings, members, providerFilter, categoryFilter),
    [ratings, members, providerFilter, categoryFilter]
  );

  const ranked = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedBase.filter((entry) => {
      const memberObj = members.find((m) => m.id === entry.providerId);
      if (verifiedOnly && !memberObj?.verified) return false;
      if (!q) return true;
      return (
        entry.providerName.toLowerCase().includes(q) ||
        entry.providerUsername.toLowerCase().includes(q) ||
        entry.providerHeadline.toLowerCase().includes(q) ||
        entry.primaryCategory.toLowerCase().includes(q)
      );
    });
  }, [rankedBase, members, searchQuery, verifiedOnly]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#081440] dark:text-[#489FFF]" />
              <h1 className="text-lg font-bold text-[#081440] dark:text-white">
                Top People — Credible Opportunity Providers
              </h1>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Rankings reflect verified ratings on eligible Fog Jobs and FOGSLY Events listings published or managed by each member — never personal popularity scores.
            </p>
          </div>
        </div>

        {/* Transparent Ranking Methodology */}
        <div className="mt-4 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-[#489FFF] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-white">Transparent Scoring: </span>
            Weighted Bayesian average across active opportunity ratings, verified interaction weight, recency factor (45 days), and anti-manipulation safeguards. A single unverified review cannot rank a provider #1.
          </div>
        </div>

        {/* Filters & Search */}
        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'Top Opportunity Providers', icon: Award },
                { id: 'job', label: 'Top Job Providers', icon: Briefcase },
                { id: 'event', label: 'Top Event Organizers', icon: Calendar },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = providerFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProviderFilter(tab.id as 'all' | 'job' | 'event')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Filter leaderboard by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search providers by name, @username, or skill..."
                className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#489FFF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear leaderboard search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => setVerifiedOnly((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                verifiedOnly
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] dark:border-[#489FFF] dark:bg-[#489FFF]/15 dark:text-[#489FFF]'
                  : 'border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-[#489FFF]'
              }`}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Verified Only</span>
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard List */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl divide-y divide-[#E5EAF2] dark:divide-slate-800">
        {ranked.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Trophy className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              No ranked providers for this filter yet
            </div>
            <p className="text-xs text-slate-500">
              Providers appear here once eligible opportunities receive credible verified ratings.
            </p>
            {(searchQuery || verifiedOnly || providerFilter !== 'all' || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setVerifiedOnly(false);
                  setProviderFilter('all');
                  setCategoryFilter('all');
                }}
                className="mt-1 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
              >
                Reset leaderboard filters
              </button>
            )}
          </div>
        ) : (
          ranked.map((entry) => {
            const memberObj = members.find((m) => m.id === entry.providerId);
            return (
              <div
                key={entry.providerId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm tabular-nums shrink-0 ${
                      entry.rank === 1
                        ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                        : entry.rank === 2
                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                        : entry.rank === 3
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    #{entry.rank}
                  </div>

                  <MemberAvatar
                    src={entry.providerAvatar}
                    name={entry.providerName}
                    size="lg"
                    className="w-11 h-11"
                  />

                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => memberObj && onOpenProfile(memberObj)}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white hover:text-[#2563EB] dark:hover:text-[#489FFF] max-w-full text-left"
                    >
                      <span className="truncate">{entry.providerName}</span>
                      {memberObj?.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
                      )}
                      <MemberRankBadge
                        rank={memberObj?.rank}
                        seedId={entry.providerId || entry.providerUsername}
                        size="xs"
                      />
                    </button>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {entry.providerHeadline}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 mt-0.5">
                      <span>{entry.primaryCategory}</span>
                      <span>·</span>
                      <span className="tabular-nums">
                        {entry.listingsCount} rated {entry.listingsCount === 1 ? 'listing' : 'listings'}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                        <ShieldCheck className="w-3 h-3" />
                        {entry.verifiedRatingsCount} verified
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5EAF2] dark:border-slate-800">
                  <div className="flex items-center gap-1 text-base font-bold text-[#081440] dark:text-white tabular-nums">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{entry.averageRating.toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {entry.validRatingsCount} valid {entry.validRatingsCount === 1 ? 'rating' : 'ratings'} · Score {entry.weightedScore.toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
