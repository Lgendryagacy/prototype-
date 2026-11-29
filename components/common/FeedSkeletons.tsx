import React from 'react';

/**
 * Skeleton loading card for the CommunityPage feed.
 * Mirrors PostCard's exact vertical rhythm: author row, badge strip below author,
 * title, body copy, optional opportunity preview, tags, and interaction bar.
 */
export const CommunityPostSkeleton: React.FC<{ withAttachment?: boolean }> = ({
  withAttachment = false,
}) => {
  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 shadow-[0_1px_2px_rgba(8,20,64,0.03)] animate-pulse space-y-4">
      {/* Author & Header Metadata */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-28 sm:w-36 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-3.5 rounded-full bg-[#489FFF]/25 shrink-0" />
            </div>
            <div className="h-3 w-40 sm:w-52 rounded-md bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
        <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0" />
      </div>

      {/* Category & Post Type Badge Strip (below author header) */}
      <div className="flex items-center gap-2">
        <div className="h-5 w-20 rounded-md bg-[#EBF3FF] dark:bg-[#489FFF]/15" />
        <div className="h-5 w-24 rounded-md bg-slate-100 dark:bg-slate-800/80" />
      </div>

      {/* Post Title */}
      <div className="space-y-2">
        <div className="h-5 w-4/5 rounded-md bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* Post Body Lines */}
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded-md bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-3.5 w-11/12 rounded-md bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-3.5 w-2/3 rounded-md bg-slate-100 dark:bg-slate-800/70" />
      </div>

      {/* Optional Opportunity / Media Preview Block */}
      {withAttachment && (
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-[#EBF3FF] dark:bg-[#489FFF]/15 shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 w-40 sm:w-52 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-28 sm:w-36 rounded-md bg-slate-100 dark:bg-slate-800/70" />
            </div>
          </div>
          <div className="h-8 w-20 rounded-lg bg-[#081440]/10 dark:bg-[#489FFF]/15 shrink-0" />
        </div>
      )}

      {/* Tags Placeholder */}
      <div className="flex items-center gap-2 pt-0.5">
        <div className="h-5 w-14 rounded-md bg-slate-100 dark:bg-slate-800/60" />
        <div className="h-5 w-16 rounded-md bg-slate-100 dark:bg-slate-800/60" />
        <div className="h-5 w-20 rounded-md bg-slate-100 dark:bg-slate-800/60" />
      </div>

      {/* Action Row */}
      <div className="pt-3 border-t border-[#E5EAF2] dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-8 w-20 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="hidden sm:block h-8 w-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
};

/**
 * Stack of Community feed skeleton cards with accessible loading semantics.
 */
export const CommunityFeedSkeletonList: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading community posts"
      className="space-y-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <CommunityPostSkeleton key={idx} withAttachment={idx === 1} />
      ))}
      <span className="sr-only">Loading community discussions...</span>
    </div>
  );
};

/**
 * Skeleton card for Community right sidebar panels (Trending Topics / People / Events).
 */
export const CommunitySidebarSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-4 space-y-3 animate-pulse">
      <div className="h-4 w-32 rounded-md bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-2.5">
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2.5 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Skeleton loading card for the Job Board (JobsExplorer & FogPhysicalJobsPage).
 * Matches the clean layout of JobsExplorer job cards.
 */
export const JobCardSkeleton: React.FC = () => {
  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0E131F] border border-[#E5EAF2] dark:border-slate-800/80 shadow-[0_1px_2px_rgba(8,20,64,0.03)] animate-pulse">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Logo Placeholder */}
          <div className="w-14 h-14 rounded-2xl bg-[#EBF3FF] dark:bg-slate-800 shrink-0" />

          {/* Job Details */}
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-3.5 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-20 rounded-md bg-[#EBF3FF] dark:bg-[#489FFF]/15" />
              <div className="h-4 w-24 rounded-md bg-slate-100 dark:bg-slate-800" />
            </div>

            <div className="h-5 w-3/4 sm:w-64 rounded-md bg-slate-200 dark:bg-slate-800" />

            <div className="flex flex-wrap items-center gap-3">
              <div className="h-3.5 w-28 rounded-md bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-3.5 w-24 rounded-md bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-3.5 w-20 rounded-md bg-slate-100 dark:bg-slate-800/70" />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <div className="h-5 w-14 rounded-md bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-5 w-16 rounded-md bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-5 w-20 rounded-md bg-slate-100 dark:bg-slate-800/60" />
            </div>
          </div>
        </div>

        {/* Action Button Placeholder */}
        <div className="flex items-center justify-between lg:flex-col lg:items-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80 shrink-0">
          <div className="h-4 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-9 w-28 rounded-xl bg-[#081440]/15 dark:bg-[#489FFF]/20" />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Full Job Board skeleton section including results counter bar and stacked JobCardSkeletons.
 */
export const JobBoardSkeletonList: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading job opportunities"
      className="space-y-4"
    >
      <div className="flex items-center justify-between px-1 animate-pulse">
        <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3.5 w-32 rounded bg-slate-100 dark:bg-slate-800/70" />
      </div>
      {Array.from({ length: count }).map((_, idx) => (
        <JobCardSkeleton key={idx} />
      ))}
      <span className="sr-only">Loading verified FOGSLY job listings...</span>
    </div>
  );
};

/**
 * Skeleton loading card for the Events feed.
 * Matches the 3-column grid layout of EventsExplorer cards.
 */
export const EventCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200/80 dark:border-slate-800/80 overflow-hidden animate-pulse flex flex-col justify-between">
      {/* Banner Placeholder */}
      <div className="h-48 w-full bg-slate-200 dark:bg-slate-800 relative">
        <div className="absolute top-3 left-3 h-6 w-20 rounded-xl bg-slate-900/40" />
        <div className="absolute top-3 right-3 h-5 w-16 rounded-full bg-slate-900/40" />
      </div>

      {/* Event Details */}
      <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="h-3.5 w-24 rounded-full bg-slate-100 dark:bg-slate-800" />
          <div className="h-5 w-5/6 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-4/5 rounded-md bg-slate-100 dark:bg-slate-800/60" />
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-28 rounded-md bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-3.5 w-16 rounded-md bg-slate-100 dark:bg-slate-800/60" />
          </div>
          <div className="h-10 w-full rounded-xl bg-slate-200 dark:bg-slate-800 mt-2" />
        </div>
      </div>
    </div>
  );
};
