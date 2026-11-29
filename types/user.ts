export interface User {
  uid: string;
  email: string;
  displayName?: string;
  name?: string;
  photoURL?: string;
  role?: 'user' | 'admin' | 'moderator';
  isAdmin?: boolean;
  rank?: number;
  emailVerified?: boolean;
  createdAt?: Date;
  lastLoginAt?: Date;
}

export interface UserData {
  uid: string;
  name: string;
  displayName?: string;
  email: string;
  status: 'active' | 'inactive' | 'suspended';
  role: 'user' | 'admin';
  rank?: number;
  fogCoins?: number;
  createdAt: Date;
  updatedAt: Date;
  referralCode?: string;
  referralCodeCreatedAt?: Date;
  surveyCompleted?: boolean;
  surveyCompletedAt?: Date;
  referredBy?: string;
  referralCodeUsed?: string;
  referredAt?: Date;
}

export interface WithdrawalAccount {
  pkr?: {
    accountName: string;
    accountNumber: string;
    bankName: string;
    ibanNumber?: string;
  };
  usd?: {
    serviceName: string;
    walletAddress: string;
  };
}

export interface UserProfile {
  uid: string;
  name: string;
  displayName?: string;
  email: string;
  role: string;
  city?: string;
  country?: string;
  location?: string;
  phone?: string;
  gender?: string;
  ageRange?: string;
  bio?: string;
  skills?: string[];
  fogCoins?: number;
  social?: {
    linkedin?: string;
    facebook?: string;
    instagram?: string;
    tiktok?: string;
  };
  withdrawalAccount?: WithdrawalAccount;
  stats?: {
    rating?: string;
    reviews?: string;
    projects?: string;
    completionRate?: string;
  };
  avatarUrl?: string;
  coverUrl?: string;
  rank?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRanking {
  userId: string;
  rank: number;
  email: string;
  name: string;
  signupDate: Date;
  isActive: boolean;
  createdAt: Date;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
  message?: string;
  email?: string;
}
