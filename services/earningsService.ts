import { UserEarnings } from '../types/earnings';

const EARNINGS_STORAGE_KEY = 'fogsly_local_earnings_v1';

export const getUserEarnings = async (userId: string): Promise<UserEarnings | null> => {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    return null;
  }

  try {
    const raw = localStorage.getItem(EARNINGS_STORAGE_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, UserEarnings>;
      if (map[userId]) {
        return map[userId];
      }
    }
  } catch {
    // ignore
  }

  return null;
};
