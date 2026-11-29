import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  X,
  Image as ImageIcon,
  Briefcase,
  Calendar,
  AtSign,
  Tag,
  KeyRound,
  Trash2,
  RefreshCw,
  Search,
  Check,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Send,
  Save,
  BarChart2,
  Plus,
  MessageSquare,
  HelpCircle,
  BookOpen,
  Megaphone,
  Sparkles,
  CheckCircle2,
  Eye,
  Clock,
  Lightbulb,
} from 'lucide-react';
import {
  CommunityAuthor,
  CommunityCategory,
  CommunityMediaItem,
  CommunityMention,
  CommunityOpportunityAttachment,
  CommunityPoll,
  CommunityPost,
  CommunityPostType,
} from './types';
import { JobItem } from '../jobs/jobsData';
import { EventItem } from '../events/eventsData';
import { uploadCommunityImage } from '../../services/communityService';
import { PostCard } from './PostCard';
import { MemberRankBadge } from './MemberRankBadge';
import { MemberAvatar } from './MemberAvatar';
import { ResilientMediaImage } from './ResilientMediaImage';

interface UploadItemState {
  tempId: string;
  file: File;
  progress: number;
  status: 'uploading' | 'error';
  error?: string;
}

interface CreatePostPageProps {
  onBack: () => void;
  currentAuthor: CommunityAuthor;
  editingPost?: CommunityPost | null;
  initialPostType?: CommunityPostType;
  autoOpenPhotoPicker?: boolean;
  initialPickerMode?: 'none' | 'fog-jobs' | 'events';
  initialAttachments?: CommunityOpportunityAttachment[];
  initialTitle?: string;
  categories: CommunityCategory[];
  members: CommunityAuthor[];
  liveJobs: JobItem[];
  liveEvents: EventItem[];
  currentUserId: string;
  isAdmin: boolean;
  onSubmitPost: (payload: {
    id?: string;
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
    asDraft: boolean;
    isOfficialAnnouncement?: boolean;
  }) => Promise<void>;
  onSuggestCategory: (name: string) => void;
}

interface PostTypeMeta {
  value: CommunityPostType;
  label: string;
  shortDesc: string;
  titleLabel: string;
  titlePlaceholder: string;
  titleRequired: boolean;
  bodyLabel: string;
  bodyPlaceholder: string;
  guidanceHeading: string;
  tips: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const POST_TYPE_CONFIG: Record<CommunityPostType, PostTypeMeta> = {
  discussion: {
    value: 'discussion',
    label: 'Discussion',
    shortDesc: 'Open conversation & viewpoints',
    titleLabel: 'Discussion Headline',
    titlePlaceholder: 'e.g. How are remote teams evaluating AI portfolios in 2026?',
    titleRequired: false,
    bodyLabel: 'Perspective & Discussion Context',
    bodyPlaceholder:
      'Share your viewpoint, trade-offs, or real-world context so members can respond thoughtfully...',
    guidanceHeading: 'Strong Discussions',
    tips: [
      'Frame a clear point of view or open trade-off.',
      'Add a closing prompt to invite constructive replies.',
      'Link a relevant Fog Job or Event directly inside Discussions.',
    ],
    icon: MessageSquare,
  },
  question: {
    value: 'question',
    label: 'Question',
    shortDesc: 'Get answers from practitioners',
    titleLabel: 'Question Title',
    titlePlaceholder: 'e.g. Best way to structure client retainers for ongoing React work?',
    titleRequired: true,
    bodyLabel: 'Problem Details & Background',
    bodyPlaceholder:
      'Describe your situation, constraints, and what kind of answer would help you move forward...',
    guidanceHeading: 'Clear Q&A Formatting',
    tips: [
      'State the core question directly in the headline.',
      'Include what you have already tried to avoid repeat advice.',
      'You can mark the most helpful reply as the Accepted Answer.',
    ],
    icon: HelpCircle,
  },
  poll: {
    value: 'poll',
    label: 'Poll',
    shortDesc: 'Fast votes on 2–6 choices',
    titleLabel: 'Poll Question',
    titlePlaceholder: 'e.g. Which compensation model do you prefer for 3-month SaaS builds?',
    titleRequired: true,
    bodyLabel: 'Optional Poll Context',
    bodyPlaceholder: 'Add brief background for voters (optional)...',
    guidanceHeading: 'High-Signal Polls',
    tips: [
      'Keep the question neutral and answerable in one glance.',
      'Make options mutually exclusive unless multi-select is enabled.',
      'Add 1–3 topic tags so relevant members see your poll.',
    ],
    icon: BarChart2,
  },
  knowledge_sharing: {
    value: 'knowledge_sharing',
    label: 'Knowledge Sharing',
    shortDesc: 'Playbooks, breakdowns & lessons',
    titleLabel: 'Guide or Playbook Title',
    titlePlaceholder: 'e.g. Our 4-step technical proposal template that doubled reply rates',
    titleRequired: true,
    bodyLabel: 'Walkthrough & Actionable Breakdown',
    bodyPlaceholder:
      'Break down the steps, frameworks, numbers, or lessons learned so peers can apply this immediately...',
    guidanceHeading: 'Practical Knowledge Posts',
    tips: [
      'Lead with the key outcome or takeaway upfront.',
      'Use numbered steps or short paragraphs for scannability.',
      'Tag relevant skills and attach visuals or templates.',
    ],
    icon: BookOpen,
  },
  general_update: {
    value: 'general_update',
    label: 'General Update',
    shortDesc: 'Milestones, launches & progress',
    titleLabel: 'Update Headline',
    titlePlaceholder: 'e.g. Shipped v2 of our open-source freelancer invoice toolkit',
    titleRequired: false,
    bodyLabel: 'Update Details',
    bodyPlaceholder:
      'Share what you shipped, learned, or are looking to collaborate on with the FOGSLY community...',
    guidanceHeading: 'Meaningful Updates',
    tips: [
      'Explain what changed and why it matters to peers.',
      'Call out collaborators or mentors using @Mentions.',
      'Keep milestones concise with a screenshot when helpful.',
    ],
    icon: Sparkles,
  },
  announcement: {
    value: 'announcement',
    label: 'Official Announcement',
    shortDesc: 'Staff-verified platform update',
    titleLabel: 'Announcement Headline',
    titlePlaceholder: 'e.g. Introducing Verified Opportunity Badges across Fog Jobs',
    titleRequired: true,
    bodyLabel: 'Official Statement',
    bodyPlaceholder: 'Provide clear dates, affected workflows, and next steps for members...',
    guidanceHeading: 'Official Publishing Standard',
    tips: [
      'Official announcements publish directly with verification.',
      'Specify effective dates and relevant modules clearly.',
      'Use official tags so members can reference the notice.',
    ],
    icon: Megaphone,
  },
};

const SELECTABLE_POST_TYPES: CommunityPostType[] = [
  'discussion',
  'question',
  'poll',
  'knowledge_sharing',
  'general_update',
];

const DEFAULT_DISCUSSION_ANGLES = [
  'Open Debate',
  'Industry Trend',
  'Career & Growth',
  'Hiring & Market',
  'Product & Tech',
];

const DEFAULT_ANSWER_FORMATS = [
  'Practical Steps',
  'Architecture & Code Review',
  'Career Advice',
  'Pricing & Clients',
  'Tooling Choice',
];

const DEFAULT_KNOWLEDGE_FORMATS = [
  'Playbook',
  'Case Study',
  'Checklist',
  'Lessons Learned',
  'Deep Dive',
];

const DEFAULT_UPDATE_CATEGORIES = [
  'Project Launch',
  'Career Milestone',
  'Freelance Win',
  'Looking to Collaborate',
  'Community Note',
];

const DEFAULT_ANNOUNCEMENT_SCOPES = [
  'Platform Release',
  'Community Policy',
  'Event Spotlight',
  'Operations Notice',
];

const CUSTOM_OPTIONS_STORAGE_KEY = 'fogsly_comm_custom_composer_opts_v1';

interface CustomizableSelectProps {
  label: string;
  value: string;
  options: string[];
  placeholder: string;
  onChange: (nextVal: string) => void;
  onAddCustom: (customVal: string) => void;
}

const CustomizableSelect: React.FC<CustomizableSelectProps> = ({
  label,
  value,
  options,
  placeholder,
  onChange,
  onAddCustom,
}) => {
  const [customMode, setCustomMode] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handleSubmitCustom = () => {
    const clean = customInput.trim();
    if (clean.length < 2) return;
    onAddCustom(clean);
    onChange(clean);
    setCustomInput('');
    setCustomMode(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5 gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
          {label}
        </label>
        <button
          type="button"
          onClick={() => {
            setCustomMode((v) => !v);
            setCustomInput('');
          }}
          className="text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline shrink-0"
        >
          {customMode ? 'Cancel' : '+ Suggest custom'}
        </button>
      </div>
      {customMode ? (
        <div className="flex gap-1.5">
          <input
            type="text"
            maxLength={60}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSubmitCustom();
              }
            }}
            placeholder={placeholder}
            className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
          />
          <button
            type="button"
            disabled={customInput.trim().length < 2}
            onClick={handleSubmitCustom}
            className="px-3 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45 shrink-0"
          >
            Add
          </button>
        </div>
      ) : (
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2.5 text-sm rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};

export const CreatePostPage: React.FC<CreatePostPageProps> = ({
  onBack,
  currentAuthor,
  editingPost,
  initialPostType = 'discussion',
  autoOpenPhotoPicker = false,
  initialPickerMode = 'none',
  initialAttachments,
  initialTitle,
  categories,
  members,
  liveJobs,
  liveEvents,
  currentUserId,
  isAdmin,
  onSubmitPost,
  onSuggestCategory,
}) => {
  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'active'),
    [categories]
  );
  const defaultCategoryName = activeCategories[0]?.name || 'Technology';

  // Persist user-added custom options per type-specific dropdown cleanly
  const [customOptionsMap, setCustomOptionsMap] = useState<{
    discussionAngles: string[];
    answerFormats: string[];
    knowledgeFormats: string[];
    updateCategories: string[];
    announcementScopes: string[];
  }>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_OPTIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          discussionAngles: Array.isArray(parsed.discussionAngles) ? parsed.discussionAngles : [],
          answerFormats: Array.isArray(parsed.answerFormats) ? parsed.answerFormats : [],
          knowledgeFormats: Array.isArray(parsed.knowledgeFormats) ? parsed.knowledgeFormats : [],
          updateCategories: Array.isArray(parsed.updateCategories) ? parsed.updateCategories : [],
          announcementScopes: Array.isArray(parsed.announcementScopes) ? parsed.announcementScopes : [],
        };
      }
    } catch {
      // fallback
    }
    return {
      discussionAngles: [],
      answerFormats: [],
      knowledgeFormats: [],
      updateCategories: [],
      announcementScopes: [],
    };
  });

  const appendCustomOption = (
    field: keyof typeof customOptionsMap,
    customValue: string
  ) => {
    setCustomOptionsMap((prev) => {
      const existing = prev[field];
      if (existing.some((x) => x.toLowerCase() === customValue.toLowerCase())) {
        return prev;
      }
      const next = { ...prev, [field]: [...existing, customValue] };
      try {
        localStorage.setItem(CUSTOM_OPTIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const discussionAngleOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_DISCUSSION_ANGLES, ...customOptionsMap.discussionAngles])),
    [customOptionsMap.discussionAngles]
  );
  const answerFormatOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_ANSWER_FORMATS, ...customOptionsMap.answerFormats])),
    [customOptionsMap.answerFormats]
  );
  const knowledgeFormatOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_KNOWLEDGE_FORMATS, ...customOptionsMap.knowledgeFormats])),
    [customOptionsMap.knowledgeFormats]
  );
  const updateCategoryOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_UPDATE_CATEGORIES, ...customOptionsMap.updateCategories])),
    [customOptionsMap.updateCategories]
  );
  const announcementScopeOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_ANNOUNCEMENT_SCOPES, ...customOptionsMap.announcementScopes])),
    [customOptionsMap.announcementScopes]
  );

  const [postType, setPostType] = useState<CommunityPostType>(editingPost?.type || initialPostType);
  const [title, setTitle] = useState(editingPost?.title || initialTitle || '');
  const [content, setContent] = useState(editingPost?.content || '');
  const [category, setCategory] = useState(editingPost?.category || defaultCategoryName);

  // Type-specific structured details (rendered cleanly per Post Type)
  const [discussionFocus, setDiscussionFocus] = useState<string>('Open Debate');
  const [discussionPrompt, setDiscussionPrompt] = useState<string>('');
  const [questionFocus, setQuestionFocus] = useState<string>('Practical Steps');
  const [questionTried, setQuestionTried] = useState<string>('');
  const [knowledgeFormat, setKnowledgeFormat] = useState<string>('Playbook');
  const [knowledgeLevel, setKnowledgeLevel] = useState<string>('All Levels');
  const [knowledgeTakeaways, setKnowledgeTakeaways] = useState<string>('');
  const [updateMilestone, setUpdateMilestone] = useState<string>('Project Launch');
  const [announcementScope, setAnnouncementScope] = useState<string>('Platform Release');

  // Dedicated poll state (active when postType === 'poll')
  const [pollOptions, setPollOptions] = useState<string[]>(
    editingPost?.poll?.options?.map((o) => o.text) || ['', '']
  );
  const [pollAllowMultiple, setPollAllowMultiple] = useState<boolean>(
    Boolean(editingPost?.poll?.allowMultiple)
  );
  const [pollDurationDays, setPollDurationDays] = useState<number>(7);

  // Strictly separate metadata fields: Keywords, Tags, @Mentions
  const [keywords, setKeywords] = useState<string[]>(editingPost?.keywords || []);
  const [keywordInput, setKeywordInput] = useState('');

  const [tags, setTags] = useState<string[]>(editingPost?.tags || []);
  const [tagInput, setTagInput] = useState('');

  const [mentions, setMentions] = useState<CommunityMention[]>(editingPost?.mentions || []);
  const [mentionQuery, setMentionQuery] = useState('');

  const [media, setMedia] = useState<CommunityMediaItem[]>(editingPost?.media || []);
  const [uploadsInFlight, setUploadsInFlight] = useState<UploadItemState[]>([]);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');

  const [attachments, setAttachments] = useState<CommunityOpportunityAttachment[]>(
    editingPost?.attachments || initialAttachments || []
  );
  const [pickerMode, setPickerMode] = useState<'none' | 'fog-jobs' | 'events'>(
    (editingPost?.type || initialPostType) === 'discussion' ? initialPickerMode || 'none' : 'none'
  );
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerFilter, setPickerFilter] = useState('All');

  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editingPostId = editingPost?.id || '';

  useEffect(() => {
    if (editingPost) {
      setPostType(editingPost.type || 'discussion');
      setTitle(editingPost.title || '');
      setContent(editingPost.content || '');
      setCategory(editingPost.category || defaultCategoryName);
      setKeywords(editingPost.keywords || []);
      setTags(editingPost.tags || []);
      setMentions(editingPost.mentions || []);
      setMedia(editingPost.media || []);
      setAttachments(editingPost.type === 'discussion' ? editingPost.attachments || [] : []);
      setPollOptions(
        editingPost.poll?.options?.length
          ? editingPost.poll.options.map((o) => o.text)
          : ['', '']
      );
      setPollAllowMultiple(Boolean(editingPost.poll?.allowMultiple));
      setPollDurationDays(7);
      setPickerMode('none');
    } else {
      setPostType(initialPostType || 'discussion');
      setTitle(initialTitle || '');
      setContent('');
      setCategory(defaultCategoryName);
      setKeywords([]);
      setTags([]);
      setMentions([]);
      setMedia([]);
      setAttachments(initialPostType === 'discussion' ? initialAttachments || [] : []);
      setPollOptions(['', '']);
      setPollAllowMultiple(false);
      setPollDurationDays(7);
      setPickerMode(initialPostType === 'discussion' ? initialPickerMode || 'none' : 'none');
    }

    setDiscussionFocus('Open Debate');
    setDiscussionPrompt('');
    setQuestionFocus('Practical Steps');
    setQuestionTried('');
    setKnowledgeFormat('Playbook');
    setKnowledgeLevel('All Levels');
    setKnowledgeTakeaways('');
    setUpdateMilestone('Project Launch');
    setAnnouncementScope('Platform Release');
    setKeywordInput('');
    setTagInput('');
    setMentionQuery('');
    setUploadsInFlight([]);
    setPickerQuery('');
    setPickerFilter('All');
    setCustomCategoryMode(false);
    setCustomCategoryName('');
    setFormError(null);

    if (!editingPost && autoOpenPhotoPicker && initialPostType !== 'poll') {
      const timer = window.setTimeout(() => {
        fileInputRef.current?.click();
      }, 150);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingPostId, defaultCategoryName, initialPostType, autoOpenPhotoPicker, initialPickerMode]);

  const isPoll = postType === 'poll';
  const isDiscussion = postType === 'discussion';
  const activeMeta = POST_TYPE_CONFIG[postType] || POST_TYPE_CONFIG.discussion;

  const availablePostTypes = useMemo(
    () =>
      isAdmin
        ? ([...SELECTABLE_POST_TYPES, 'announcement'] as CommunityPostType[])
        : SELECTABLE_POST_TYPES,
    [isAdmin]
  );

  const filteredMentionMembers = useMemo(() => {
    const q = mentionQuery.trim().replace(/^@/, '').toLowerCase();
    if (!q) return [];
    const selectedIds = new Set(mentions.map((m) => m.userId));
    return members
      .filter(
        (m) =>
          !selectedIds.has(m.id) &&
          (m.name.toLowerCase().includes(q) || m.username.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [mentionQuery, members, mentions]);

  const filteredJobs = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return liveJobs.filter((j) => {
      const matchFilter = pickerFilter === 'All' || j.jobType === pickerFilter || j.category === pickerFilter;
      const matchQuery =
        !q ||
        j.title.toLowerCase().includes(q) ||
        j.companyName.toLowerCase().includes(q) ||
        j.category.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [liveJobs, pickerQuery, pickerFilter]);

  const filteredEvents = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return liveEvents.filter((e) => {
      const matchFilter = pickerFilter === 'All' || e.type === pickerFilter || e.category === pickerFilter;
      const matchQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        (e.organizerName || '').toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [liveEvents, pickerQuery, pickerFilter]);

  const addKeyword = () => {
    const clean = keywordInput.trim();
    if (!clean) return;
    if (keywords.length >= 8) {
      setFormError('Maximum 8 keywords per post.');
      return;
    }
    if (!keywords.some((k) => k.toLowerCase() === clean.toLowerCase())) {
      setKeywords([...keywords, clean]);
    }
    setKeywordInput('');
    setFormError(null);
  };

  const addTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase().replace(/\s+/g, '-');
    if (!clean) return;
    if (tags.length >= 6) {
      setFormError('Maximum 6 tags per post.');
      return;
    }
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
    setFormError(null);
  };

  const addMention = (member: CommunityAuthor) => {
    if (mentions.some((m) => m.userId === member.id)) return;
    setMentions([
      ...mentions,
      { userId: member.id, username: member.username, displayName: member.name },
    ]);
    setMentionQuery('');
  };

  const startUploadFile = async (file: File, existingTempId?: string) => {
    const tempId = existingTempId || `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setUploadsInFlight((prev) => {
      const others = prev.filter((u) => u.tempId !== tempId);
      return [...others, { tempId, file, progress: 5, status: 'uploading' }];
    });

    try {
      const item = await uploadCommunityImage(file, currentUserId, (progress) => {
        setUploadsInFlight((prev) =>
          prev.map((u) => (u.tempId === tempId ? { ...u, progress } : u))
        );
      });
      setMedia((prev) => [...prev, item]);
      setUploadsInFlight((prev) => prev.filter((u) => u.tempId !== tempId));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setUploadsInFlight((prev) =>
        prev.map((u) => (u.tempId === tempId ? { ...u, status: 'error', error: msg } : u))
      );
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (media.length + uploadsInFlight.length + files.length > 4) {
      setFormError('You can attach up to 4 images per post.');
      return;
    }
    setFormError(null);
    files.forEach((file) => void startUploadFile(file));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleAttachment = (
    sourceModule: 'fog-jobs' | 'events',
    sourceEntityId: string,
    entitySubtype: CommunityOpportunityAttachment['entitySubtype']
  ) => {
    const exists = attachments.some(
      (a) => a.sourceModule === sourceModule && a.sourceEntityId === sourceEntityId
    );
    if (exists) {
      setAttachments(
        attachments.filter(
          (a) => !(a.sourceModule === sourceModule && a.sourceEntityId === sourceEntityId)
        )
      );
      return;
    }
    if (attachments.length >= 3) {
      setFormError('Up to 3 source opportunity/event attachments can be added per post.');
      return;
    }
    setAttachments([
      ...attachments,
      {
        id: `att-${sourceModule}-${sourceEntityId}`,
        sourceModule,
        sourceEntityId,
        entitySubtype,
        attachedAt: new Date().toISOString(),
      },
    ]);
    setFormError(null);
  };

  // Compose optional type-specific details cleanly into content for display
  const buildStructuredContent = (): string => {
    const base = content.trim();
    if (isPoll) return base;

    const blocks: string[] = [];

    if (postType === 'knowledge_sharing') {
      const headerTag = `[${knowledgeFormat} · ${knowledgeLevel}]`;
      if (!base.includes(headerTag) && (base || knowledgeTakeaways.trim())) {
        blocks.push(headerTag);
      }
      if (knowledgeTakeaways.trim() && !base.includes('Key Takeaways:')) {
        blocks.push(`Key Takeaways:\n${knowledgeTakeaways.trim()}`);
      }
      if (base) blocks.push(base);
    } else if (postType === 'question') {
      if (base) blocks.push(base);
      if (questionTried.trim() && !base.includes('What I have tried:')) {
        blocks.push(`What I have tried:\n${questionTried.trim()}`);
      }
      if (questionFocus && base && !base.includes('Looking for:')) {
        blocks.push(`Looking for: ${questionFocus}`);
      }
    } else if (postType === 'discussion') {
      if (discussionFocus && base && !base.includes('Focus:')) {
        blocks.push(`Focus: ${discussionFocus}`);
      }
      if (base) blocks.push(base);
      if (discussionPrompt.trim() && !base.includes('Question for the community:')) {
        blocks.push(`Question for the community: ${discussionPrompt.trim()}`);
      }
    } else if (postType === 'general_update') {
      if (updateMilestone && base && !base.includes('Milestone:')) {
        blocks.push(`Milestone: ${updateMilestone}`);
      }
      if (base) blocks.push(base);
    } else if (postType === 'announcement') {
      if (announcementScope && base && !base.includes('Scope:')) {
        blocks.push(`Scope: ${announcementScope}`);
      }
      if (base) blocks.push(base);
    } else {
      if (base) blocks.push(base);
    }

    return blocks.join('\n\n').trim();
  };

  const previewComposedContent = useMemo(
    () => buildStructuredContent(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      postType,
      content,
      discussionFocus,
      discussionPrompt,
      questionFocus,
      questionTried,
      knowledgeFormat,
      knowledgeLevel,
      knowledgeTakeaways,
      updateMilestone,
      announcementScope,
    ]
  );

  // Build a live CommunityPost object so <PostCard isPreview /> matches feed posts 100%
  const livePreviewPost: CommunityPost = useMemo(() => {
    const nowIso = new Date().toISOString();
    const previewPoll: CommunityPoll | undefined = isPoll
      ? {
          question: title.trim() || 'Your poll question will appear here...',
          allowMultiple: pollAllowMultiple,
          closesAt:
            pollDurationDays > 0
              ? new Date(Date.now() + pollDurationDays * 24 * 60 * 60 * 1000).toISOString()
              : null,
          options: pollOptions.map((opt, idx) => ({
            id: `preview-opt-${idx}`,
            text: opt.trim() || `Option ${idx + 1}`,
            votesCount: 0,
            voterIds: [],
          })),
          totalVotes: 0,
        }
      : undefined;

    return {
      id: editingPost?.id || 'preview-post',
      authorId: currentAuthor.id,
      author: currentAuthor,
      type: postType,
      title:
        title.trim() ||
        (isPoll
          ? 'Your poll question will appear here...'
          : activeMeta.titleRequired
          ? `${activeMeta.label} headline preview...`
          : ''),
      content:
        previewComposedContent ||
        (isPoll ? '' : activeMeta.bodyPlaceholder),
      category,
      keywords: isPoll ? [] : keywords,
      tags,
      mentions: isPoll ? [] : mentions,
      media: isPoll ? [] : media,
      attachments: isDiscussion ? attachments : [],
      poll: previewPoll,
      status: 'approved',
      isOfficialAnnouncement: postType === 'announcement' && isAdmin,
      createdAt: nowIso,
      updatedAt: nowIso,
      viewsCount: 1,
      sharesCount: 0,
      bookmarksCount: 0,
      commentsCount: 0,
      reactionCounts: { like: 0, love: 0, celebrate: 0, helpful: 0, interesting: 0 },
      userReactions: {},
      reportsCount: 0,
    };
  }, [
    editingPost?.id,
    currentAuthor,
    postType,
    title,
    isPoll,
    activeMeta.titleRequired,
    activeMeta.label,
    activeMeta.bodyPlaceholder,
    previewComposedContent,
    category,
    keywords,
    tags,
    mentions,
    media,
    isDiscussion,
    attachments,
    pollAllowMultiple,
    pollDurationDays,
    pollOptions,
    isAdmin,
  ]);

  const handleSubmit = async (asDraft: boolean) => {
    const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);

    if (!asDraft) {
      if (activeMeta.titleRequired && title.trim().length < 5) {
        setFormError(
          isPoll
            ? 'Please enter a clear Poll Question (at least 5 characters).'
            : `Please enter a clear ${activeMeta.titleLabel.toLowerCase()} (at least 5 characters).`
        );
        return;
      }

      if (isPoll) {
        if (cleanPollOptions.length < 2) {
          setFormError('Please provide at least 2 poll options.');
          return;
        }
        if (
          new Set(cleanPollOptions.map((o) => o.toLowerCase())).size !== cleanPollOptions.length
        ) {
          setFormError('Poll options must be distinct.');
          return;
        }
      } else {
        if (content.trim().length < 15) {
          setFormError(`Please write at least 15 characters under ${activeMeta.bodyLabel}.`);
          return;
        }
        if (uploadsInFlight.some((u) => u.status === 'uploading')) {
          setFormError('Please wait for image uploads to finish before submitting.');
          return;
        }
      }
    }

    let builtPoll: CommunityPoll | undefined;
    if (isPoll && cleanPollOptions.length >= 2) {
      const existingOpts = editingPost?.poll?.options || [];
      const mappedOptions = cleanPollOptions.map((optText, idx) => {
        const matched = existingOpts[idx];
        if (matched && matched.text.trim().toLowerCase() === optText.toLowerCase()) {
          return matched;
        }
        return {
          id: `opt-${Date.now()}-${idx}`,
          text: optText,
          votesCount: 0,
          voterIds: [],
        };
      });
      const totalVotes = mappedOptions.reduce((sum, o) => sum + o.votesCount, 0);
      builtPoll = {
        question: title.trim() || undefined,
        allowMultiple: pollAllowMultiple,
        closesAt:
          pollDurationDays > 0
            ? new Date(Date.now() + pollDurationDays * 24 * 60 * 60 * 1000).toISOString()
            : null,
        options: mappedOptions,
        totalVotes,
      };
    }

    const finalContent = buildStructuredContent();

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmitPost({
        id: editingPost?.id,
        type: postType,
        title: title.trim(),
        content: finalContent,
        category,
        keywords: isPoll ? [] : keywords,
        tags,
        mentions: isPoll ? [] : mentions,
        media: isPoll ? [] : media,
        attachments: isDiscussion ? attachments : [],
        poll: isPoll ? builtPoll : undefined,
        asDraft,
        isOfficialAnnouncement: postType === 'announcement' && isAdmin,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save post. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectPostType = (next: CommunityPostType) => {
    setPostType(next);
    setFormError(null);
    if (next !== 'discussion') {
      setPickerMode('none');
    }
  };

  const hasUnsavedChanges = useMemo(() => {
    if (editingPost) {
      const initialPollTexts = (editingPost.poll?.options || []).map((o) => o.text.trim());
      const currentPollTexts = pollOptions.map((o) => o.trim()).filter(Boolean);
      const pollChanged =
        initialPollTexts.length !== currentPollTexts.length ||
        currentPollTexts.some((t, idx) => t !== initialPollTexts[idx]);
      return (
        title.trim() !== (editingPost.title || '').trim() ||
        content.trim() !== (editingPost.content || '').trim() ||
        discussionPrompt.trim().length > 0 ||
        questionTried.trim().length > 0 ||
        knowledgeTakeaways.trim().length > 0 ||
        media.length !== (editingPost.media || []).length ||
        attachments.length !== (editingPost.attachments || []).length ||
        tags.length !== (editingPost.tags || []).length ||
        keywords.length !== (editingPost.keywords || []).length ||
        pollChanged
      );
    }

    return Boolean(
      title.trim().length > 0 ||
        content.trim().length > 0 ||
        discussionPrompt.trim().length > 0 ||
        questionTried.trim().length > 0 ||
        knowledgeTakeaways.trim().length > 0 ||
        pollOptions.some((o) => o.trim().length > 0) ||
        keywords.length > 0 ||
        keywordInput.trim().length > 0 ||
        tags.length > 0 ||
        tagInput.trim().length > 0 ||
        mentions.length > 0 ||
        media.length > 0 ||
        attachments.length > (initialAttachments?.length || 0)
    );
  }, [
    editingPost,
    title,
    content,
    discussionPrompt,
    questionTried,
    knowledgeTakeaways,
    pollOptions,
    keywords,
    keywordInput,
    tags,
    tagInput,
    mentions,
    media,
    attachments,
    initialAttachments,
  ]);

  const handleBackClick = () => {
    if (hasUnsavedChanges) {
      setShowExitConfirm(true);
    } else {
      onBack();
    }
  };

  useEffect(() => {
    if (!showExitConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowExitConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showExitConfirm]);

  return (
    <div className="space-y-4 pb-6 lg:pb-0">
      {/* Top Bar: Standalone Back to Feed Button + Mobile Compose/Preview Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={handleBackClick}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-800 bg-white dark:bg-[#0D1527] text-xs font-semibold text-[#081440] dark:text-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:border-[#489FFF] dark:hover:text-[#489FFF] shadow-[0_1px_2px_rgba(8,20,64,0.03)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Feed</span>
        </button>

        <div className="lg:hidden inline-flex items-center rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 p-1 shadow-[0_1px_2px_rgba(8,20,64,0.03)]">
          <button
            type="button"
            onClick={() => setMobilePane('edit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mobilePane === 'edit'
                ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Compose Form
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mobilePane === 'preview'
                ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Live Preview
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio Grid (Builder + 100% Authentic Live PostCard Preview) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Dynamic Post Builder */}
        <div
          className={`${
            mobilePane === 'preview' ? 'hidden lg:block' : ''
          } lg:col-span-7 bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 shadow-[0_1px_2px_rgba(8,20,64,0.03)]`}
        >
          {formError && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Step 1: Post Type Selector */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  1. Choose Post Format
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fields automatically adapt to match the selected post type.
                </p>
              </div>
              <select
                aria-label="Post Type"
                value={postType}
                onChange={(e) => handleSelectPostType(e.target.value as CommunityPostType)}
                className="sm:w-52 px-3 py-2 text-xs font-semibold rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-[#081440] dark:text-white focus:outline-none focus:border-[#489FFF]"
              >
                {availablePostTypes.map((ptKey) => (
                  <option key={ptKey} value={ptKey}>
                    {POST_TYPE_CONFIG[ptKey].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Format Details (shows only the active selection) */}
            {(() => {
              const cfg = POST_TYPE_CONFIG[postType];
              const Icon = cfg.icon;
              const formatDetails: Record<CommunityPostType, string> = {
                discussion:
                  'Best for open conversations and viewpoints. Lets you add a closing prompt and attach Fog Jobs or Events.',
                question:
                  'Best for asking practitioners for advice. Lets you note what you tried and mark a helpful reply as the Accepted Answer.',
                poll:
                  'Best for collecting quick votes. Adds 2 to 6 voting choices, a multi-select toggle, and a closing duration timer.',
                knowledge_sharing:
                  'Best for guides, playbooks, and lessons learned. Adds format, experience level, and key takeaways fields.',
                general_update:
                  'Best for milestones, launches, and progress updates. Lets you pick a milestone type and add photos or @mentions.',
                announcement:
                  'Best for staff-verified platform notices. Publishes directly to the feed with official verification.',
              };
              return (
                <div className="flex items-start gap-2.5 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] border border-[#DBEAFE] dark:border-[#1E3A5F] px-3.5 py-2.5 text-xs leading-relaxed text-[#081440] dark:text-slate-100">
                  <Icon className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">{cfg.label}:</span>{' '}
                    <span className="text-slate-700 dark:text-slate-200">
                      {formatDetails[postType]}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="border-t border-[#E5EAF2] dark:border-slate-800" />

          {/* Step 2: Core Content & Type-Specific Details */}
          <div className="space-y-4">
            {/* Category + Customizable Format Selector Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Topic Category
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomCategoryMode(!customCategoryMode)}
                    className="text-[11px] font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                  >
                    {customCategoryMode ? 'Cancel' : '+ Suggest custom'}
                  </button>
                </div>
                {customCategoryMode ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customCategoryName}
                      onChange={(e) => setCustomCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customCategoryName.trim().length >= 2) {
                          e.preventDefault();
                          onSuggestCategory(customCategoryName.trim());
                          setCategory(customCategoryName.trim());
                          setCustomCategoryName('');
                          setCustomCategoryMode(false);
                        }
                      }}
                      placeholder="Propose category name..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                    />
                    <button
                      type="button"
                      disabled={customCategoryName.trim().length < 2}
                      onClick={() => {
                        if (customCategoryName.trim().length >= 2) {
                          onSuggestCategory(customCategoryName.trim());
                          setCategory(customCategoryName.trim());
                          setCustomCategoryName('');
                          setCustomCategoryMode(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#081440] dark:bg-[#489FFF] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-45"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <select
                    aria-label="Topic Category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                  >
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Dynamic Secondary Classifier per Post Type — ALL include working + Suggest custom */}
              {postType === 'discussion' && (
                <CustomizableSelect
                  label="Discussion Angle"
                  value={discussionFocus}
                  options={discussionAngleOptions}
                  placeholder="Enter custom angle..."
                  onChange={setDiscussionFocus}
                  onAddCustom={(val) => appendCustomOption('discussionAngles', val)}
                />
              )}

              {postType === 'question' && (
                <CustomizableSelect
                  label="Answer Format Needed"
                  value={questionFocus}
                  options={answerFormatOptions}
                  placeholder="Enter custom answer format..."
                  onChange={setQuestionFocus}
                  onAddCustom={(val) => appendCustomOption('answerFormats', val)}
                />
              )}

              {postType === 'knowledge_sharing' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <CustomizableSelect
                    label="Knowledge Format"
                    value={knowledgeFormat}
                    options={knowledgeFormatOptions}
                    placeholder="Custom format..."
                    onChange={setKnowledgeFormat}
                    onAddCustom={(val) => appendCustomOption('knowledgeFormats', val)}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Audience Level
                    </label>
                    <select
                      aria-label="Audience Level"
                      value={knowledgeLevel}
                      onChange={(e) => setKnowledgeLevel(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                    >
                      <option value="All Levels">All Levels</option>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
              )}

              {postType === 'general_update' && (
                <CustomizableSelect
                  label="Update Category"
                  value={updateMilestone}
                  options={updateCategoryOptions}
                  placeholder="Custom update category..."
                  onChange={setUpdateMilestone}
                  onAddCustom={(val) => appendCustomOption('updateCategories', val)}
                />
              )}

              {postType === 'announcement' && (
                <CustomizableSelect
                  label="Announcement Scope"
                  value={announcementScope}
                  options={announcementScopeOptions}
                  placeholder="Custom announcement scope..."
                  onChange={setAnnouncementScope}
                  onAddCustom={(val) => appendCustomOption('announcementScopes', val)}
                />
              )}

              {isPoll && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Poll Duration
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      aria-label="Poll duration"
                      value={pollDurationDays}
                      onChange={(e) => setPollDurationDays(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                    >
                      <option value={1}>1 day</option>
                      <option value={3}>3 days</option>
                      <option value={7}>7 days (Recommended)</option>
                      <option value={14}>14 days</option>
                      <option value={0}>No expiry</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Question Q&A Banner */}
            {postType === 'question' && (
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#EFF6FF] dark:bg-[#13223F] border border-[#DBEAFE] dark:border-[#1E3A5F] text-xs text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0 mt-0.5" />
                <span>
                  Community Q&A: once approved, you can mark the best member reply as the{' '}
                  <strong className="font-semibold text-[#081440] dark:text-white">
                    Accepted Answer
                  </strong>
                  .
                </span>
              </div>
            )}

            {/* Title / Poll Question Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {activeMeta.titleLabel}{' '}
                  {activeMeta.titleRequired ? (
                    <span className="text-rose-500">*</span>
                  ) : (
                    <span className="text-slate-400 font-normal">(optional)</span>
                  )}
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {title.length} / 200
                </span>
              </div>
              <input
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={activeMeta.titlePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF]"
              />
            </div>

            {/* DEDICATED POLL MODE: Strictly focused on Poll Options + Optional Note + Tags only */}
            {isPoll ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5EAF2] dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#081440] dark:text-white">
                      <BarChart2 className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                      <span>Poll Choices ({pollOptions.length}/6)</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Minimum 2 distinct options
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-[11px] font-bold text-slate-500 flex items-center justify-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          maxLength={120}
                          value={opt}
                          onChange={(e) => {
                            const next = [...pollOptions];
                            next[idx] = e.target.value;
                            setPollOptions(next);
                          }}
                          placeholder={`Option ${idx + 1}`}
                          className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF]"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                            aria-label={`Remove option ${idx + 1}`}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {pollOptions.length < 6 ? (
                      <button
                        type="button"
                        onClick={() => setPollOptions([...pollOptions, ''])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:border-[#2563EB]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Option
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Maximum 6 options reached</span>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pollAllowMultiple}
                        onChange={(e) => setPollAllowMultiple(e.target.checked)}
                        className="rounded border-slate-300 text-[#2563EB] focus:ring-[#489FFF]"
                      />
                      <span>Allow multiple selections</span>
                    </label>
                  </div>
                </div>

                {/* Compact Optional Note for Poll (NOT required) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {activeMeta.bodyLabel}{' '}
                    <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={activeMeta.bodyPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF] resize-y"
                  />
                </div>

                {/* Optional Tags for Poll discoverability */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    Tags <span className="text-slate-400 font-normal">(optional topics, up to 6)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="e.g. compensation, remote-work, freelancing"
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="px-3.5 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Add
                    </button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#489FFF]/12 text-[11px] font-medium text-[#081440] dark:text-[#489FFF]"
                        >
                          #{t}
                          <button
                            type="button"
                            aria-label={`Remove tag ${t}`}
                            onClick={() => setTags(tags.filter((x) => x !== t))}
                            className="p-0.5 rounded hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#489FFF]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* STANDARD POST TYPES (Discussion, Question, Knowledge Sharing, General Update, Announcement) */
              <>
                {/* Knowledge Sharing Optional TL;DR Summary */}
                {postType === 'knowledge_sharing' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Key Takeaways / TL;DR{' '}
                      <span className="text-slate-400 font-normal">(optional highlight)</span>
                    </label>
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={knowledgeTakeaways}
                      onChange={(e) => setKnowledgeTakeaways(e.target.value)}
                      placeholder="Summarize 2–3 core takeaways readers should remember..."
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF] resize-y"
                    />
                  </div>
                )}

                {/* Main Content Editor */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {activeMeta.bodyLabel} <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-2.5 text-[11px] tabular-nums">
                      {content.trim().length >= 15 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> Ready
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          {Math.max(0, 15 - content.trim().length)} more chars recommended
                        </span>
                      )}
                      <span className="text-slate-400">{content.length} / 10,000</span>
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={activeMeta.bodyPlaceholder}
                    className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF] resize-y"
                  />
                </div>

                {/* Type-Specific Optional Follow-up Context */}
                {postType === 'question' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      What Have You Tried So Far?{' '}
                      <span className="text-slate-400 font-normal">(optional, improves answer quality)</span>
                    </label>
                    <textarea
                      rows={2}
                      maxLength={800}
                      value={questionTried}
                      onChange={(e) => setQuestionTried(e.target.value)}
                      placeholder="Mention approaches, tools, or tradeoffs you have already explored..."
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF] resize-y"
                    />
                  </div>
                )}

                {postType === 'discussion' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Key Prompt for Replies{' '}
                      <span className="text-slate-400 font-normal">(optional closing question)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={220}
                      value={discussionPrompt}
                      onChange={(e) => setDiscussionPrompt(e.target.value)}
                      placeholder="e.g. Where have you seen this work well vs. break down?"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#489FFF]"
                    />
                  </div>
                )}

                <div className="border-t border-[#E5EAF2] dark:border-slate-800 pt-4 space-y-4">
                  {/* Keywords vs Tags (Strictly Separate Inputs) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                        Keywords <span className="text-slate-400 font-normal">(search terms)</span>
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={keywordInput}
                          onChange={(e) => setKeywordInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ',') {
                              e.preventDefault();
                              addKeyword();
                            }
                          }}
                          placeholder="e.g. system design, remote hiring"
                          className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                        />
                        <button
                          type="button"
                          onClick={addKeyword}
                          className="px-3 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Add
                        </button>
                      </div>
                      {keywords.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {keywords.map((kw) => (
                            <span
                              key={kw}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300"
                            >
                              {kw}
                              <button
                                type="button"
                                aria-label={`Remove keyword ${kw}`}
                                onClick={() => setKeywords(keywords.filter((k) => k !== kw))}
                                className="p-0.5 rounded hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#489FFF]"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        Tags <span className="text-slate-400 font-normal">(topics)</span>
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ',') {
                              e.preventDefault();
                              addTag();
                            }
                          }}
                          placeholder="e.g. react, internships, karachi"
                          className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                        />
                        <button
                          type="button"
                          onClick={addTag}
                          className="px-3 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Add
                        </button>
                      </div>
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {tags.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#489FFF]/12 text-[11px] font-medium text-[#081440] dark:text-[#489FFF]"
                            >
                              #{t}
                              <button
                                type="button"
                                aria-label={`Remove tag ${t}`}
                                onClick={() => setTags(tags.filter((x) => x !== t))}
                                className="p-0.5 rounded hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#489FFF]"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* @Mentions Dedicated Field */}
                  <div className="relative">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      <AtSign className="w-3.5 h-3.5 text-slate-400" />
                      Mention FOGSLY Members
                    </label>
                    <input
                      type="text"
                      value={mentionQuery}
                      onChange={(e) => setMentionQuery(e.target.value)}
                      placeholder="Type a member name or @username to notify or credit..."
                      className="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#489FFF]"
                    />
                    {filteredMentionMembers.length > 0 && (
                      <div className="absolute z-20 mt-1 w-full bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 rounded-xl shadow-lg overflow-hidden">
                        {filteredMentionMembers.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => addMention(m)}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <MemberAvatar
                              src={m.avatar}
                              name={m.name}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white truncate">
                                <span className="truncate">{m.name}</span>
                                <MemberRankBadge rank={m.rank} seedId={m.id || m.username} size="xs" />
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                @{m.username} · {m.headline}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {mentions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {mentions.map((m) => (
                          <span
                            key={m.userId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#081440]/10 dark:bg-[#489FFF]/15 text-[11px] font-medium text-[#081440] dark:text-[#489FFF]"
                          >
                            @{m.username}
                            <button
                              type="button"
                              aria-label={`Remove mention @${m.username}`}
                              onClick={() => setMentions(mentions.filter((x) => x.userId !== m.userId))}
                              className="p-0.5 rounded hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#489FFF]"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Media Toolbar (Attach Fog Job & Attach Event shown ONLY in Discussion) */}
                  <div className="pt-3 border-t border-[#E5EAF2] dark:border-slate-800 space-y-3">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {isDiscussion ? 'Media & Linked Opportunities' : 'Images (optional)'}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        onChange={handleFileSelection}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#489FFF] transition-colors"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-[#489FFF]" />
                        <span>Add Images ({media.length}/4)</span>
                      </button>

                      {isDiscussion && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPickerMode(pickerMode === 'fog-jobs' ? 'none' : 'fog-jobs');
                              setPickerQuery('');
                              setPickerFilter('All');
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                              pickerMode === 'fog-jobs'
                                ? 'border-[#081440] bg-[#081440] text-white dark:border-[#489FFF] dark:bg-[#489FFF] dark:text-[#081440]'
                                : 'border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#489FFF]'
                            }`}
                          >
                            <Briefcase className="w-3.5 h-3.5" />
                            <span>Attach Fog Job</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setPickerMode(pickerMode === 'events' ? 'none' : 'events');
                              setPickerQuery('');
                              setPickerFilter('All');
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                              pickerMode === 'events'
                                ? 'border-[#081440] bg-[#081440] text-white dark:border-[#489FFF] dark:bg-[#489FFF] dark:text-[#081440]'
                                : 'border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#489FFF]'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Attach Event</span>
                          </button>
                        </>
                      )}
                    </div>

                    {/* Upload Progress / Retry */}
                    {uploadsInFlight.length > 0 && (
                      <div className="space-y-2">
                        {uploadsInFlight.map((u) => (
                          <div
                            key={u.tempId}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-slate-700 dark:text-slate-200 truncate">
                                {u.file.name}
                              </div>
                              {u.status === 'uploading' ? (
                                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                                  <div
                                    className="h-full bg-[#489FFF] transition-all"
                                    style={{ width: `${u.progress}%` }}
                                  />
                                </div>
                              ) : (
                                <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                                  {u.error}
                                </div>
                              )}
                            </div>
                            {u.status === 'error' ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void startUploadFile(u.file, u.tempId)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#081440] text-white text-[11px] font-medium"
                                >
                                  <RefreshCw className="w-3 h-3" /> Retry
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUploadsInFlight((prev) =>
                                      prev.filter((x) => x.tempId !== u.tempId)
                                    )
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-500"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] tabular-nums text-slate-500">
                                {u.progress}%
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Uploaded Image Gallery */}
                    {media.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {media.map((m) => (
                          <div
                            key={m.id}
                            className="relative group rounded-xl overflow-hidden border border-[#E5EAF2] dark:border-slate-700 aspect-video bg-slate-100 dark:bg-slate-900"
                          >
                            <ResilientMediaImage
                              src={m.url}
                              alt={m.name}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setMedia(media.filter((x) => x.id !== m.id))}
                              aria-label="Remove image"
                              className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/75 text-white hover:bg-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Source Fog Jobs / Events Selector (Discussion only) */}
                    {isDiscussion && pickerMode !== 'none' && (
                      <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#E5EAF2] dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {pickerMode === 'fog-jobs'
                              ? 'Select existing Fog Jobs listing (linked by reference)'
                              : 'Select existing FOGSLY Event (linked by reference)'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setPickerMode('none')}
                            className="text-xs font-semibold text-[#2563EB] dark:text-[#489FFF] hover:underline"
                          >
                            Done
                          </button>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={pickerQuery}
                              onChange={(e) => setPickerQuery(e.target.value)}
                              placeholder={
                                pickerMode === 'fog-jobs'
                                  ? 'Search jobs, companies, categories...'
                                  : 'Search events, organizers, cities...'
                              }
                              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                          </div>
                          <select
                            value={pickerFilter}
                            onChange={(e) => setPickerFilter(e.target.value)}
                            className="px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-700 text-slate-700 dark:text-slate-200"
                          >
                            <option value="All">All Types</option>
                            {pickerMode === 'fog-jobs' ? (
                              <>
                                <option value="Remote">Remote</option>
                                <option value="Full-Time">Full-Time</option>
                                <option value="Hybrid">Hybrid</option>
                                <option value="Contract">Contract</option>
                                <option value="Internship">Internship</option>
                              </>
                            ) : (
                              <>
                                <option value="In-Person">In-Person</option>
                                <option value="Virtual">Virtual</option>
                                <option value="Hybrid">Hybrid</option>
                              </>
                            )}
                          </select>
                        </div>

                        <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                          {pickerMode === 'fog-jobs'
                            ? filteredJobs.map((job) => {
                                const selected = attachments.some(
                                  (a) =>
                                    a.sourceModule === 'fog-jobs' && a.sourceEntityId === job.id
                                );
                                return (
                                  <button
                                    key={job.id}
                                    type="button"
                                    onClick={() =>
                                      toggleAttachment(
                                        'fog-jobs',
                                        job.id,
                                        job.jobType === 'Internship' ? 'internship' : 'job'
                                      )
                                    }
                                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                                      selected
                                        ? 'border-[#489FFF] bg-[#489FFF]/10'
                                        : 'border-[#E5EAF2] dark:border-slate-800 bg-white dark:bg-[#0D1527] hover:border-slate-300'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                        {job.title}
                                      </div>
                                      <div className="text-[11px] text-slate-500 truncate">
                                        {job.companyName} · {job.category} · {job.jobType}
                                      </div>
                                    </div>
                                    <span
                                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold ${
                                        selected
                                          ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      }`}
                                    >
                                      {selected ? <Check className="w-3 h-3" /> : null}
                                      {selected ? 'Attached' : 'Select'}
                                    </span>
                                  </button>
                                );
                              })
                            : filteredEvents.map((ev) => {
                                const selected = attachments.some(
                                  (a) => a.sourceModule === 'events' && a.sourceEntityId === ev.id
                                );
                                return (
                                  <button
                                    key={ev.id}
                                    type="button"
                                    onClick={() => toggleAttachment('events', ev.id, 'event')}
                                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                                      selected
                                        ? 'border-[#489FFF] bg-[#489FFF]/10'
                                        : 'border-[#E5EAF2] dark:border-slate-800 bg-white dark:bg-[#0D1527] hover:border-slate-300'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                        {ev.title}
                                      </div>
                                      <div className="text-[11px] text-slate-500 truncate">
                                        {ev.organizerName || ev.host} · {ev.category} ·{' '}
                                        {ev.startDate}
                                      </div>
                                    </div>
                                    <span
                                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold ${
                                        selected
                                          ? 'bg-[#081440] text-white dark:bg-[#489FFF] dark:text-[#081440]'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      }`}
                                    >
                                      {selected ? <Check className="w-3 h-3" /> : null}
                                      {selected ? 'Attached' : 'Select'}
                                    </span>
                                  </button>
                                );
                              })}
                        </div>
                      </div>
                    )}

                    {/* Selected Attachments Summary (Discussion only) */}
                    {isDiscussion && attachments.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                          Linked Source Attachments ({attachments.length}/3)
                        </div>
                        {attachments.map((att) => {
                          const job =
                            att.sourceModule === 'fog-jobs'
                              ? liveJobs.find((j) => j.id === att.sourceEntityId)
                              : null;
                          const ev =
                            att.sourceModule === 'events'
                              ? liveEvents.find((e) => e.id === att.sourceEntityId)
                              : null;
                          return (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {att.sourceModule === 'fog-jobs' ? (
                                  <Briefcase className="w-4 h-4 text-[#081440] dark:text-[#489FFF] shrink-0" />
                                ) : (
                                  <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                    {job?.title || ev?.title || att.sourceEntityId}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {att.sourceModule === 'fog-jobs'
                                      ? `Fog Jobs · ${job?.companyName || 'Source Record'}`
                                      : `FOGSLY Events · ${
                                          ev?.organizerName || ev?.host || 'Source Record'
                                        }`}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setAttachments(attachments.filter((x) => x.id !== att.id))
                                }
                                className="p-1 text-slate-400 hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="pt-4 border-t border-[#E5EAF2] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#489FFF] shrink-0" />
              <span>
                {isAdmin && postType === 'announcement'
                  ? 'Official staff publication'
                  : 'Reviewed for quality & safety before public feed'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBackClick}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {editingPost
                    ? 'Save & Submit for Review'
                    : isAdmin && postType === 'announcement'
                    ? 'Publish Announcement'
                    : 'Submit for Review'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: 100% Authentic Live Feed PostCard Preview + Format Checklist */}
        <aside
          className={`${
            mobilePane === 'edit' ? 'hidden lg:block' : ''
          } lg:col-span-5 space-y-4 lg:sticky lg:top-[82px]`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#081440] dark:text-white">
                <Eye className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF]" />
                <span>Live Feed Post Preview</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                100% feed fidelity
              </span>
            </div>

            <div className="pointer-events-none select-none">
              <PostCard
                post={livePreviewPost}
                comments={[]}
                allMembers={members}
                liveJobs={liveJobs}
                liveEvents={liveEvents}
                ratings={[]}
                currentUserId={currentUserId}
                isBookmarked={false}
                isPreview
                onReact={() => {}}
                onAddComment={() => {}}
                onEditComment={() => {}}
                onDeleteComment={() => {}}
                onLikeComment={() => {}}
                onToggleBookmark={() => {}}
                onCopyLink={() => {}}
                onShareWithConnection={() => {}}
                onEditPost={() => {}}
                onDeletePost={() => {}}
                onReportTarget={() => {}}
                onOpenProfile={() => {}}
                onOpenAttachment={() => {}}
                onRateAttachment={() => {}}
                onSelectTagOrCategory={() => {}}
              />
            </div>
          </div>

          {/* Type-Specific Best Practices Card */}
          <div className="bg-[#EFF6FF] dark:bg-[#0D1A33] border border-[#DBEAFE] dark:border-[#1E3A5F] rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#081440] dark:text-[#489FFF]">
              <Lightbulb className="w-4 h-4 text-[#2563EB] dark:text-[#489FFF] shrink-0" />
              <span>{activeMeta.guidanceHeading}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeMeta.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#489FFF] shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Unsaved Draft Exit Confirmation Popup */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-draft-dialog-title"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="exit-draft-dialog-title"
                  className="text-base font-bold text-[#081440] dark:text-white"
                >
                  Save draft before leaving?
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  You have unfinished content in this post. You can save it as a draft to continue later, or exit to the feed without saving.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                aria-label="Continue editing"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setShowExitConfirm(false);
                  onBack();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5EAF2] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                <span>Exit to Feed</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setShowExitConfirm(false);
                  void handleSubmit(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#081440] hover:bg-[#0e205e] dark:bg-[#489FFF] dark:hover:bg-[#3b8ee6] text-white dark:text-[#081440] text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Draft</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
