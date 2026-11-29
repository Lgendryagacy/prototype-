import {
  FogCoinSettings,
  DEFAULT_FOG_COIN_SETTINGS,
} from '../types/fogCoinSettings';

const FOG_COIN_SETTINGS_KEY = 'fogsly_fog_coin_settings_v1';

export const getFogCoinSettings = async (): Promise<FogCoinSettings> => {
  try {
    const raw = localStorage.getItem(FOG_COIN_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_FOG_COIN_SETTINGS,
        ...parsed,
        id: parsed.id || 'current',
        lastUpdatedAt: parsed.lastUpdatedAt ? new Date(parsed.lastUpdatedAt) : new Date(),
        effectiveFrom: parsed.effectiveFrom ? new Date(parsed.effectiveFrom) : new Date(),
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    id: 'current',
    ...DEFAULT_FOG_COIN_SETTINGS,
    lastUpdatedBy: 'system',
    lastUpdatedAt: new Date(),
    effectiveFrom: new Date(),
  };
};
