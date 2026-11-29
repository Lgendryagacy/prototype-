import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  Flag,
  Users,
  Hash,
  Star,
  Megaphone,
  BarChart3,
  Check,
  X,
  RotateCcw,
  AlertTriangle,
  Plus,
  Receipt,
  Clock,
  Lock,
  UserPlus,
  GitMerge,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  CommunityAnalyticsEvent,
  CommunityAppeal,
  CommunityAuthor,
  CommunityCategory,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityMessage,
  CommunityPost,
  CommunityReport,
  EventPromotionCampaign,
  ModerationAuditLog,
  OpportunityRating,
  PromotionLabel,
  PromotionPackage,
  ReportStatus,
  UserModerationStatus,
} from './types';
import { computeRealAnalytics } from '../../services/communityService';
import { formatRelativeTime, REPORT_REASON_LABELS } from './communityData';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';

interface AdminDashboardViewProps {
  isAdmin: boolean;
  initialTab?: AdminTab;
  posts: CommunityPost[];
  comments: CommunityComment[];
  members: CommunityAuthor[];
  categories: CommunityCategory[];
  connections: CommunityConnectionRecord[];
  messages: CommunityMessage[];
  ratings: OpportunityRating[];
  reports: CommunityReport[];
  appeals: CommunityAppeal[];
  auditLogs: ModerationAuditLog[];
  packages: PromotionPackage[];
  promotions: EventPromotionCampaign[];
  analyticsEvents: CommunityAnalyticsEvent[];
  onModeratePost: (
    postId: string,
    decision: 'approved' | 'rejected' | 'changes_requested' | 'removed' | 'restored',
    reason: string
  ) => void;
  onUpdateReportStatus: (reportId: string, status: ReportStatus, note: string) => void;
  onResolveAppeal: (appealId: string, decision: 'approved' | 'rejected', note: string) => void;
  onModerateUser: (userId: string, status: UserModerationStatus, reason: string) => void;
  onManageCategory: (action: {
    type: 'create' | 'rename' | 'disable' | 'enable' | 'approve' | 'merge';
    categoryId?: string;
    name?: string;
    description?: string;
    mergeTargetSlug?: string;
  }) => void;
  onRemoveRating: (ratingId: string, reason: string) => void;
  onPublishAnnouncement: (title: string, content: string, category: string, pinned: boolean) => void;
  onSavePackage: (pkg: PromotionPackage) => void;
  onModeratePromotion: (
    promotionId: string,
    action: 'verify_payment' | 'approve' | 'reject' | 'refund',
    reason?: string
  ) => void;
}

type AdminTab =
  | 'overview'
  | 'posts'
  | 'reports'
  | 'users'
  | 'connections'
  | 'categories'
  | 'ratings'
  | 'announcements'
  | 'promotions'
  | 'analytics';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  isAdmin,
  initialTab,
  posts,
  comments,
  members,
  categories,
  connections,
  messages,
  ratings,
  reports,
  appeals,
  auditLogs,
  packages,
  promotions,
  analyticsEvents,
  onModeratePost,
  onUpdateReportStatus,
  onResolveAppeal,
  onModerateUser,
  onManageCategory,
  onRemoveRating,
  onPublishAnnouncement,
  onSavePackage,
  onModeratePromotion,
}) => {
  const hasPendingPostsInitial = posts.some((p) => p.status === 'pending' || p.status === 'changes_requested');
  const [tab, setTab] = useState<AdminTab>(initialTab || (hasPendingPostsInitial ? 'posts' : 'overview'));

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab]);

  const [postStatusFilter, setPostStatusFilter] = useState<string>('pending');
  const [postSearch, setPostSearch] = useState('');
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [userSearch, setUserSearch] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [renameValues, setRenameValues] = useState<Record<string, string>>({});
  const [mergeTargets, setMergeTargets] = useState<Record<string, string>>({});
  const [analyticsRange, setAnalyticsRange] = useState<'7d' | '30d' | 'all'>('all');
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState('Networking');
  const [annPinned, setAnnPinned] = useState(true);

  const [editingPkg, setEditingPkg] = useState<PromotionPackage | null>(null);

  const analytics = useMemo(
    () =>
      computeRealAnalytics({
        members,
        posts,
        comments,
        connections,
        messages,
        reports,
        promotions,
        events: analyticsEvents,
        daysFilter: analyticsRange,
      }),
    [members, posts, comments, connections, messages, reports, promotions, analyticsEvents, analyticsRange]
  );

  const connectionGovernanceRows = useMemo(() => {
    return members
      .map((m) => {
        const sent = connections.filter((c) => c.senderId === m.id);
        const received = connections.filter((c) => c.receiverId === m.id);
        const accepted = connections.filter(
          (c) => c.status === 'accepted' && (c.senderId === m.id || c.receiverId === m.id)
        ).length;
        const pendingSent = sent.filter((c) => c.status === 'pending').length;
        const declinedSent = sent.filter((c) => c.status === 'declined').length;
        const receivedCount = received.length;
        const spamSignal = declinedSent >= 3 || (pendingSent >= 6 && accepted === 0);
        return {
          member: m,
          accepted,
          pendingSent,
          declinedSent,
          receivedCount,
          spamSignal,
        };
      })
      .sort((a, b) => Number(b.spamSignal) - Number(a.spamSignal) || b.pendingSent - a.pendingSent || b.accepted - a.accepted);
  }, [members, connections]);

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
        <Lock className="w-9 h-9 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-[#081440] dark:text-white">
          Administrator Permissions Required
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          The FOGSLY Community Admin Dashboard is restricted to verified administrators and moderators.
        </p>
      </div>
    );
  }

  const filteredPosts = posts
    .filter((p) => {
      const matchStatus =
        postStatusFilter === 'all'
          ? true
          : postStatusFilter === 'pending'
          ? p.status === 'pending' || p.status === 'changes_requested'
          : p.status === postStatusFilter;
      const q = postSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q);
      return matchStatus && matchQ;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredMembers = members.filter((m) => {
    const q = userSearch.trim().toLowerCase();
    return (
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.username.toLowerCase().includes(q) ||
      m.headline.toLowerCase().includes(q)
    );
  });

  const tabs: Array<{ id: AdminTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: ShieldCheck },
    { id: 'posts', label: 'Posts', icon: FileText, badge: analytics.pendingPosts },
    { id: 'reports', label: 'Reports', icon: Flag, badge: analytics.openReports },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'connections', label: 'Connections', icon: UserPlus },
    { id: 'categories', label: 'Categories', icon: Hash },
    { id: 'ratings', label: 'Ratings', icon: Star },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'promotions', label: 'Promotions', icon: Receipt },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="space-y-4">
      {/* Admin Header + Navigation */}
      <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#081440] dark:text-[#489FFF]" />
              <h1 className="text-lg font-bold text-[#081440] dark:text-white">
                FOGSLY Community Admin Console
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time moderation queue, trust & ratings governance, configurable promotions, and live database analytics.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:pb-0">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-rose-500 text-white text-[10px] font-bold tabular-nums">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { label: 'Community Users', value: analytics.totalUsers, sub: `DAU ${analytics.dau} · WAU ${analytics.wau} · MAU ${analytics.mau}` },
              { label: 'Pending Review', value: analytics.pendingPosts, sub: `${analytics.approvedPosts} approved · ${analytics.rejectedPosts} rejected` },
              { label: 'Total Posts', value: analytics.totalPosts, sub: `${analytics.totalViews} total views` },
              { label: 'Engagement', value: `${analytics.engagementRatePct}%`, sub: `${analytics.totalReactions} reactions · ${analytics.totalComments} comments` },
              { label: 'Connections', value: analytics.totalConnections, sub: `${analytics.totalMessages} private messages` },
              { label: 'Open Reports', value: analytics.openReports, sub: `${analytics.totalReports} total reports` },
              { label: 'Active Promotions', value: analytics.activePromotions, sub: `${analytics.promotionImpressions} impr · ${analytics.promotionCTR}% CTR` },
              { label: 'Verified Promo Revenue', value: `PKR ${analytics.verifiedPromotionRevenuePKR.toLocaleString()}`, sub: 'Verified payments only' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800"
              >
                <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
                <div className="text-xl font-bold text-[#081440] dark:text-white mt-1 tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 tabular-nums">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Recent Audit Trail */}
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Recent Moderation Audit Trail ({auditLogs.length})
              </h2>
              {auditLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(auditLogs, null, 2)], {
                      type: 'application/json',
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `fogsly-community-audit-${new Date().toISOString().slice(0, 10)}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-[#081440] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-[#489FFF]"
                >
                  <Download className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF]" /> Export Audit JSON
                </button>
              )}
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No moderation actions recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800 text-xs">
                {auditLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {log.moderatorName}
                      </span>{' '}
                      <span className="text-[#2563EB] dark:text-[#489FFF] font-medium">{log.action.replace(/_/g, ' ')}</span>{' '}
                      <span className="text-slate-500">
                        ({log.targetType} #{log.targetId.slice(0, 10)})
                      </span>
                      {log.reason && <span className="text-slate-600 dark:text-slate-300"> — {log.reason}</span>}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatRelativeTime(log.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* POSTS MODERATION */}
      {tab === 'posts' && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['pending', 'approved', 'rejected', 'removed', 'all'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPostStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    postStatusFilter === st
                      ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={postSearch}
              onChange={(e) => setPostSearch(e.target.value)}
              placeholder="Search posts or authors..."
              className="px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          {filteredPosts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No posts matching this filter.</p>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="inline-flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">{p.author.name}</span>
                      <MemberRankBadge
                        rank={p.author.rank ?? members.find((m) => m.id === p.authorId)?.rank}
                        seedId={p.authorId || p.author.username}
                        size="xs"
                      />
                      <span className="text-slate-400">
                        · {p.category} · {formatRelativeTime(p.createdAt)}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {p.status}
                    </span>
                  </div>

                  {p.title && <div className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</div>}
                  <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line line-clamp-4">
                    {p.content}
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E5EAF2] dark:border-slate-800">
                    <input
                      type="text"
                      value={reasonDrafts[p.id] || ''}
                      onChange={(e) => setReasonDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Moderation note or rejection reason..."
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      {p.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => onModeratePost(p.id, 'approved', reasonDrafts[p.id] || 'Approved by moderator')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {p.status !== 'changes_requested' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModeratePost(
                              p.id,
                              'changes_requested',
                              reasonDrafts[p.id] || 'Please clarify details and resubmit.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold"
                        >
                          Request Changes
                        </button>
                      )}
                      {p.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModeratePost(
                              p.id,
                              'rejected',
                              reasonDrafts[p.id] || 'Does not meet FOGSLY Community quality guidelines.'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      )}
                      {p.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModeratePost(p.id, 'removed', reasonDrafts[p.id] || 'Removed after moderation review')
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-600 text-xs font-semibold"
                        >
                          Remove
                        </button>
                      )}
                      {p.status === 'removed' && (
                        <button
                          type="button"
                          onClick={() => onModeratePost(p.id, 'restored', reasonDrafts[p.id] || 'Restored by admin')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-400 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restore
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS & APPEALS */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">
              Reports Queue ({reports.length})
            </h2>
            {reports.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No reports submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white capitalize">
                        {rep.targetType} · {REPORT_REASON_LABELS[rep.reason]}
                      </span>
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                        {rep.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Reported by {rep.reporterName} · {formatRelativeTime(rep.createdAt)}
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200">
                      {rep.targetPreview}
                    </div>
                    {rep.explanation && (
                      <div className="text-xs text-slate-500">Details: {rep.explanation}</div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(['under_review', 'resolved', 'dismissed', 'escalated'] as ReportStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateReportStatus(rep.id, st, `Marked ${st} by admin`)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                            rep.status === st
                              ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                              : 'border border-[#E5EAF2] dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {appeals.length > 0 && (
            <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Member Moderation Appeals ({appeals.length})
              </h2>
              {appeals.map((ap) => (
                <div
                  key={ap.id}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {ap.userName} · {ap.targetType} appeal ({ap.status})
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">{ap.reason}</p>
                  </div>
                  {ap.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onResolveAppeal(ap.id, 'approved', 'Appeal upheld after review')}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Uphold Appeal
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveAppeal(ap.id, 'rejected', 'Original moderation decision stands')}
                        className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* USERS MANAGEMENT */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">
              Community Members ({members.length})
            </h2>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search member name or @username..."
              className="px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {filteredMembers.map((m) => {
              const userPosts = posts.filter((p) => p.authorId === m.id).length;
              const userReports = reports.filter((r) => r.targetOwnerId === m.id).length;
              const status = m.moderationStatus || 'active';
              return (
                <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar src={m.avatar} name={m.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white truncate">
                        <span className="truncate">{m.name}</span>
                        <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                        <span className="font-normal text-slate-400 truncate">@{m.username}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {userPosts} posts · {userReports} reports · Status:{' '}
                        <strong className="capitalize">{status}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onModerateUser(m.id, 'warned', 'Community guidelines warning issued')}
                      className="px-2.5 py-1 rounded border border-amber-300 text-amber-700 dark:text-amber-300"
                    >
                      Warn
                    </button>
                    <button
                      type="button"
                      onClick={() => onModerateUser(m.id, 'restricted', 'Posting temporarily restricted')}
                      className="px-2.5 py-1 rounded border border-orange-300 text-orange-700 dark:text-orange-300"
                    >
                      Restrict
                    </button>
                    <button
                      type="button"
                      onClick={() => onModerateUser(m.id, 'suspended', 'Account suspended by admin')}
                      className="px-2.5 py-1 rounded border border-rose-300 text-rose-600"
                    >
                      Suspend
                    </button>
                    {status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => onModerateUser(m.id, 'active', 'Account restored to active')}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CONNECTIONS GOVERNANCE */}
      {tab === 'connections' && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Connections Governance ({connections.length} total records)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitor connection requests, acceptance ratios, and unusual declined/outbound invite spikes.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {connectionGovernanceRows.map(({ member: m, accepted, pendingSent, declinedSent, receivedCount, spamSignal }) => {
              const status = m.moderationStatus || 'active';
              return (
                <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar src={m.avatar} name={m.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white truncate">
                          <span className="truncate">{m.name}</span>
                          <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                          <span className="font-normal text-slate-400 truncate">@{m.username}</span>
                        </span>
                        {spamSignal && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                            Invite Anomaly
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {accepted} connected · {pendingSent} outbound pending · {declinedSent} declined · {receivedCount} incoming · Status:{' '}
                        <strong className="capitalize">{status}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onModerateUser(m.id, 'restricted', 'Connection outreach temporarily restricted by governance')
                      }
                      className="px-2.5 py-1 rounded border border-orange-300 text-orange-700 dark:text-orange-300"
                    >
                      Restrict
                    </button>
                    <button
                      type="button"
                      onClick={() => onModerateUser(m.id, 'suspended', 'Suspended for connection spam/abuse')}
                      className="px-2.5 py-1 rounded border border-rose-300 text-rose-600"
                    >
                      Suspend
                    </button>
                    {status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => onModerateUser(m.id, 'active', 'Account restored to active')}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CATEGORIES MANAGEMENT */}
      {tab === 'categories' && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name"
              className="px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Short description"
              className="px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (newCatName.trim().length >= 2) {
                  onManageCategory({ type: 'create', name: newCatName.trim(), description: newCatDesc.trim() });
                  setNewCatName('');
                  setNewCatDesc('');
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Create Category
            </button>
          </div>

          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {categories.map((cat) => {
              const mergeCandidates = categories.filter((other) => other.id !== cat.id && other.status === 'active');
              const chosenMergeSlug = mergeTargets[cat.id] || mergeCandidates[0]?.slug || '';
              return (
                <div key={cat.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {cat.name}{' '}
                      <span className="font-normal text-slate-400">
                        ({cat.status}
                        {cat.mergedIntoSlug ? ` -> ${cat.mergedIntoSlug}` : ''}
                        {cat.isDefault ? ' · default' : ' · custom'})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{cat.description}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={renameValues[cat.id] || ''}
                      onChange={(e) => setRenameValues((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                      placeholder="Rename..."
                      className="w-28 px-2 py-1 rounded bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (renameValues[cat.id]?.trim()) {
                          onManageCategory({ type: 'rename', categoryId: cat.id, name: renameValues[cat.id].trim() });
                          setRenameValues((prev) => ({ ...prev, [cat.id]: '' }));
                        }
                      }}
                      className="px-2 py-1 rounded border border-[#E5EAF2] dark:border-slate-700 font-medium"
                    >
                      Rename
                    </button>
                    {cat.status !== 'merged' && mergeCandidates.length > 0 && (
                      <div className="inline-flex items-center gap-1">
                        <select
                          aria-label={`Merge ${cat.name} into`}
                          value={chosenMergeSlug}
                          onChange={(e) => setMergeTargets((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                          className="px-2 py-1 rounded bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-xs"
                        >
                          {mergeCandidates.map((target) => (
                            <option key={target.id} value={target.slug}>
                              Into: {target.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (chosenMergeSlug) {
                              onManageCategory({
                                type: 'merge',
                                categoryId: cat.id,
                                mergeTargetSlug: chosenMergeSlug,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#489FFF]/50 text-[#081440] dark:text-[#489FFF] font-medium"
                        >
                          <GitMerge className="w-3 h-3" /> Merge
                        </button>
                      </div>
                    )}
                    {cat.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onManageCategory({ type: 'approve', categoryId: cat.id })}
                        className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Approve
                      </button>
                    )}
                    {cat.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => onManageCategory({ type: 'disable', categoryId: cat.id })}
                        className="px-2 py-1 rounded border border-rose-300 text-rose-600"
                      >
                        Disable
                      </button>
                    ) : cat.status !== 'merged' ? (
                      <button
                        type="button"
                        onClick={() => onManageCategory({ type: 'enable', categoryId: cat.id })}
                        className="px-2 py-1 rounded border border-emerald-400 text-emerald-700 dark:text-emerald-300"
                      >
                        Enable
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RATINGS INTEGRITY */}
      {tab === 'ratings' && (
        <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">
            Opportunity Ratings Governance ({ratings.length})
          </h2>
          <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
            {ratings.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {r.entityTitle} · {r.stars}★{' '}
                    <span className="font-normal text-slate-400">
                      by {r.reviewerName} ({r.verifiedInteraction ? 'Verified' : 'Unverified'}) · {r.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Provider: {r.providerName}
                  </div>
                  {r.reviewText && <p className="text-slate-600 dark:text-slate-300 mt-1">{r.reviewText}</p>}
                </div>
                {r.status !== 'removed' && (
                  <button
                    type="button"
                    onClick={() => onRemoveRating(r.id, 'Removed after integrity investigation')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-300 text-rose-600 font-semibold shrink-0"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Remove Invalid Rating
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OFFICIAL ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (annTitle.trim().length >= 5 && annContent.trim().length >= 15) {
              onPublishAnnouncement(annTitle.trim(), annContent.trim(), annCategory, annPinned);
              setAnnTitle('');
              setAnnContent('');
            }
          }}
          className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3.5"
        >
          <h2 className="text-sm font-bold text-[#081440] dark:text-white">
            Publish Official FOGSLY Announcement
          </h2>
          <p className="text-xs text-slate-500">
            Official announcements are staff-only and display with verified FOGSLY announcement headers separate from organic posts.
          </p>
          <input
            type="text"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement headline..."
            className="w-full px-3.5 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <textarea
            rows={4}
            value={annContent}
            onChange={(e) => setAnnContent(e.target.value)}
            placeholder="Write official community announcement..."
            className="w-full px-3.5 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <select
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700"
              >
                {categories
                  .filter((c) => c.status === 'active')
                  .map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                />
                Pin to top of feed
              </label>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
            >
              Publish Official Announcement
            </button>
          </div>
        </form>
      )}

      {/* PAID PROMOTIONS & CONFIGURABLE PACKAGES */}
      {tab === 'promotions' && (
        <div className="space-y-4">
          {/* Packages */}
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Configurable Promotional Packages
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingPkg({
                    id: `pkg-${Date.now()}`,
                    name: '',
                    placement: 'right_sidebar',
                    label: 'Sponsored',
                    durationDays: 7,
                    priceAmount: 5000,
                    currency: 'PKR',
                    description: '',
                    conditions: 'Subject to moderator review and verified payment confirmation.',
                    isActive: true,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> New Package
              </button>
            </div>

            {editingPkg && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#489FFF] space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={editingPkg.name}
                    onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                    placeholder="Package Name"
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                  />
                  <input
                    type="number"
                    min={100}
                    value={editingPkg.priceAmount}
                    onChange={(e) => setEditingPkg({ ...editingPkg, priceAmount: Number(e.target.value) })}
                    placeholder="Price"
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                  />
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={editingPkg.durationDays}
                    onChange={(e) => setEditingPkg({ ...editingPkg, durationDays: Number(e.target.value) })}
                    placeholder="Duration days"
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={editingPkg.label}
                    onChange={(e) => setEditingPkg({ ...editingPkg, label: e.target.value as PromotionLabel })}
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                  >
                    <option value="Featured">Featured</option>
                    <option value="Sponsored">Sponsored</option>
                    <option value="Promoted">Promoted</option>
                  </select>
                  <select
                    value={editingPkg.placement}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        placement: e.target.value as PromotionPackage['placement'],
                      })
                    }
                    className="px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                  >
                    <option value="right_sidebar">Right Sidebar</option>
                    <option value="feed_highlight">Feed Highlight</option>
                    <option value="community_top">Community Top</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={editingPkg.description}
                  onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
                  placeholder="Package description"
                  className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPkg(null)}
                    className="px-3 py-1 rounded border border-[#E5EAF2] dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingPkg.name.trim()) {
                        onSavePackage({ ...editingPkg, updatedAt: new Date().toISOString() });
                        setEditingPkg(null);
                      }
                    }}
                    className="px-3 py-1 rounded bg-[#081440] text-white font-semibold"
                  >
                    Save Package
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-[#E5EAF2] dark:divide-slate-800 text-xs">
              {packages.map((pkg) => (
                <div key={pkg.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{pkg.name}</span>{' '}
                    <span className="text-slate-500 tabular-nums">
                      · {pkg.label} · {pkg.durationDays}d · {pkg.currency} {pkg.priceAmount.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingPkg(pkg)}
                    className="text-[#2563EB] dark:text-[#489FFF] font-semibold hover:underline"
                  >
                    Configure
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Campaigns Queue */}
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#081440] dark:text-white">
              Event Promotion Campaigns ({promotions.length})
            </h2>
            {promotions.length === 0 ? (
              <p className="text-xs text-slate-500">No promotion campaigns submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {promotions.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5EAF2] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {c.eventTitle} ({c.label})
                      </div>
                      <div className="text-slate-500 mt-0.5 tabular-nums">
                        {c.organizerName} · {c.currency} {c.priceAmount.toLocaleString()} · Status:{' '}
                        <strong>{c.status}</strong> · Payment: <strong>{c.paymentStatus}</strong>
                        {c.paymentReference && ` · Ref: ${c.paymentReference}`}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        Impressions: {c.impressions} · Clicks: {c.clicks}
                        {c.expiresAt && (
                          <>
                            {' · '}
                            <Clock className="w-3 h-3 inline" /> Expires {new Date(c.expiresAt).toLocaleDateString()}
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {c.paymentStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => onModeratePromotion(c.id, 'verify_payment')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#081440] text-white font-semibold"
                        >
                          Verify Payment
                        </button>
                      )}
                      {c.status !== 'active' && c.paymentStatus === 'verified' && (
                        <button
                          type="button"
                          onClick={() => onModeratePromotion(c.id, 'approve')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                        >
                          Activate Campaign
                        </button>
                      )}
                      {c.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => onModeratePromotion(c.id, 'reject', 'Promotion did not meet guidelines')}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                        >
                          Reject
                        </button>
                      )}
                      {c.status === 'rejected' && c.paymentStatus === 'verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModeratePromotion(
                              c.id,
                              'refund',
                              '100% refund / FOGSLY credit issued for declined campaign'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 font-semibold"
                        >
                          Refund / Credit
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REAL COMMUNITY ANALYTICS CHARTS */}
      {tab === 'analytics' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#081440] dark:text-white">
                Community Intelligence & Engagement Analytics
              </h2>
              <p className="text-[11px] text-slate-500">
                Real database metrics with configurable date windows and zero fabricated data.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: '7d', label: 'Last 7 days' },
                  { id: '30d', label: 'Last 30 days' },
                  { id: 'all', label: 'All time' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAnalyticsRange(r.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    analyticsRange === r.id
                      ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Engagement Rate</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.engagementRatePct}%
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Interactions / Views</div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Comments / Post</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.commentsPerPost}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Reactions / Post: {analytics.reactionsPerPost}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Fog Jobs Clicks</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.jobAttachmentClicks}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Tracked from Community</div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Event Clicks</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.eventAttachmentClicks}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Tracked from Community</div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Search Activity</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.searchCount}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Queries executed</div>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Poll Votes</div>
              <div className="text-xl font-bold text-[#081440] dark:text-white tabular-nums mt-1">
                {analytics.pollVotesCount}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Structured votes cast</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Activity Series (Real Database Events)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyActivitySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.25} />
                    <XAxis dataKey="date" stroke="#94A3B8" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1527',
                        borderColor: '#1E293B',
                        color: '#F8FAFC',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="posts" stroke="#2563EB" strokeWidth={2.2} dot={{ r: 3 }} name="Posts" />
                    <Line type="monotone" dataKey="interactions" stroke="#489FFF" strokeWidth={2.2} dot={{ r: 3 }} name="Interactions" />
                    <Line type="monotone" dataKey="opportunityClicks" stroke="#16A34A" strokeWidth={2.2} dot={{ r: 3 }} name="Opportunity Clicks" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Category Performance (Approved Posts)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.categoryBreakdown.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.25} />
                    <XAxis dataKey="category" stroke="#94A3B8" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1527',
                        borderColor: '#1E293B',
                        color: '#F8FAFC',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="posts" fill="#2563EB" name="Posts" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="engagement" fill="#489FFF" name="Engagement" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Top Performing Posts */}
          <div className="bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Top Performing Approved Posts
            </h3>
            {analytics.topPosts.length === 0 ? (
              <p className="text-xs text-slate-500">No approved posts in this date range.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5EAF2] dark:border-slate-800 text-[11px] text-slate-400 uppercase">
                      <th className="py-2 pr-3 font-semibold">Post</th>
                      <th className="py-2 pr-3 font-semibold">Category</th>
                      <th className="py-2 pr-3 font-semibold text-right">Reactions</th>
                      <th className="py-2 pr-3 font-semibold text-right">Comments</th>
                      <th className="py-2 pr-3 font-semibold text-right">Saves</th>
                      <th className="py-2 font-semibold text-right">Views</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF2] dark:divide-slate-800">
                    {analytics.topPosts.map((tp) => (
                      <tr key={tp.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-[#081440] dark:text-white line-clamp-1">
                            {tp.title}
                          </div>
                          <div className="text-[11px] text-slate-400">{tp.authorName} · {tp.type}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{tp.category}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-medium">{tp.reactionsCount}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-medium">{tp.commentsCount}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-medium">{tp.bookmarksCount}</td>
                        <td className="py-2.5 text-right tabular-nums font-semibold text-[#081440] dark:text-[#489FFF]">{tp.viewsCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
