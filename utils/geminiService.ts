export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
  toolResults?: any;
}

export const getSuggestedQuestions = (): string[] => {
  return [
    'How can I earn Fog Coins on the platform?',
    'How do I create and bid on freelance jobs?',
    'How do I withdraw my earnings?',
    'Tell me about the referral system and rank tiers',
    'How does the Physical Jobs map work?',
  ];
};

export const generateAIResponse = async (
  prompt: string,
  _history: ChatMessage[] = [],
  _liveDataContext?: string
): Promise<{ content: string; toolResults?: any }> => {
  const q = (prompt || '').toLowerCase();

  if (q.includes('coin') || q.includes('earn')) {
    return {
      content:
        'You can earn FOG Coins across the FOGSLY ecosystem through verified freelance milestones, tasker bounties, referral rewards, and community engagement.',
    };
  }
  if (q.includes('job') || q.includes('bid') || q.includes('freelance')) {
    return {
      content:
        'Browse open roles in Fog Jobs, filter by Freelance, Tasker, or Full-Time opportunities, and submit a tailored proposal directly from any listing.',
    };
  }
  if (q.includes('event')) {
    return {
      content:
        'Explore upcoming workshops, hackathons, and university summits in FOGSLY Events, or promote your own event inside Community.',
    };
  }

  return {
    content:
      'FOGSLY provides an integrated frontend workspace for verified jobs, professional events, and community networking.',
  };
};
