export interface PublicConversation {
  id: string;
  participants: string[];
  participantsData: {
    [userId: string]: {
      name: string;
      displayName: string;
      avatar: string;
      email: string;
    };
  };
  lastMessage: {
    text: string;
    senderId: string;
    timestamp: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video' | 'document';
    mediaName?: string;
  } | null;
  unreadCount: {
    [userId: string]: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PublicChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'document';
  mediaSize?: number;
  mediaName?: string;
  timestamp: string;
  read: boolean;
  readAt?: string;
}

export interface ChatNotification {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  message: string;
  timestamp: string;
  read: boolean;
}
