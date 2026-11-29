export type EarningSourceType =
  | 'ads'
  | 'referrals'
  | 'tasks'
  | 'bonuses'
  | 'deposit'
  | 'freelanceJobs'
  | 'fogslyServices'
  | 'fogslyPhysical'
  | 'events';

export interface EarningSource {
  id: string;
  name: string;
  type: EarningSourceType;
  icon: string;
  description: string;
  isActive: boolean;
}

export interface UserEarnings {
  userId: string;
  adsEarnings: number;
  referralEarnings: number;
  taskEarnings: number;
  bonusEarnings: number;
  depositEarnings: number;
  freelanceJobsEarnings: number;
  fogslyServicesEarnings: number;
  fogslyPhysicalEarnings: number;
  eventsEarnings: number;
  availableBalance: number;
  totalAdsEarnings: number;
  totalReferralEarnings: number;
  totalTaskEarnings: number;
  totalBonusEarnings: number;
  totalDepositEarnings: number;
  totalFreelanceJobsEarnings: number;
  totalFogslyServicesEarnings: number;
  totalFogslyPhysicalEarnings: number;
  totalEventsEarnings: number;
  lifetimeEarnings: number;
  totalWithdrawn: number;
  totalSpent: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDailyActivity {
  userId: string;
  date: string;
  adsWatched: number;
  adsEarned: number;
  adWatchLimit: number;
  adsRemaining: number;
  referralsMade: number;
  tasksCompleted: number;
  jobsCompleted: number;
  servicesCompleted: number;
  lastAdWatchedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
