import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Calendar,
  Check,
  ShieldCheck,
  Clock,
  AlertCircle,
  ExternalLink,
  BarChart3,
  Receipt,
  Eye,
} from 'lucide-react';
import {
  EventPromotionCampaign,
  PromotionPackage,
} from './types';
import { EventItem } from '../events/eventsData';

interface PromoteEventViewProps {
  currentUserId: string;
  currentUserName: string;
  liveEvents: EventItem[];
  packages: PromotionPackage[];
  myCampaigns: EventPromotionCampaign[];
  onSubmitCampaign: (payload: {
    event: EventItem;
    pkg: PromotionPackage;
    campaignNote: string;
    paymentReference: string;
  }) => void;
  onNavigateEvents: () => void;
}

export const PromoteEventView: React.FC<PromoteEventViewProps> = ({
  liveEvents,
  packages,
  myCampaigns,
  onSubmitCampaign,
  onNavigateEvents,
}) => {
  const activePackages = useMemo(() => packages.filter((p) => p.isActive), [packages]);
  const eligibleEvents = useMemo(
    () => liveEvents.filter((e) => e.status !== 'past'),
    [liveEvents]
  );

  const [selectedEventId, setSelectedEventId] = useState<string>(eligibleEvents[0]?.id || '');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(activePackages[0]?.id || '');
  const [campaignNote, setCampaignNote] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const selectedEvent = eligibleEvents.find((e) => e.id === selectedEventId) || null;
  const selectedPackage = activePackages.find((p) => p.id === selectedPackageId) || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !selectedPackage) return;
    onSubmitCampaign({
      event: selectedEvent,
      pkg: selectedPackage,
      campaignNote: campaignNote.trim(),
      paymentReference: paymentReference.trim(),
    });
    setCampaignNote('');
    setPaymentReference('');
    setSubmittedNotice(true);
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#081440] dark:text-[#489FFF]" />
              <h1 className="text-lg font-bold text-[#081440] dark:text-white">
                Promote an Event in FOGSLY Community
              </h1>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Ordinary Community discussions and organic event links are always free. Paid promotion is strictly optional for organizers who want dedicated, clearly labeled Sponsored, Promoted, or Featured event placements.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateEvents}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#489FFF]"
          >
            <span>Open FOGSLY Events</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-[#489FFF] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-white">Review-First Payment Policy: </span>
            Campaigns are reviewed by FOGSLY moderators and verified against payment confirmation before going live. No placement activates without verified payment status. Rejected paid promotions with verified payments qualify for a 100% refund or FOGSLY credit tracked in Admin Promotions.
          </div>
        </div>
      </div>

      {submittedNotice && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
          <Check className="w-4 h-4 shrink-0" />
          <span>
            Promotion campaign submitted for moderation review and payment verification. Track its real-time status below.
          </span>
        </div>
      )}

      {/* Campaign Builder Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-5"
      >
        {/* Step 1: Select Eligible Event */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            1. Select an Active FOGSLY Event
          </label>
          {eligibleEvents.length === 0 ? (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3">
              <span>No upcoming FOGSLY events available. Create an event in the Events module first.</span>
              <button
                type="button"
                onClick={onNavigateEvents}
                className="font-semibold underline shrink-0"
              >
                Go to Events
              </button>
            </div>
          ) : (
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {eligibleEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} — {ev.organizerName || ev.host} ({ev.startDate} · {ev.location || ev.type})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Step 2: Select Configurable Package */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            2. Choose Promotional Package (Admin-Configured)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activePackages.map((pkg) => {
              const selected = pkg.id === selectedPackageId;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between ${
                    selected
                      ? 'border-[#081440] dark:border-[#489FFF] bg-[#489FFF]/8'
                      : 'border-[#E5EAF2] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#081440]/10 dark:bg-[#489FFF]/15 text-[#081440] dark:text-[#489FFF]">
                        {pkg.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        {pkg.durationDays} days
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {pkg.name}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {pkg.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E5EAF2] dark:border-slate-800">
                    <div className="text-base font-bold text-[#081440] dark:text-white tabular-nums">
                      {pkg.currency} {pkg.priceAmount.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Placement: {pkg.placement.replace('_', ' ')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {selectedPackage && (
            <p className="text-[11px] text-slate-500 mt-2">
              Conditions: {selectedPackage.conditions}
            </p>
          )}
        </div>

        {/* Step 3: Campaign Notes & Payment Verification Reference */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Campaign Notes <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={campaignNote}
              onChange={(e) => setCampaignNote(e.target.value)}
              placeholder="Target audience or key highlight for moderators..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Receipt className="w-3.5 h-3.5 text-slate-400" />
              Payment Reference / Transfer ID <span className="text-slate-400 font-normal">(optional now)</span>
            </label>
            <input
              type="text"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="Enter bank/gateway receipt ID for admin verification..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Live Sponsored Placement Preview */}
        {selectedEvent && selectedPackage && (
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#DBEAFE] dark:border-[#1E3A5F] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#081440] dark:text-[#489FFF]">
                <Eye className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" />
                <span>Live Placement Preview ({selectedPackage.placement.replace('_', ' ')})</span>
              </span>
              <span className="font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#489FFF]">
                {selectedPackage.label}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500">
                  {selectedEvent.startDate} · {selectedEvent.location || selectedEvent.type}
                </div>
                <div className="text-xs font-bold text-[#081440] dark:text-white truncate mt-0.5">
                  {selectedEvent.title}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  Hosted by {selectedEvent.organizerName || selectedEvent.host}
                </div>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-[11px] font-semibold">
                View Event
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EAF2] dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Status begins as <strong>Pending Review</strong>. Payment must be verified before activation.
            </span>
          </div>
          <button
            type="submit"
            disabled={!selectedEvent || !selectedPackage}
            className="px-5 py-2.5 rounded-lg bg-[#081440] hover:bg-[#0d1f5c] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45"
          >
            Submit Promotion Request
          </button>
        </div>
      </form>

      {/* My Promotion Campaigns Status & Real Analytics */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#489FFF]" />
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">
            Your Event Promotion Campaigns ({myCampaigns.length})
          </h2>
        </div>

        {myCampaigns.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            You have not submitted any paid event promotions yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {myCampaigns.map((c) => {
              const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
              return (
                <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {c.eventTitle}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {c.label}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${
                          c.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : c.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      {c.packageName} · {c.currency} {c.priceAmount.toLocaleString()} · Payment:{' '}
                      <strong className="capitalize">{c.paymentStatus.replace('_', ' ')}</strong>
                      {c.expiresAt && (
                        <>
                          {' · '}
                          <Clock className="w-3 h-3 inline mr-0.5" />
                          Expires {new Date(c.expiresAt).toLocaleDateString()}
                        </>
                      )}
                    </div>
                    {c.rejectionReason && (
                      <div className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                        Reason: {c.rejectionReason}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                    <div className="text-right">
                      <div className="font-bold text-slate-900 dark:text-white">{c.impressions}</div>
                      <div className="text-[10px] text-slate-400">Impressions</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900 dark:text-white">{c.clicks}</div>
                      <div className="text-[10px] text-slate-400">Clicks</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#081440] dark:text-[#489FFF]">{ctr}%</div>
                      <div className="text-[10px] text-slate-400">CTR</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
