import { UserData, UserProfile } from '../types/user';

const USERS_STORAGE_KEY = 'fogsly_local_users_v1';
const PROFILES_STORAGE_KEY = 'fogsly_local_profiles_v1';

function readMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, map: Record<string, T>): void {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // quota fallback
  }
}

export const getUserData = async (uid: string): Promise<UserData | null> => {
  const users = readMap<UserData>(USERS_STORAGE_KEY);
  if (users[uid]) {
    return {
      ...users[uid],
      createdAt: new Date(users[uid].createdAt),
      updatedAt: new Date(users[uid].updatedAt),
    };
  }

  let currentEmail = 'nain123@gmail.com';
  let currentName = 'Nain';
  let role: 'user' | 'admin' = 'user';
  try {
    const storedUser = localStorage.getItem('fogsly_current_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      if (parsed?.uid === uid) {
        currentEmail = parsed.email || currentEmail;
        currentName = parsed.displayName || parsed.name || currentName;
        if (
          parsed.role === 'admin' ||
          currentEmail === 'hafinain69@gmail.com' ||
          currentEmail === 'crypticalmail@gmail.com'
        ) {
          role = 'admin';
        }
      }
    }
  } catch {
    // ignore
  }

  return {
    uid: uid || 'mock-user-nain123',
    email: currentEmail,
    name: currentName,
    displayName: currentName,
    status: 'active',
    role,
    rank: 1,
    fogCoins: 1500,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};

export const createUserData = async (
  userData: Omit<UserData, 'createdAt' | 'updatedAt'>
): Promise<void> => {
  const users = readMap<UserData>(USERS_STORAGE_KEY);
  const now = new Date();
  users[userData.uid] = {
    ...userData,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
  writeMap(USERS_STORAGE_KEY, users);
};

export const updateUserData = async (
  uid: string,
  updates: Partial<Omit<UserData, 'uid' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  const users = readMap<UserData>(USERS_STORAGE_KEY);
  const existing = users[uid] || (await getUserData(uid));
  if (!existing) return;
  users[uid] = {
    ...existing,
    ...updates,
    updatedAt: new Date(),
  };
  writeMap(USERS_STORAGE_KEY, users);
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const profiles = readMap<UserProfile>(PROFILES_STORAGE_KEY);
  if (profiles[userId]) {
    return {
      ...profiles[userId],
      createdAt: new Date(profiles[userId].createdAt),
      updatedAt: new Date(profiles[userId].updatedAt),
    };
  }

  return {
    uid: userId || 'mock-user-nain123',
    name: 'Nain',
    email: 'nain123@gmail.com',
    role: 'Full Stack Developer',
    bio: 'Software engineer & tech enthusiast on Fogsly platform.',
    country: 'Pakistan',
    city: 'Lahore',
    location: 'Lahore, Pakistan',
    phone: '+92 300 1234567',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js'],
    rank: 1,
    fogCoins: 1500,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};

export const updateUserProfile = async (
  userId: string,
  updates: Partial<Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  const profiles = readMap<UserProfile>(PROFILES_STORAGE_KEY);
  const existing = profiles[userId] || (await getUserProfile(userId));
  if (!existing) return;
  profiles[userId] = {
    ...existing,
    ...updates,
    updatedAt: new Date(),
  };
  writeMap(PROFILES_STORAGE_KEY, profiles);
};
