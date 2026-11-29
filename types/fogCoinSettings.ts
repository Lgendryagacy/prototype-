export interface FogCoinSettings {
  id: string;
  fogToUsdRate: number;
  usdToPkrRate: number;
  fogToPkrRate: number;
  minimumWithdrawAmount: number;
  maximumDailyEarnings: number;
  isWithdrawalsEnabled: boolean;
  lastUpdatedBy: string;
  lastUpdatedAt: Date;
  effectiveFrom: Date;
  notes?: string;
}

export interface FogCoinSettingsFormData {
  fogToUsdRate: number;
  usdToPkrRate: number;
  minimumWithdrawAmount: number;
  maximumDailyEarnings: number;
  isWithdrawalsEnabled: boolean;
  notes?: string;
}

export interface FogCoinSettingsHistory {
  id: string;
  settings: FogCoinSettings;
  changeReason: string;
  changedBy: string;
  changedAt: Date;
}

export const DEFAULT_FOG_COIN_SETTINGS: Omit<
  FogCoinSettings,
  'id' | 'lastUpdatedBy' | 'lastUpdatedAt' | 'effectiveFrom'
> = {
  fogToUsdRate: 0.1,
  usdToPkrRate: 280,
  fogToPkrRate: 28,
  minimumWithdrawAmount: 1,
  maximumDailyEarnings: 1000,
  isWithdrawalsEnabled: true,
  notes: 'Default FOG coin settings (1 FOG = 28 PKR / $0.10)',
};

export const FOG_COIN_VALIDATION = {
  MIN_RATE: 0.01,
  MAX_RATE: 1.0,
  MIN_USD_TO_PKR: 100,
  MAX_USD_TO_PKR: 500,
  MIN_WITHDRAW_AMOUNT: 1,
  MAX_WITHDRAW_AMOUNT: null,
  MIN_DAILY_EARNINGS: 1,
  MAX_DAILY_EARNINGS: 10000,
};
