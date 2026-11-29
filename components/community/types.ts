export type CommunityPostType =
  | 'question'
  | 'discussion'
  | 'knowledge_sharing'
  | 'general_update'
  | 'poll'
  | 'announcement';

export interface CommunityPollOption {
  id: string;
  text: string;
  votesCount: number;
  voterIds: string[];
}

export interface CommunityPoll {
  question?: string;
  options: CommunityPollOption[];
  allowMultiple?: boolean;
  closesAt?: string | null;
  totalVotes: number;
}

export type PostStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested'
  | 'removed';

export type ReactionType =
  | 'like'
  | 'love'
  | 'celebrate'
  | 'helpful'
  | 'interesting';

export type ConnectionPrivacy = 'everyone' | 'mutual' | 'nobody';

export type UserModerationStatus = 'active' | 'warned' | 'restricted' | 'suspended';

export interface CommunityAuthor {
  id: string;
  username: string;
  name: string;
  headline: string;
  role?: 'user' | 'moderator' | 'admin';
  rank?: number;
  avatar: string;
  verified?: boolean;
  bio?: string;
  skills?: string[];
  interests?: string[];
  location?: string;
  company?: string;
  moderationStatus?: UserModerationStatus;
  connectionPrivacy?: ConnectionPrivacy;
  isCurrentUser?: boolean;
}

export interface CommunityMention {
  userId: string;
  username: string;
  displayName: string;
}

export interface CommunityMediaItem {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export type OpportunitySourceModule = 'fog-jobs' | 'events';

export interface CommunityOpportunityAttachment {
  id: string;
  sourceModule: OpportunitySourceModule;
  sourceEntityId: string;
  entitySubtype?: 'job' | 'internship' | 'hackathon' | 'event' | 'workshop' | 'seminar' | 'conference';
  attachedAt: string;
}

export interface ResolvedOpportunityPreview {
  sourceModule: OpportunitySourceModule;
  sourceEntityId: string;
  available: boolean;
  status: 'active' | 'upcoming' | 'live' | 'past' | 'expired' | 'unavailable';
  title: string;
  subtitle: string; // companyName or organizerName
  category: string;
  location: string;
  metaPrimary: string; // salary or date/time
  metaSecondary: string; // jobType or Free/Paid
  providerId: string;
  providerName: string;
  providerAvatar?: string;
  verified?: boolean;
  entitySubtype: 'job' | 'internship' | 'hackathon' | 'event';
  rawUrlHash: string;
}

export interface ReactionCounts {
  like: number;
  love: number;
  celebrate: number;
  helpful: number;
  interesting: number;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId: string | null;
  authorId: string;
  author: CommunityAuthor;
  content: string;
  mentions: CommunityMention[];
  createdAt: string;
  updatedAt?: string;
  isEdited?: boolean;
  isDeleted?: boolean;
  likesCount: number;
  likedByUserIds: string[];
  isReported?: boolean;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  author: CommunityAuthor;
  type: CommunityPostType;
  title: string;
  content: string;
  category: string;
  keywords: string[];
  tags: string[];
  mentions: CommunityMention[];
  media: CommunityMediaItem[];
  attachments: CommunityOpportunityAttachment[];
  poll?: CommunityPoll;
  acceptedCommentId?: string | null;
  status: PostStatus;
  rejectionReason?: string;
  moderatorNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  isOfficialAnnouncement?: boolean;
  isPinned?: boolean;
  scheduledAt?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  viewsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  commentsCount: number;
  reactionCounts: ReactionCounts;
  userReactions: Record<string, ReactionType>; // userId -> ReactionType (enforces 1 reaction per user)
  reportsCount: number;
  isEdited?: boolean;
}

export interface CommunityCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  isDefault: boolean;
  status: 'active' | 'pending' | 'disabled' | 'merged';
  mergedIntoSlug?: string;
  requestedByUserId?: string;
  requestedByName?: string;
  postsCount?: number;
  createdAt: string;
}

export interface CommunityFollow {
  id: string; // `${followerId}_${followingId}`
  followerId: string;
  followingId: string;
  createdAt: string;
}

export type ConnectionRequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export interface CommunityConnectionRecord {
  id: string;
  senderId: string;
  receiverId: string;
  status: ConnectionRequestStatus;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityUserSettings {
  userId: string;
  username: string;
  displayName: string;
  headline: string;
  bio: string;
  avatar: string;
  skills: string[];
  interests: string[];
  connectionPrivacy: ConnectionPrivacy;
  blockedUserIds: string[];
  moderationStatus: UserModerationStatus;
  moderationReason?: string;
  updatedAt: string;
}

export interface CommunityConversation {
  id: string;
  participantIds: [string, string];
  lastMessageText: string;
  lastMessageAt: string;
  lastSenderId: string;
  unreadByUserId: Record<string, number>;
  createdAt: string;
}

export interface CommunityMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  sharedPostId?: string; // Reference only — never duplicates post content
  readAt?: string | null;
  createdAt: string;
}

export interface OpportunityRating {
  id: string; // `${entityType}_${entityId}_${userId}`
  entityType: 'job' | 'event' | 'internship' | 'hackathon';
  sourceModule: OpportunitySourceModule;
  entityId: string;
  entityTitle: string;
  entityCategory: string;
  providerId: string;
  providerName: string;
  providerAvatar?: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAvatar: string;
  stars: 1 | 2 | 3 | 4 | 5;
  reviewText?: string;
  verifiedInteraction: boolean;
  interactionEvidence?: string;
  status: 'active' | 'flagged' | 'removed';
  removalReason?: string;
  removedBy?: string;
  editHistory?: Array<{ stars: number; reviewText?: string; editedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface TopPersonRankEntry {
  rank: number;
  providerId: string;
  providerName: string;
  providerUsername: string;
  providerAvatar: string;
  providerHeadline: string;
  primaryCategory: string;
  providerTypes: Array<'job' | 'event' | 'internship' | 'hackathon'>;
  averageRating: number;
  validRatingsCount: number;
  verifiedRatingsCount: number;
  weightedScore: number;
  listingsCount: number;
}

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'fake_opportunity'
  | 'misleading_info'
  | 'impersonation'
  | 'inappropriate_content'
  | 'other';

export type ReportStatus = 'pending' | 'under_review' | 'resolved' | 'dismissed' | 'escalated';

export interface CommunityReport {
  id: string;
  targetType: 'post' | 'comment' | 'user' | 'rating' | 'message';
  targetId: string;
  targetPreview: string;
  targetOwnerId?: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  explanation?: string;
  status: ReportStatus;
  moderatorId?: string;
  moderatorNote?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface ModerationAuditLog {
  id: string;
  moderatorId: string;
  moderatorName: string;
  action:
    | 'approve_post'
    | 'reject_post'
    | 'request_changes'
    | 'remove_post'
    | 'restore_post'
    | 'warn_user'
    | 'restrict_user'
    | 'suspend_user'
    | 'restore_user'
    | 'resolve_report'
    | 'dismiss_report'
    | 'escalate_report'
    | 'remove_rating'
    | 'approve_promotion'
    | 'reject_promotion'
    | 'refund_promotion'
    | 'verify_payment'
    | 'manage_category';
  targetType: 'post' | 'comment' | 'user' | 'report' | 'rating' | 'promotion' | 'category';
  targetId: string;
  previousStatus?: string;
  newStatus?: string;
  reason: string;
  timestamp: string;
}

export type PromotionLabel = 'Sponsored' | 'Promoted' | 'Featured';

export interface PromotionPackage {
  id: string;
  name: string;
  placement: 'right_sidebar' | 'feed_highlight' | 'community_top';
  label: PromotionLabel;
  durationDays: number;
  priceAmount: number;
  currency: 'PKR' | 'USD';
  description: string;
  conditions: string;
  isActive: boolean;
  updatedAt: string;
}

export type PromotionCampaignStatus =
  | 'pending_review'
  | 'awaiting_payment'
  | 'active'
  | 'rejected'
  | 'expired';

export type PromotionPaymentStatus =
  | 'unpaid'
  | 'pending_verification'
  | 'verified'
  | 'refunded';

export interface EventPromotionCampaign {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventBanner?: string;
  organizerId: string;
  organizerName: string;
  packageId: string;
  packageName: string;
  placement: 'right_sidebar' | 'feed_highlight' | 'community_top';
  label: PromotionLabel;
  durationDays: number;
  priceAmount: number;
  currency: 'PKR' | 'USD';
  campaignNote?: string;
  paymentReference?: string;
  paymentRequestId?: string;
  paymentStatus: PromotionPaymentStatus;
  status: PromotionCampaignStatus;
  rejectionReason?: string;
  impressions: number;
  uniqueViewerIds: string[];
  clicks: number;
  startsAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type CommunityNotificationType =
  | 'post_approved'
  | 'post_rejected'
  | 'post_changes_requested'
  | 'reaction'
  | 'comment'
  | 'reply'
  | 'mention'
  | 'new_follower'
  | 'connection_request'
  | 'connection_accepted'
  | 'private_message'
  | 'moderation_outcome'
  | 'promotion_update'
  | 'accepted_answer'
  | 'announcement';

export interface CommunityNotification {
  id: string;
  recipientId: string;
  actorId?: string;
  actorName?: string;
  actorAvatar?: string;
  type: CommunityNotificationType;
  title: string;
  message: string;
  targetPostId?: string;
  targetUserId?: string;
  targetConversationId?: string;
  targetPromotionId?: string;
  read: boolean;
  createdAt: string;
}

export interface CommunityAnalyticsEvent {
  id: string;
  eventType:
    | 'post_view'
    | 'post_created'
    | 'reaction_added'
    | 'comment_added'
    | 'post_shared'
    | 'post_bookmarked'
    | 'job_attachment_click'
    | 'event_attachment_click'
    | 'promotion_impression'
    | 'promotion_click'
    | 'poll_voted'
    | 'search_performed'
    | 'user_active';
  userId: string;
  targetId?: string;
  category?: string;
  sourceModule?: OpportunitySourceModule;
  timestamp: string;
}

export type CommunityFeedTab =
  | 'for-you'
  | 'trending'
  | 'latest'
  | 'network'
  | 'following'
  | 'discussions'
  | 'opportunities';

export type CommunitySortBy = 'relevant' | 'recent' | 'top';

export type CommunityNavSection =
  | 'feed'
  | 'create-post'
  | 'my-posts'
  | 'my-activity'
  | 'following'
  | 'connections'
  | 'messages'
  | 'bookmarks'
  | 'top-people'
  | 'promote-event'
  | 'verification'
  | 'settings'
  | 'admin';

export interface CommunityAppeal {
  id: string;
  userId: string;
  userName: string;
  targetType: 'post' | 'account';
  targetId: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  moderatorNote?: string;
  createdAt: string;
}
