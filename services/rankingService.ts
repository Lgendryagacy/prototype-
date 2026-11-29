const RANKINGS_STORAGE_KEY = 'fogsly_local_rankings_v1';
const COUNTER_STORAGE_KEY = 'fogsly_local_rank_counter_v1';

const DEFAULT_SEED_RANKINGS: Record<string, number> = {
  'user-admin': 1,
  'user-ali-hassan': 2,
  'user-ayesha-malik': 3,
  'user-bilal-raza': 4,
  'user-zainab-tariq': 5,
  'mock-user-nain123': 6,
};

function readRankingsMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(RANKINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SEED_RANKINGS, ...(JSON.parse(raw) as Record<string, number>) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SEED_RANKINGS };
}

function writeRankingsMap(map: Record<string, number>): void {
  try {
    localStorage.setItem(RANKINGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export const getNextUserRank = async (): Promise<number> => {
  try {
    const current = Number(localStorage.getItem(COUNTER_STORAGE_KEY) || '6');
    const next = (Number.isFinite(current) ? current : 6) + 1;
    localStorage.setItem(COUNTER_STORAGE_KEY, String(next));
    return next;
  } catch {
    return 7;
  }
};

export const createUserRanking = async (
  userId: string,
  rank: number,
  _email: string,
  _name: string
): Promise<void> => {
  const map = readRankingsMap();
  map[userId] = rank;
  writeRankingsMap(map);
};

export const getUserRank = async (userId: string): Promise<number | null> => {
  const map = readRankingsMap();
  return typeof map[userId] === 'number' ? map[userId] : null;
};

export const getAllUserRankingsMap = async (): Promise<Record<string, number>> => {
  return readRankingsMap();
};

export const getTotalUserCount = async (): Promise<number> => {
  return Object.keys(readRankingsMap()).length;
};
