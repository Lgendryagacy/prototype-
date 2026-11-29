export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderType: 'user' | 'brand';
  senderName: string;
  senderAvatar?: string;
  message: string;
  messageType: 'text' | 'service-list' | 'service-card' | 'service-inquiry' | 'services-payment-request';
  attachments?: MessageAttachment[];
  serviceData?: ServiceMessageData;
  inquiryData?: ServiceInquiryData;
  paymentData?: PaymentRequestData;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageAttachment {
  id: string;
  type: 'image' | 'video' | 'pdf' | 'document';
  url: string;
  name: string;
  size: number;
  thumbnailUrl?: string;
}

export interface ServiceMessageData {
  type: 'list' | 'card';
  brandId: string;
  services?: ServiceListItem[];
  totalServices?: number;
  service?: ServiceListItem;
}

export interface ServiceListItem {
  id: string;
  name: string;
  price: string;
  deliveryTime: string;
  image?: string;
}

export interface ServiceInquiryData {
  serviceName: string;
  packageName?: string;
  price?: string;
  deliveryTime?: string;
  hourlyRate?: string;
  minimumHours?: number;
}

export interface PaymentRequestData {
  requestId: string;
  title: string;
  description: string;
  priceInPKR: number;
  priceInFOG: number;
  platformFee: number;
  brandReceives: number;
  conversionRate: number;
  status: 'pending' | 'paid' | 'rejected' | 'cancelled';
  paidAt?: Date;
  rejectedAt?: Date;
  cancelledAt?: Date;
  transactionId?: string;
}

export interface Conversation {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  brandId: string;
  brandName: string;
  brandLogo?: string;
  lastMessage: string;
  lastMessageType:
    | 'text'
    | 'service-list'
    | 'service-card'
    | 'image'
    | 'video'
    | 'pdf'
    | 'services-payment-request';
  lastMessageTime: Date;
  unreadCount: number;
  unreadBy: 'user' | 'brand' | 'none';
  isOnline: boolean;
  lastSeen?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMessageData {
  conversationId: string;
  message: string;
  messageType?: 'text' | 'service-list' | 'service-card' | 'service-inquiry' | 'services-payment-request';
  attachments?: File[];
  serviceData?: ServiceMessageData;
  inquiryData?: ServiceInquiryData;
  paymentData?: PaymentRequestData;
}

export interface ConversationParticipants {
  userId: string;
  userName: string;
  brandId: string;
  brandName: string;
}

export interface TypingStatus {
  conversationId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
  timestamp: Date;
}
