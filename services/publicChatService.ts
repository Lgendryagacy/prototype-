import type { PublicConversation, PublicChatMessage } from '../types/chat';

const P2P_CONVERSATIONS_KEY = 'fogsly_local_p2p_conversations_v1';
const P2P_MESSAGES_KEY = 'fogsly_local_p2p_messages_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const generateConversationId = (userId1: string, userId2: string): string => {
  return [userId1, userId2].sort().join('_');
};

export const subscribeToConversations = (
  userId: string,
  onUpdate: (conversations: PublicConversation[]) => void
): (() => void) => {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    onUpdate([]);
    return () => {};
  }

  const all = readStorage<PublicConversation[]>(P2P_CONVERSATIONS_KEY, []);
  const userConvos = all
    .filter((c) => Array.isArray(c.participants) && c.participants.includes(userId))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  onUpdate(userConvos);
  return () => {};
};

export const subscribeToUnreadCount = (
  userId: string,
  onUpdate: (count: number) => void
): (() => void) => {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    onUpdate(0);
    return () => {};
  }

  const all = readStorage<PublicConversation[]>(P2P_CONVERSATIONS_KEY, []);
  const totalUnread = all
    .filter((c) => Array.isArray(c.participants) && c.participants.includes(userId))
    .reduce((sum, c) => sum + (c.unreadCount?.[userId] || 0), 0);

  onUpdate(totalUnread);
  return () => {};
};

export const subscribeToMessages = (
  conversationId: string,
  onUpdate: (messages: PublicChatMessage[]) => void,
  limitCount: number = 20
): (() => void) => {
  const all = readStorage<PublicChatMessage[]>(P2P_MESSAGES_KEY, []);
  const filtered = all
    .filter((m) => m.conversationId === conversationId)
    .slice(-limitCount);
  onUpdate(filtered);
  return () => {};
};
