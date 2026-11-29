import React, { useState } from 'react';
import {
  BadgeCheck,
  Check,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Award,
  CreditCard,
  Clock,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

export interface VerifiedMembershipState {
  active: boolean;
  planId: 'blue-tick' | 'creator-pro' | 'verified-provider' | null;
  planName?: string;
  billingCycle?: 'monthly' | 'annual';
  status: 'none' | 'pending_review' | 'active';
  paymentReference?: string;
  requestedAt?: string;
  activatedAt?: string;
}

interface VerifiedPerksViewProps {
  currentUserName: string;
  isPreviewMode: boolean;
  membership: VerifiedMembershipState;
  onSubmitVerificationRequest: (payload: {
    planId: 'blue-tick' | 'creator-pro' | 'verified-provider';
    planName: string;
    billingCycle: 'monthly' | 'annual';
    paymentReference: string;
    organizationOrHandle: string;
  }) => void;
  onDeactivatePreview?: () => void;
}

interface PaidVerificationPlan {
  id: 'blue-tick' | 'creator-pro' | 'verified-provider';
  name: string;
  badgeLabel: string;
  monthlyPricePkr: number;
  annualPricePkr: number;
  tagline: string;
  popular?: boolean;
  perks: string[];
}

const VERIFICATION_PLANS: PaidVerificationPlan[] = [
  {
    id: 'blue-tick',
    name: 'Verified Blue Tick',
    badgeLabel: 'Verified Member',
    monthlyPricePkr: 1499,
    annualPricePkr: 14990,
    tagline: 'Stand out as an authentic professional across every thread, reply, and connection.',
    perks: [
      'Official FOGSLY Blue Tick badge next to your name everywhere',
      'Higher search visibility in Community & Top People directory',
      'Verified identity trust indicator on Questions & Discussions',
      'Priority support for account & moderation queries',
    ],
  },
  {
    id: 'creator-pro',
    name: 'Creator Pro + Boost',
    badgeLabel: 'Verified Creator',
    monthlyPricePkr: 3499,
    annualPricePkr: 34990,
    tagline: 'Built for mentors, educators, and active builders growing an audience on FOGSLY.',
    popular: true,
    perks: [
      'Everything in Verified Blue Tick',
      '2 monthly post boost credits for Knowledge & Opportunity threads',
      'Creator analytics: post impressions, saves & follower conversion',
      'Priority review queue for submitted community posts',
    ],
  },
  {
    id: 'verified-provider',
    name: 'Verified Provider',
    badgeLabel: 'Verified Organization',
    monthlyPricePkr: 6999,
    annualPricePkr: 69990,
    tagline: 'Ideal for startups, agencies, event hosts, and hiring teams on FOGSLY.',
    perks: [
      'Organization Blue Tick + Verified Provider trust seal',
      'Featured placement eligibility in Fog Jobs & Events discussions',
      'Unlimited team opportunity attachments & campaign tracking',
      'Dedicated verification review & compliance support',
    ],
  },
];

export const VerifiedPerksView: React.FC<VerifiedPerksViewProps> = ({
  currentUserName,
  isPreviewMode,
  membership,
  onSubmitVerificationRequest,
  onDeactivatePreview,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<'blue-tick' | 'creator-pro' | 'verified-provider'>(
    membership.planId || 'creator-pro'
  );
  const [organizationOrHandle, setOrganizationOrHandle] = useState(currentUserName);
  const [paymentReference, setPaymentReference] = useState('');

  const selectedPlan = VERIFICATION_PLANS.find((p) => p.id === selectedPlanId) || VERIFICATION_PLANS[1];
  const price = billingCycle === 'annual' ? selectedPlan.annualPricePkr : selectedPlan.monthlyPricePkr;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentReference.trim()) {
      toast.error('Please enter a payment transaction or billing reference.');
      return;
    }
    onSubmitVerificationRequest({
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      billingCycle,
      paymentReference: paymentReference.trim(),
      organizationOrHandle: organizationOrHandle.trim() || currentUserName,
    });
    setPaymentReference('');
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#2563EB] dark:text-[#489FFF]">
              <BadgeCheck className="w-4 h-4 text-[#489FFF]" />
              <span>FOGSLY VERIFIED · PAID MEMBERSHIPS</span>
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#081440] dark:text-white tracking-tight">
              Get Verified with the FOGSLY Blue Tick
            </h1>
            <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Build immediate credibility with a verified blue checkmark across Community posts, nested discussions, Top People rankings, and opportunity reviews.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 text-xs">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">Preview</span>
              <span className="font-bold text-[#081440] dark:text-white">
                {organizationOrHandle.trim() || currentUserName}
              </span>
              <BadgeCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
              <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#489FFF]">
                {selectedPlan.badgeLabel}
              </span>
            </div>
          </div>

          <div className="inline-flex items-center rounded-xl bg-[#F5F7FB] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                billingCycle === 'annual'
                  ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Annual (2 months free)
            </button>
          </div>
        </div>

        {/* Current Membership Status Strip */}
        {membership.status !== 'none' && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#EFF6FF] dark:bg-[#0D1A33] border border-[#DBEAFE] dark:border-[#1E3A5F] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {membership.active ? (
                <BadgeCheck className="w-5 h-5 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <div className="text-xs">
                <div className="font-bold text-[#081440] dark:text-white flex items-center gap-1.5">
                  <span>
                    {membership.active
                      ? `${membership.planName || 'FOGSLY Verified'} Active`
                      : `${membership.planName || 'Verification'} Request Pending`}
                  </span>
                  {membership.active && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#489FFF]/15 text-[#2563EB] dark:text-[#489FFF] text-[10px] font-bold">
                      Blue Tick Enabled
                    </span>
                  )}
                </div>
                <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                  {membership.paymentReference
                    ? `Reference: ${membership.paymentReference}`
                    : 'Active across your FOGSLY Community profile and posts.'}
                </div>
              </div>
            </div>
            {membership.active && onDeactivatePreview && (
              <button
                type="button"
                onClick={onDeactivatePreview}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset status
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pricing & Perks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {VERIFICATION_PLANS.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const planPrice = billingCycle === 'annual' ? plan.annualPricePkr : plan.monthlyPricePkr;
          return (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-5 border transition-all flex flex-col justify-between bg-white dark:bg-[#0D1527] ${
                isSelected
                  ? 'border-[#2563EB] dark:border-[#489FFF] ring-2 ring-[#489FFF]/20 shadow-sm'
                  : 'border-[#E5EAF2] dark:border-slate-800 hover:border-[#93C5FD]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#081440] dark:text-white">
                    <BadgeCheck className="w-4 h-4 text-[#489FFF]" />
                    {plan.name}
                  </span>
                  {plan.popular && (
                    <span className="px-2 py-0.5 rounded-md bg-[#EBF3FF] dark:bg-[#13223F] text-[#2563EB] dark:text-[#489FFF] text-[10px] font-bold">
                      Most Popular
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-[#081440] dark:text-white tabular-nums">
                    PKR {planPrice.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">
                    /{billingCycle === 'annual' ? 'year' : 'month'}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {plan.tagline}
                </p>

                <ul className="mt-4 space-y-2 border-t border-[#E5EAF2] dark:border-slate-800 pt-3.5">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <Check className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`mt-5 w-full py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-[#F5F7FB] dark:bg-slate-800 text-[#081440] dark:text-white hover:bg-[#EBF3FF] dark:hover:bg-slate-700'
                }`}
              >
                {isSelected ? 'Selected Plan' : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Checkout / Verification Application Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(8,20,64,0.03)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5EAF2] dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">
              Complete Verification Order · {selectedPlan.name}
            </h2>
          </div>
          <span className="text-sm font-extrabold text-[#081440] dark:text-[#489FFF] tabular-nums">
            PKR {price.toLocaleString()} / {billingCycle === 'annual' ? 'yr' : 'mo'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Display Name or Organization
            </label>
            <input
              type="text"
              required
              value={organizationOrHandle}
              onChange={(e) => setOrganizationOrHandle(e.target.value)}
              placeholder="Your verified name on FOGSLY"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Payment / Transaction Reference
            </label>
            <input
              type="text"
              required
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="e.g. TXN-FOGSLY-94821"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
            <span>Identity & profile integrity verified</span>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <TrendingUp className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
            <span>Boosted discovery across feeds</span>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Award className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
            <span>Instant Blue Tick badge preview</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EAF2] dark:border-slate-800">
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#489FFF] shrink-0" />
            <span>
              Instant Activation: Your Blue Tick badge enables immediately across Community posts and profile cards.
            </span>
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold transition-colors"
          >
            <BadgeCheck className="w-4 h-4" />
            <span>Activate Blue Tick</span>
          </button>
        </div>
      </form>
    </div>
  );
};
