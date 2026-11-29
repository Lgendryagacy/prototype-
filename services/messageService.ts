import { Conversation } from '../types/message';

const BRAND_CONVERSATIONS_KEY = 'fogsly_local_brand_conversations_v1';

function readBrandConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(BRAND_CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as any[];
    return parsed.map((c) => ({
      ...c,
      lastMessageTime: c.lastMessageTime ? new Date(c.lastMessageTime) : new Date(),
      lastSeen: c.lastSeen ? new Date(c.lastSeen) : undefined,
      createdAt: c.createdAt ? new Date(c.createdAt) : new Date(),
      updatedAt: c.updatedAt ? new Date(c.updatedAt) : new Date(),
    }));
  } catch {
    return [];
  }
}

export const subscribeToConversations = (
  userId: string,
  callback: (conversations: Conversation[]) => void
) => {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    callback([]);
    return () => {};
  }

  const convos = readBrandConversations()
    .filter((c) => c.userId === userId)
    .sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());

  callback(convos);
  return () => {};
};
