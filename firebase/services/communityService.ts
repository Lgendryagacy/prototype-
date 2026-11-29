import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '../config';
import { INITIAL_JOBS, JobItem } from '../../components/jobs/jobsData';
import { INITIAL_EVENTS, EventItem } from '../../components/events/eventsData';
import {
  CommunityAnalyticsEvent,
  CommunityAppeal,
  CommunityAuthor,
  CommunityCategory,
  CommunityComment,
  CommunityConnectionRecord,
  CommunityConversation,
  CommunityFollow,
  CommunityMediaItem,
  CommunityMessage,
  CommunityNotification,
  CommunityOpportunityAttachment,
  CommunityPost,
  CommunityReport,
  CommunityUserSettings,
  EventPromotionCampaign,
  ModerationAuditLog,
  OpportunityRating,
  OpportunitySourceModule,
  PromotionPackage,
  ReactionType,
  ResolvedOpportunityPreview,
  TopPersonRankEntry,
} from '../../components/community/types';
import {
  DEFAULT_COMMUNITY_CATEGORIES,
  DEFAULT_PROMOTION_PACKAGES,
  SEED_COMMUNITY_COMMENTS,
  SEED_COMMUNITY_MEMBERS,
  SEED_COMMUNITY_POSTS,
  SEED_OPPORTUNITY_RATINGS,
  getTotalReactions,
} from '../../components/community/communityData';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  rethrow = false
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}

// Validate Firestore connection on module boot
let firestoreConnected = false;
async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    firestoreConnected = true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client appears offline; using resilient sync cache.');
    } else {
      // Even a permission or missing-doc response confirms server reachability
      firestoreConnected = true;
    }
  }
}
void testFirestoreConnection();

export const COLLECTIONS = {
  POSTS: 'communityPosts',
  COMMENTS: 'communityComments',
  CATEGORIES: 'communityCategories',
  FOLLOWS: 'communityFollows',
  CONNECTIONS: 'communityConnections',
  PROFILES: 'communityProfiles',
  CONVERSATIONS: 'communityConversations',
  MESSAGES: 'communityMessages',
  BOOKMARKS: 'communityBookmarks',
  RATINGS: 'opportunityRatings',
  NOTIFICATIONS: 'communityNotifications',
  REPORTS: 'communityReports',
  MODERATION_LOGS: 'communityModerationLogs',
  PROMO_PACKAGES: 'communityPromotionPackages',
  PROMOTIONS: 'communityPromotions',
  ANALYTICS: 'communityAnalyticsEvents',
  APPEALS: 'communityAppeals',
} as const;

const ADMIN_EMAILS = new Set([
  'hafinain69@gmail.com',
  'crypticalmail@gmail.com',
]);

/**
 * Real role-based admin/moderator verification.
 * Never defaults to true for standard users.
 */
export function isCommunityAdmin(user: any | null | undefined): boolean {
  if (!user) return false;
  if (user.role === 'admin' || user.role === 'moderator' || user.isAdmin === true) {
    return true;
  }
  const email = (user.email || '').toLowerCase().trim();
  if (email && ADMIN_EMAILS.has(email)) {
    return true;
  }
  return false;
}

export async function verifyAdminInFirestore(user: any | null | undefined): Promise<boolean> {
  if (!user) return false;
  if (isCommunityAdmin(user)) return true;
  if (!user.uid) return false;
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    if (adminDoc.exists()) return true;
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (userDoc.exists()) {
      const role = userDoc.data()?.role;
      return role === 'admin' || role === 'moderator';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }
  return false;
}

// ============================================================================
// SOURCE MODULE RECORDS (FOG JOBS & EVENTS — REFERENCED, NEVER DUPLICATED)
// ============================================================================

const JOB_COMPANY_TO_PROVIDER: Record<string, { id: string; name: string; avatar: string }> = {
  'Nexus AI Labs': { id: 'user-ali-hassan', name: 'Ali Hassan · Nexus AI Labs', avatar: SEED_COMMUNITY_MEMBERS[1].avatar },
  'FinScale Global': { id: 'user-ayesha-malik', name: 'Ayesha Malik · FinScale Global', avatar: SEED_COMMUNITY_MEMBERS[2].avatar },
};

const EVENT_HOST_TO_PROVIDER: Record<string, { id: string; name: string; avatar: string }> = {
  'Event Updates': { id: 'user-bilal-raza', name: 'Bilal Raza · Event Updates', avatar: SEED_COMMUNITY_MEMBERS[3].avatar },
};

export async function fetchLiveFogJobs(): Promise<JobItem[]> {
  let localJobs: JobItem[] = INITIAL_JOBS;
  try {
    const saved = localStorage.getItem('fogsly-all-jobs');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        localJobs = parsed;
      }
    }
  } catch {
    localJobs = INITIAL_JOBS;
  }

  // Also merge any live Firestore FogslyJobs without duplicating IDs
  try {
    const snap = await getDocs(query(collection(db, 'FogslyJobs'), limit(30)));
    if (!snap.empty) {
      const existingIds = new Set(localJobs.map((j) => j.id));
      const firestoreJobs: JobItem[] = [];
      snap.forEach((docSnap) => {
        if (!existingIds.has(docSnap.id)) {
          const d = docSnap.data();
          firestoreJobs.push({
            id: docSnap.id,
            title: d.jobTitle || d.title || 'FOGSLY Job Listing',
            companyName: d.userName || d.companyName || 'FOGSLY Employer',
            companyLogo: '/FOGCOIN_SITE_ICON.png',
            companyWebsite: '',
            companySize: 'Verified Employer',
            headquarters: [d.userCity, d.userCountry].filter(Boolean).join(', ') || 'Remote',
            category: (d.categories?.[0] || 'Engineering & IT') as JobItem['category'],
            jobType: 'Remote',
            experienceLevel: 'Mid-Level',
            salaryMin: Number(d.budgetAmount || 0),
            salaryMax: Number(d.budgetAmount || 0),
            salaryCurrency: d.budgetCurrency || '$',
            salaryPeriod: d.budgetType || 'project',
            location: [d.userCity, d.userCountry].filter(Boolean).join(', ') || 'Remote',
            postedDate: d.createdAt?.toDate?.()?.toISOString?.()?.slice(0, 10) || new Date().toISOString().slice(0, 10),
            postedTimeAgo: 'Active',
            applicantsCount: Number(d.applicationCount || 0),
            verified: true,
            shortDescription: d.jobDescription || '',
            fullDescription: d.jobDescription || '',
            responsibilities: [],
            requirements: [],
            benefits: [],
            tags: Array.isArray(d.skills) ? d.skills : [],
          });
        }
      });
      return [...firestoreJobs, ...localJobs];
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'FogslyJobs');
  }
  return localJobs;
}

export async function fetchLiveFogEvents(): Promise<EventItem[]> {
  let localEvents: EventItem[] = INITIAL_EVENTS;
  try {
    const saved = localStorage.getItem('fogsly-all-events');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        localEvents = parsed;
      }
    }
  } catch {
    localEvents = INITIAL_EVENTS;
  }

  try {
    const snap = await getDocs(query(collection(db, 'ActiveEvents'), limit(30)));
    if (!snap.empty) {
      const existingIds = new Set(localEvents.map((e) => e.id));
      const firestoreEvents: EventItem[] = [];
      snap.forEach((docSnap) => {
        if (!existingIds.has(docSnap.id)) {
          const d = docSnap.data();
          firestoreEvents.push({
            id: docSnap.id,
            title: d.title || 'FOGSLY Event',
            category: d.category || 'Community Event',
            type: d.type === 'Virtual' ? 'Virtual' : d.type === 'Hybrid' ? 'Hybrid' : 'In-Person',
            status: d.eventStatus === 'ended' ? 'past' : 'upcoming',
            startDate: d.startDate || '',
            startTime: d.startTime || '',
            timezone: 'PKT',
            city: d.city || '',
            country: d.country || '',
            venue: d.venue || d.location || '',
            bannerImage: d.banner || '/events/societies-fair-26.svg',
            organizerName: d.organizerName || 'FOGSLY Organizer',
            organizerRole: 'Verified Organizer',
            organizerAvatar: d.organizerProfile || '/FOGCOIN_SITE_ICON.png',
            isOrganizerVerified: true,
            priceType: d.isFree ? 'Free' : 'Paid',
            priceInFOG: d.priceInFOG,
            attendeesCount: Number(d.currentAttendees || 0),
            maxCapacity: Number(d.maxCapacity || 200),
            shortDescription: d.description || '',
            fullDescription: d.description || '',
            agenda: [],
            speakers: [],
            tags: Array.isArray(d.tags) ? d.tags : [],
          });
        }
      });
      return [...firestoreEvents, ...localEvents];
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ActiveEvents');
  }
  return localEvents;
}

export function resolveOpportunityAttachment(
  attachment: CommunityOpportunityAttachment,
  jobs: JobItem[],
  events: EventItem[]
): ResolvedOpportunityPreview {
  if (attachment.sourceModule === 'fog-jobs') {
    const job = jobs.find((j) => j.id === attachment.sourceEntityId);
    if (!job) {
      return {
        sourceModule: 'fog-jobs',
        sourceEntityId: attachment.sourceEntityId,
        available: false,
        status: 'unavailable',
        title: 'Opportunity no longer available',
        subtitle: 'Fog Jobs listing removed or archived',
        category: 'Fog Jobs',
        location: 'Unavailable',
        metaPrimary: 'Listing closed',
        metaSecondary: 'Fog Jobs',
        providerId: 'unknown',
        providerName: 'Unavailable',
        entitySubtype: 'job',
        rawUrlHash: 'fog-jobs',
      };
    }

    const mappedProvider = JOB_COMPANY_TO_PROVIDER[job.companyName];
    const providerId = mappedProvider?.id || `provider-job-${job.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const providerName = mappedProvider?.name || job.companyName;
    const isInternship = job.jobType.toLowerCase() === 'internship';

    return {
      sourceModule: 'fog-jobs',
      sourceEntityId: job.id,
      available: true,
      status: 'active',
      title: job.title,
      subtitle: job.companyName,
      category: job.category,
      location: job.location,
      metaPrimary:
        job.salaryMin && job.salaryMax
          ? `${job.salaryCurrency}${job.salaryMin.toLocaleString()} – ${job.salaryCurrency}${job.salaryMax.toLocaleString()} / ${job.salaryPeriod}`
          : job.salaryMin
          ? `${job.salaryCurrency}${job.salaryMin.toLocaleString()} / ${job.salaryPeriod}`
          : 'Competitive compensation',
      metaSecondary: `${job.jobType} · ${job.experienceLevel}`,
      providerId,
      providerName,
      providerAvatar: mappedProvider?.avatar || job.companyLogo,
      verified: job.verified,
      entitySubtype: isInternship ? 'internship' : 'job',
      rawUrlHash: `fog-jobs?jobId=${encodeURIComponent(job.id)}`,
    };
  }

  // Events source module
  const event = events.find((e) => e.id === attachment.sourceEntityId);
  if (!event) {
    return {
      sourceModule: 'events',
      sourceEntityId: attachment.sourceEntityId,
      available: false,
      status: 'unavailable',
      title: 'Event no longer available',
      subtitle: 'Event record removed or archived',
      category: 'FOGSLY Events',
      location: 'Unavailable',
      metaPrimary: 'Unavailable',
      metaSecondary: 'Events',
      providerId: 'unknown',
      providerName: 'Unavailable',
      entitySubtype: 'event',
      rawUrlHash: 'events',
    };
  }

  const mappedProvider = EVENT_HOST_TO_PROVIDER[event.organizerName || event.host || ''];
  const providerId =
    mappedProvider?.id ||
    `provider-event-${(event.organizerName || 'organizer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const providerName = mappedProvider?.name || event.organizerName || event.host || 'Event Organizer';
  const eventStatus: ResolvedOpportunityPreview['status'] =
    event.status === 'past' ? 'expired' : event.status === 'live' ? 'live' : 'upcoming';

  return {
    sourceModule: 'events',
    sourceEntityId: event.id,
    available: true,
    status: eventStatus,
    title: event.title,
    subtitle: event.organizerName || event.host || 'FOGSLY Organizer',
    category: event.category,
    location: event.venue || event.location || [event.city, event.country].filter(Boolean).join(', ') || 'Online',
    metaPrimary: [event.startDate, event.startTime].filter(Boolean).join(' · ') || `${event.date || ''} ${event.month || ''}`.trim(),
    metaSecondary: `${event.type} · ${event.priceType === 'Free' ? 'Free Entry' : event.price || 'Paid Ticket'}`,
    providerId,
    providerName,
    providerAvatar: mappedProvider?.avatar || event.organizerAvatar,
    verified: event.isOrganizerVerified,
    entitySubtype: event.category.toLowerCase().includes('hackathon') ? 'hackathon' : 'event',
    rawUrlHash: `events?eventId=${encodeURIComponent(event.id)}`,
  };
}

// ============================================================================
// RATING ELIGIBILITY & CREDIBLE TOP PEOPLE RANKING ENGINE
// ============================================================================

export interface RatingEligibilityResult {
  canRate: boolean;
  reason?: string;
  verifiedInteraction: boolean;
  interactionEvidence?: string;
}

export function checkOpportunityRatingEligibility(
  userId: string | undefined,
  sourceModule: OpportunitySourceModule,
  entityId: string,
  providerId: string
): RatingEligibilityResult {
  if (!userId) {
    return { canRate: false, reason: 'Sign in with your FOGSLY account to rate opportunities.', verifiedInteraction: false };
  }
  if (userId === providerId) {
    return { canRate: false, reason: 'You cannot rate your own opportunity listing.', verifiedInteraction: false };
  }

  try {
    if (sourceModule === 'fog-jobs') {
      const appliedRaw = localStorage.getItem('fogsly-applied-job-ids');
      const appliedIds: string[] = appliedRaw ? JSON.parse(appliedRaw) : [];
      if (appliedIds.includes(entityId)) {
        return {
          canRate: true,
          verifiedInteraction: true,
          interactionEvidence: 'Verified Fog Jobs application record',
        };
      }
      const savedRaw = localStorage.getItem('fogsly-saved-job-ids');
      const savedIds: string[] = savedRaw ? JSON.parse(savedRaw) : [];
      if (savedIds.includes(entityId)) {
        return {
          canRate: true,
          verifiedInteraction: false,
          interactionEvidence: 'Saved listing interaction (unverified application)',
        };
      }
      return {
        canRate: true,
        verifiedInteraction: false,
        interactionEvidence: 'Community member feedback (apply on Fog Jobs for Verified badge)',
      };
    }

    if (sourceModule === 'events') {
      const regRaw = localStorage.getItem('fogsly-registered-event-ids');
      const regIds: string[] = regRaw ? JSON.parse(regRaw) : [];
      if (regIds.includes(entityId)) {
        return {
          canRate: true,
          verifiedInteraction: true,
          interactionEvidence: 'Verified FOGSLY Event registration record',
        };
      }
      return {
        canRate: true,
        verifiedInteraction: false,
        interactionEvidence: 'Community member feedback (register in Events for Verified badge)',
      };
    }
  } catch {
    // Fallback without claiming verification
  }

  return { canRate: true, verifiedInteraction: false };
}

/**
 * Transparent Bayesian weighted ranking for Top People.
 * Requires >= 2 valid ratings to rank at the top and prioritizes verified interactions + recency.
 */
export function computeTopPeopleLeaderboard(
  ratings: OpportunityRating[],
  members: CommunityAuthor[],
  filterType: 'all' | 'job' | 'event' = 'all',
  categoryFilter = 'all'
): TopPersonRankEntry[] {
  const activeRatings = ratings.filter((r) => {
    if (r.status !== 'active') return false;
    if (filterType === 'job' && r.sourceModule !== 'fog-jobs') return false;
    if (filterType === 'event' && r.sourceModule !== 'events') return false;
    if (categoryFilter !== 'all' && r.entityCategory.toLowerCase() !== categoryFilter.toLowerCase()) return false;
    return true;
  });

  if (activeRatings.length === 0) return [];

  const globalMean = activeRatings.reduce((acc, r) => acc + r.stars, 0) / activeRatings.length;
  const MIN_REVIEWS_BAYESIAN = 2;
  const now = Date.now();

  const byProvider = new Map<string, OpportunityRating[]>();
  for (const r of activeRatings) {
    const list = byProvider.get(r.providerId) || [];
    list.push(r);
    byProvider.set(r.providerId, list);
  }

  const entries: TopPersonRankEntry[] = [];

  byProvider.forEach((list, providerId) => {
    const validRatingsCount = list.length;
    const verifiedRatingsCount = list.filter((r) => r.verifiedInteraction).length;
    // Safeguard: never rank someone #1 based solely on a single unverified review
    if (validRatingsCount === 1 && verifiedRatingsCount === 0) {
      return;
    }

    const avg = list.reduce((sum, r) => sum + r.stars, 0) / validRatingsCount;
    const verifiedRatio = verifiedRatingsCount / validRatingsCount;
    const recentCount = list.filter((r) => now - new Date(r.updatedAt || r.createdAt).getTime() <= 1000 * 60 * 60 * 24 * 45).length;
    const recencyFactor = recentCount / validRatingsCount;

    // Bayesian shrunk rating + verified trust weight + recency signal
    const bayesianAvg =
      (validRatingsCount / (validRatingsCount + MIN_REVIEWS_BAYESIAN)) * avg +
      (MIN_REVIEWS_BAYESIAN / (validRatingsCount + MIN_REVIEWS_BAYESIAN)) * globalMean;

    const weightedScore = Number((bayesianAvg + verifiedRatio * 0.35 + recencyFactor * 0.15 + Math.min(validRatingsCount, 20) * 0.02).toFixed(3));

    const member = members.find((m) => m.id === providerId);
    const first = list[0];
    const uniqueListings = new Set(list.map((r) => `${r.sourceModule}:${r.entityId}`));
    const types = Array.from(new Set(list.map((r) => r.entityType)));

    entries.push({
      rank: 0,
      providerId,
      providerName: member?.name || first.providerName,
      providerUsername: member?.username || providerId.replace(/^user-/, ''),
      providerAvatar: member?.avatar || first.providerAvatar || '/FOGCOIN_SITE_ICON.png',
      providerHeadline: member?.headline || `${first.entityCategory} Opportunity Provider`,
      primaryCategory: first.entityCategory,
      providerTypes: types,
      averageRating: Number(avg.toFixed(2)),
      validRatingsCount,
      verifiedRatingsCount,
      weightedScore,
      listingsCount: uniqueListings.size,
    });
  });

  entries.sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.verifiedRatingsCount !== a.verifiedRatingsCount) return b.verifiedRatingsCount - a.verifiedRatingsCount;
    return b.validRatingsCount - a.validRatingsCount;
  });

  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

// ============================================================================
// FEED SCORING (FOR YOU, TRENDING, LATEST)
// ============================================================================

export function rankForYouPosts(
  posts: CommunityPost[],
  params: {
    currentUserId?: string;
    followingIds: Set<string>;
    connectionIds: Set<string>;
    interests: string[];
    interactedCategories: Set<string>;
  }
): CommunityPost[] {
  const interestSet = new Set(params.interests.map((i) => i.toLowerCase()));
  const now = Date.now();

  return [...posts].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;

    const scorePost = (p: CommunityPost) => {
      let score = 0;
      if (params.connectionIds.has(p.authorId)) score += 32;
      if (params.followingIds.has(p.authorId)) score += 24;
      if (interestSet.has(p.category.toLowerCase())) score += 20;
      if (params.interactedCategories.has(p.category.toLowerCase())) score += 14;
      for (const t of [...p.tags, ...p.keywords]) {
        if (interestSet.has(t.toLowerCase())) score += 6;
      }
      if (p.attachments.length > 0) score += 8;
      const ageHours = Math.max(0.5, (now - new Date(p.publishedAt || p.createdAt).getTime()) / (1000 * 60 * 60));
      const engagement = getTotalReactions(p.reactionCounts) + p.commentsCount * 2 + p.bookmarksCount;
      score += engagement / Math.pow(ageHours + 3, 0.85);
      // Recency baseline so new users without activity still see fresh relevant posts
      score += 18 / Math.pow(ageHours + 2, 0.5);
      return score;
    };

    return scorePost(b) - scorePost(a);
  });
}

export function rankTrendingPosts(posts: CommunityPost[]): CommunityPost[] {
  const now = Date.now();
  return [...posts].sort((a, b) => {
    const calcVelocity = (p: CommunityPost) => {
      const ageHours = Math.max(0.5, (now - new Date(p.publishedAt || p.createdAt).getTime()) / (1000 * 60 * 60));
      const reactions = getTotalReactions(p.reactionCounts);
      const uniqueParticipants = Object.keys(p.userReactions || {}).length;
      const qualityWeight = reactions + p.commentsCount * 2.4 + p.sharesCount * 2.2 + p.bookmarksCount * 1.6 + uniqueParticipants * 1.4;
      // Time-decay gravity prevents old posts from dominating indefinitely
      return qualityWeight / Math.pow(ageHours + 2, 1.35);
    };
    return calcVelocity(b) - calcVelocity(a);
  });
}

export function rankLatestPosts(posts: CommunityPost[]): CommunityPost[] {
  return [...posts].sort(
    (a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime()
  );
}

// ============================================================================
// SAFE IMAGE UPLOAD WITH PROGRESS & FALLBACK COMPRESSION
// ============================================================================

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

function compressImageToDataUrl(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file format.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCommunityImage(
  file: File,
  userId: string,
  onProgress?: (pct: number) => void
): Promise<CommunityMediaItem> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, and GIF images are supported.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  onProgress?.(10);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `community/posts/${userId}/${Date.now()}_${safeName}`;

  try {
    const storageRef = ref(storage, storagePath);
    const url = await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file);
      const timeout = setTimeout(() => {
        try {
          task.cancel();
        } catch {
          // ignore
        }
        reject(new Error('Upload timed out'));
      }, 12000);

      task.on(
        'state_changed',
        (snap) => {
          const pct = Math.round((snap.bytesTransferred / Math.max(1, snap.totalBytes)) * 90) + 10;
          onProgress?.(Math.min(99, pct));
        },
        (err) => {
          clearTimeout(timeout);
          reject(err);
        },
        async () => {
          clearTimeout(timeout);
          try {
            const downloadUrl = await getDownloadURL(task.snapshot.ref);
            onProgress?.(100);
            resolve(downloadUrl);
          } catch (e) {
            reject(e);
          }
        }
      );
    });

    return {
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      name: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  } catch {
    // Graceful client-side compressed fallback if Firebase Storage rules/CORS block local mock auth sessions
    onProgress?.(60);
    const dataUrl = await compressImageToDataUrl(file);
    onProgress?.(100);
    return {
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: dataUrl,
      name: file.name,
      mimeType: 'image/webp',
      sizeBytes: dataUrl.length,
    };
  }
}

// ============================================================================
// LOCAL CACHE + FIRESTORE REAL-TIME SYNC HELPERS
// ============================================================================

const CACHE_PREFIX = 'fogsly_comm_v8_';

function readLocalCache<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalCache<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // quota fallback
  }
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const clean: Record<string, any> = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) {
      clean[k] = obj[k];
    }
  });
  return clean as T;
}

export async function saveCommunityDocument<T extends { id: string }>(
  collectionName: string,
  item: T
): Promise<void> {
  try {
    await setDoc(doc(db, collectionName, item.id), stripUndefined(item as Record<string, any>), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${item.id}`);
  }
}

export async function updateCommunityDocument(
  collectionName: string,
  docId: string,
  patch: Record<string, any>
): Promise<void> {
  try {
    await updateDoc(doc(db, collectionName, docId), stripUndefined(patch));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${docId}`);
  }
}

export async function deleteCommunityDocument(collectionName: string, docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export interface CollectionSnapshotMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
  hydrated: boolean;
}

export function subscribeCollection<T extends { id: string }>(
  collectionName: string,
  cacheKey: string,
  fallbackItems: T[],
  onData: (items: T[]) => void,
  seedIfEmpty = false,
  options?: {
    emitInitialCache?: boolean;
    onSnapshotMeta?: (meta: CollectionSnapshotMeta) => void;
  }
): Unsubscribe {
  const emitInitialCache = options?.emitInitialCache ?? true;
  const cachedInitial = readLocalCache<T[]>(cacheKey, fallbackItems);
  if (emitInitialCache) {
    onData(cachedInitial);
  }

  let seeded = false;
  try {
    const colRef = collection(db, collectionName);
    return onSnapshot(
      colRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const fromCache = snapshot.metadata.fromCache;
        const hasPendingWrites = snapshot.metadata.hasPendingWrites;

        // If offline and Firestore's IndexedDB cache hasn't populated this collection yet,
        // preserve previously cached/fallback items rather than overwriting them with an empty list.
        if (snapshot.empty && fromCache) {
          if (!emitInitialCache && cachedInitial.length > 0) {
            onData(cachedInitial);
          }
          options?.onSnapshotMeta?.({ fromCache, hasPendingWrites, hydrated: true });
          return;
        }

        if (snapshot.empty && seedIfEmpty && !seeded && fallbackItems.length > 0 && !fromCache) {
          seeded = true;
          fallbackItems.forEach((item) => {
            void saveCommunityDocument(collectionName, item);
          });
          writeLocalCache(cacheKey, fallbackItems);
          onData(fallbackItems);
          options?.onSnapshotMeta?.({ fromCache, hasPendingWrites, hydrated: true });
          return;
        }

        if (!snapshot.empty) {
          const rows: T[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<T, 'id'>),
          })) as T[];
          writeLocalCache(cacheKey, rows);
          onData(rows);
        } else if (!seedIfEmpty) {
          writeLocalCache(cacheKey, []);
          onData([]);
        }

        options?.onSnapshotMeta?.({ fromCache, hasPendingWrites, hydrated: true });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, collectionName);
        if (!emitInitialCache && cachedInitial.length > 0) {
          onData(cachedInitial);
        }
        options?.onSnapshotMeta?.({ fromCache: true, hasPendingWrites: false, hydrated: true });
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
    if (!emitInitialCache && cachedInitial.length > 0) {
      onData(cachedInitial);
    }
    options?.onSnapshotMeta?.({ fromCache: true, hasPendingWrites: false, hydrated: true });
    return () => {};
  }
}

export function cacheCollectionLocally<T>(cacheKey: string, items: T[]): void {
  writeLocalCache(cacheKey, items);
}

export function loadCachedCollection<T>(cacheKey: string, fallback: T): T {
  return readLocalCache<T>(cacheKey, fallback);
}

export function loadSeedDefaults() {
  return {
    posts: SEED_COMMUNITY_POSTS,
    comments: SEED_COMMUNITY_COMMENTS,
    categories: DEFAULT_COMMUNITY_CATEGORIES,
    members: SEED_COMMUNITY_MEMBERS,
    ratings: SEED_OPPORTUNITY_RATINGS,
    packages: DEFAULT_PROMOTION_PACKAGES,
  };
}

// ============================================================================
// REAL ANALYTICS TRACKER & AGGREGATOR (ZERO FABRICATED METRICS)
// ============================================================================

export async function recordAnalyticsEvent(
  event: Omit<CommunityAnalyticsEvent, 'id' | 'timestamp'>
): Promise<CommunityAnalyticsEvent> {
  const fullEvent: CommunityAnalyticsEvent = {
    ...event,
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  void saveCommunityDocument(COLLECTIONS.ANALYTICS, fullEvent);
  return fullEvent;
}

export interface RealCommunityAnalyticsSummary {
  totalUsers: number;
  dau: number;
  wau: number;
  mau: number;
  totalPosts: number;
  approvedPosts: number;
  pendingPosts: number;
  rejectedPosts: number;
  totalComments: number;
  totalReactions: number;
  totalShares: number;
  totalBookmarks: number;
  totalViews: number;
  totalConnections: number;
  totalMessages: number;
  totalReports: number;
  openReports: number;
  activePromotions: number;
  verifiedPromotionRevenuePKR: number;
  jobAttachmentClicks: number;
  eventAttachmentClicks: number;
  promotionImpressions: number;
  promotionClicks: number;
  promotionCTR: number;
  searchCount: number;
  pollVotesCount: number;
  /** Formula: ((reactions + comments + shares + bookmarks) / max(views, 1)) * 100 */
  engagementRatePct: number;
  commentsPerPost: number;
  reactionsPerPost: number;
  categoryBreakdown: Array<{ category: string; posts: number; engagement: number }>;
  dailyActivitySeries: Array<{ date: string; posts: number; interactions: number; opportunityClicks: number }>;
  topPosts: Array<{
    id: string;
    title: string;
    authorName: string;
    category: string;
    type: CommunityPost['type'];
    viewsCount: number;
    reactionsCount: number;
    commentsCount: number;
    bookmarksCount: number;
    score: number;
  }>;
}

export function computeRealAnalytics(params: {
  members: CommunityAuthor[];
  posts: CommunityPost[];
  comments: CommunityComment[];
  connections: CommunityConnectionRecord[];
  messages: CommunityMessage[];
  reports: CommunityReport[];
  promotions: EventPromotionCampaign[];
  events: CommunityAnalyticsEvent[];
  daysFilter?: '7d' | '30d' | 'all';
}): RealCommunityAnalyticsSummary {
  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const daysFilter = params.daysFilter || 'all';
  const windowCutoff =
    daysFilter === '7d' ? now - 7 * dayMs : daysFilter === '30d' ? now - 30 * dayMs : 0;

  const inWindow = (iso?: string) => {
    if (!windowCutoff) return true;
    if (!iso) return false;
    return new Date(iso).getTime() >= windowCutoff;
  };

  const filteredPosts = params.posts.filter((p) => inWindow(p.publishedAt || p.createdAt));
  const filteredComments = params.comments.filter((c) => !c.isDeleted && inWindow(c.createdAt));
  const filteredEvents = params.events.filter((e) => inWindow(e.timestamp));

  const activeUsersInWindow = (days: number) => {
    const cutoff = now - days * dayMs;
    const ids = new Set<string>();
    params.events.forEach((e) => {
      if (new Date(e.timestamp).getTime() >= cutoff) ids.add(e.userId);
    });
    params.posts.forEach((p) => {
      if (new Date(p.createdAt).getTime() >= cutoff) ids.add(p.authorId);
    });
    params.comments.forEach((c) => {
      if (new Date(c.createdAt).getTime() >= cutoff) ids.add(c.authorId);
    });
    return ids.size;
  };

  const approvedPosts = filteredPosts.filter((p) => p.status === 'approved');
  const pendingPosts = params.posts.filter((p) => p.status === 'pending' || p.status === 'changes_requested');
  const rejectedPosts = filteredPosts.filter((p) => p.status === 'rejected');

  const totalReactions = filteredPosts.reduce((sum, p) => sum + getTotalReactions(p.reactionCounts), 0);
  const totalShares = filteredPosts.reduce((sum, p) => sum + (p.sharesCount || 0), 0);
  const totalBookmarks = filteredPosts.reduce((sum, p) => sum + (p.bookmarksCount || 0), 0);
  const totalViews = filteredPosts.reduce((sum, p) => sum + (p.viewsCount || 0), 0);
  const totalComments = filteredComments.length;

  const totalEngagements = totalReactions + totalComments + totalShares + totalBookmarks;
  const engagementRatePct = totalViews > 0 ? Number(((totalEngagements / totalViews) * 100).toFixed(1)) : 0;
  const denomPosts = Math.max(1, approvedPosts.length);

  const acceptedConnections = params.connections.filter((c) => c.status === 'accepted').length;
  const openReports = params.reports.filter((r) => r.status === 'pending' || r.status === 'under_review' || r.status === 'escalated').length;

  const activePromos = params.promotions.filter(
    (p) => p.status === 'active' && (!p.expiresAt || new Date(p.expiresAt).getTime() > now)
  );
  const verifiedRevenue = params.promotions
    .filter((p) => p.paymentStatus === 'verified')
    .reduce((sum, p) => sum + (p.currency === 'PKR' ? p.priceAmount : p.priceAmount * 280), 0);

  const promotionImpressions = params.promotions.reduce((sum, p) => sum + (p.impressions || 0), 0);
  const promotionClicks = params.promotions.reduce((sum, p) => sum + (p.clicks || 0), 0);
  const promotionCTR = promotionImpressions > 0 ? Number(((promotionClicks / promotionImpressions) * 100).toFixed(2)) : 0;

  const jobAttachmentClicks = filteredEvents.filter((e) => e.eventType === 'job_attachment_click').length;
  const eventAttachmentClicks = filteredEvents.filter((e) => e.eventType === 'event_attachment_click').length;
  const searchCount = filteredEvents.filter((e) => e.eventType === 'search_performed').length;
  const pollVotesCount =
    filteredEvents.filter((e) => e.eventType === 'poll_voted').length +
    filteredPosts.reduce((sum, p) => sum + (p.poll?.totalVotes || 0), 0);

  // Category breakdown from real posts
  const catMap = new Map<string, { posts: number; engagement: number }>();
  approvedPosts.forEach((p) => {
    const cur = catMap.get(p.category) || { posts: 0, engagement: 0 };
    cur.posts += 1;
    cur.engagement += getTotalReactions(p.reactionCounts) + p.commentsCount + p.bookmarksCount;
    catMap.set(p.category, cur);
  });
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, stats]) => ({ category, ...stats }))
    .sort((a, b) => b.engagement - a.engagement);

  // Top Performing Approved Posts
  const topPosts = [...approvedPosts]
    .map((p) => {
      const reactionsCount = getTotalReactions(p.reactionCounts);
      const score =
        reactionsCount * 2 +
        (p.commentsCount || 0) * 3 +
        (p.bookmarksCount || 0) * 2 +
        (p.sharesCount || 0) * 2 +
        (p.viewsCount || 0) * 0.25;
      return {
        id: p.id,
        title: p.title || p.content.slice(0, 60),
        authorName: p.author.name,
        category: p.category,
        type: p.type,
        viewsCount: p.viewsCount || 0,
        reactionsCount,
        commentsCount: p.commentsCount || 0,
        bookmarksCount: p.bookmarksCount || 0,
        score: Number(score.toFixed(1)),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Real activity series (7d or 14d depending on filter)
  const seriesDays = daysFilter === '7d' ? 7 : 14;
  const dailyActivitySeries: Array<{ date: string; posts: number; interactions: number; opportunityClicks: number }> = [];
  for (let i = seriesDays - 1; i >= 0; i--) {
    const dayDate = new Date(now - i * dayMs);
    const dayKey = dayDate.toISOString().slice(0, 10);
    const label = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dayPosts = params.posts.filter((p) => p.createdAt.slice(0, 10) === dayKey).length;
    const dayComments = params.comments.filter((c) => c.createdAt.slice(0, 10) === dayKey).length;
    const dayInteractions =
      dayComments +
      params.events.filter(
        (e) =>
          e.timestamp.slice(0, 10) === dayKey &&
          (e.eventType === 'reaction_added' ||
            e.eventType === 'comment_added' ||
            e.eventType === 'post_shared' ||
            e.eventType === 'post_bookmarked' ||
            e.eventType === 'poll_voted')
      ).length;
    const dayOppClicks = params.events.filter(
      (e) =>
        e.timestamp.slice(0, 10) === dayKey &&
        (e.eventType === 'job_attachment_click' || e.eventType === 'event_attachment_click')
    ).length;

    dailyActivitySeries.push({
      date: label,
      posts: dayPosts,
      interactions: dayInteractions,
      opportunityClicks: dayOppClicks,
    });
  }

  return {
    totalUsers: params.members.length,
    dau: activeUsersInWindow(1),
    wau: activeUsersInWindow(7),
    mau: activeUsersInWindow(30),
    totalPosts: filteredPosts.length,
    approvedPosts: approvedPosts.length,
    pendingPosts: pendingPosts.length,
    rejectedPosts: rejectedPosts.length,
    totalComments,
    totalReactions,
    totalShares,
    totalBookmarks,
    totalViews,
    totalConnections: acceptedConnections,
    totalMessages: params.messages.filter((m) => inWindow(m.createdAt)).length,
    totalReports: params.reports.length,
    openReports,
    activePromotions: activePromos.length,
    verifiedPromotionRevenuePKR: verifiedRevenue,
    jobAttachmentClicks,
    eventAttachmentClicks,
    promotionImpressions,
    promotionClicks,
    promotionCTR,
    searchCount,
    pollVotesCount,
    engagementRatePct,
    commentsPerPost: Number((totalComments / denomPosts).toFixed(2)),
    reactionsPerPost: Number((totalReactions / denomPosts).toFixed(2)),
    categoryBreakdown,
    dailyActivitySeries,
    topPosts,
  };
}

export function getConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export function getFirestoreConnectedStatus(): boolean {
  return firestoreConnected;
}
