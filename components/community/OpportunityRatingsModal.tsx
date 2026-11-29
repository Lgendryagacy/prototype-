import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Star,
  ShieldCheck,
  AlertCircle,
  Trash2,
  Edit3,
  Flag,
} from 'lucide-react';
import {
  OpportunityRating,
  ResolvedOpportunityPreview,
} from './types';
import { checkOpportunityRatingEligibility } from '../../services/communityService';
import { formatRelativeTime } from './communityData';
import { MemberAvatar } from './MemberAvatar';

interface OpportunityRatingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity: ResolvedOpportunityPreview | null;
  ratings: OpportunityRating[];
  currentUserId?: string;
  onSubmitRating: (payload: {
    opportunity: ResolvedOpportunityPreview;
    stars: 1 | 2 | 3 | 4 | 5;
    reviewText: string;
    verifiedInteraction: boolean;
    interactionEvidence?: string;
  }) => void;
  onDeleteRating: (ratingId: string) => void;
  onReportRating: (rating: OpportunityRating) => void;
}

export const OpportunityRatingsModal: React.FC<OpportunityRatingsModalProps> = ({
  isOpen,
  onClose,
  opportunity,
  ratings,
  currentUserId,
  onSubmitRating,
  onDeleteRating,
  onReportRating,
}) => {
  const listingRatings = useMemo(() => {
    if (!opportunity) return [];
    return ratings
      .filter(
        (r) =>
          r.status === 'active' &&
          r.sourceModule === opportunity.sourceModule &&
          r.entityId === opportunity.sourceEntityId
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [ratings, opportunity]);

  const existingMyRating = useMemo(
    () => (currentUserId ? listingRatings.find((r) => r.reviewerId === currentUserId) : undefined),
    [listingRatings, currentUserId]
  );

  const [stars, setStars] = useState<1 | 2 | 3 | 4 | 5>(existingMyRating?.stars || 5);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [reviewText, setReviewText] = useState(existingMyRating?.reviewText || '');
  const [isEditing, setIsEditing] = useState(!existingMyRating);

  const oppKey = opportunity ? `${opportunity.sourceModule}:${opportunity.sourceEntityId}` : '';
  const existingId = existingMyRating?.id || '';

  useEffect(() => {
    if (!isOpen) return;
    setStars(existingMyRating?.stars || 5);
    setReviewText(existingMyRating?.reviewText || '');
    setIsEditing(!existingMyRating);
    setHoverStar(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, oppKey, existingId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !opportunity) return null;

  const eligibility = checkOpportunityRatingEligibility(
    currentUserId,
    opportunity.sourceModule,
    opportunity.sourceEntityId,
    opportunity.providerId
  );

  const totalCount = listingRatings.length;
  const avg =
    totalCount > 0
      ? listingRatings.reduce((sum, r) => sum + r.stars, 0) / totalCount
      : 0;

  const distribution = [5, 4, 3, 2, 1].map((starVal) => {
    const count = listingRatings.filter((r) => r.stars === starVal).length;
    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    return { starVal, count, pct };
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibility.canRate) return;
    onSubmitRating({
      opportunity,
      stars,
      reviewText: reviewText.trim(),
      verifiedInteraction: eligibility.verifiedInteraction,
      interactionEvidence: eligibility.interactionEvidence,
    });
    setIsEditing(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ratings and reviews for ${opportunity.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#489FFF]">
              Opportunity Ratings & Reviews
            </div>
            <h3 className="text-base font-bold text-[#081440] dark:text-white mt-0.5">
              {opportunity.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Provider: {opportunity.providerName} · {opportunity.category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ratings dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Summary & 5-Star Distribution */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800">
            <div className="sm:col-span-4 flex flex-col items-center justify-center text-center sm:border-r border-[#E5EAF2] dark:border-slate-800 sm:pr-4">
              <div className="text-3xl font-bold text-[#081440] dark:text-white tabular-nums">
                {totalCount > 0 ? avg.toFixed(1) : '—'}
              </div>
              <div className="flex items-center gap-0.5 my-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(avg)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {totalCount} {totalCount === 1 ? 'rating' : 'ratings'}
              </div>
            </div>

            <div className="sm:col-span-8 space-y-1.5">
              {distribution.map((row) => (
                <div key={row.starVal} className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="w-7 text-right font-medium text-slate-600 dark:text-slate-300">
                    {row.starVal}★
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-slate-400">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Submit / Edit Own Rating */}
          <div className="p-4 rounded-xl border border-[#E5EAF2] dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {existingMyRating ? 'Your Rating' : 'Rate this Opportunity'}
              </h4>
              {eligibility.canRate && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                    eligibility.verifiedInteraction
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {eligibility.verifiedInteraction
                    ? 'Verified Interaction Eligible'
                    : 'Unverified Member Review'}
                </span>
              )}
            </div>

            {!eligibility.canRate ? (
              <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{eligibility.reason}</span>
              </div>
            ) : existingMyRating && !isEditing ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= existingMyRating.stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStars(existingMyRating.stars);
                        setReviewText(existingMyRating.reviewText || '');
                        setIsEditing(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRating(existingMyRating.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
                {existingMyRating.reviewText && (
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {existingMyRating.reviewText}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-3">
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseEnter={() => setHoverStar(s)}
                      onMouseLeave={() => setHoverStar(0)}
                      onClick={() => setStars(s)}
                      className="p-0.5 focus:outline-none"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          s <= (hoverStar || stars)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {stars} / 5
                  </span>
                </div>

                <textarea
                  rows={3}
                  maxLength={800}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share objective feedback about clarity, responsiveness, and opportunity quality (optional)..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                />

                {eligibility.interactionEvidence && (
                  <p className="text-[11px] text-slate-500">
                    Provenance: {eligibility.interactionEvidence}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  {existingMyRating && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
                  >
                    {existingMyRating ? 'Update Rating' : 'Submit Rating'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Review List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Reviews ({totalCount})
            </h4>
            {listingRatings.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No reviews submitted for this listing yet.
              </p>
            ) : (
              listingRatings.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/50 border border-[#E5EAF2] dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MemberAvatar
                        src={r.reviewerAvatar}
                        name={r.reviewerName}
                        size="sm"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {r.reviewerName}
                          </span>
                          {r.verifiedInteraction && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <ShieldCheck className="w-3 h-3" /> Verified
                            </span>
                          )}
                          <span className="text-slate-400">· {formatRelativeTime(r.updatedAt)}</span>
                        </div>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= r.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {currentUserId && r.reviewerId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => onReportRating(r)}
                        className="text-[11px] text-slate-400 hover:text-rose-500 inline-flex items-center gap-1"
                      >
                        <Flag className="w-3 h-3" /> Report
                      </button>
                    )}
                  </div>
                  {r.reviewText && (
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                      {r.reviewText}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
