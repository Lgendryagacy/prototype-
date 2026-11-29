import { LoginData, SignupData, AuthResponse, User } from '../types/user';

export const MOCK_NAIN_USER: User = {
  uid: 'mock-user-nain123',
  email: 'nain123@gmail.com',
  displayName: 'Nain',
  name: 'Nain',
  role: 'user',
  emailVerified: true,
  createdAt: new Date(),
  lastLoginAt: new Date(),
};

type AuthCallback = (user: User | null) => void;
let authListeners: AuthCallback[] = [];

const notifyAuthListeners = (user: User | null) => {
  authListeners.forEach((callback) => {
    try {
      callback(user);
    } catch (e) {
      console.error('Error in auth listener callback:', e);
    }
  });
};

export const getCurrentUser = (): User | null => {
  try {
    const stored = localStorage.getItem('fogsly_current_user');
    if (stored) {
      return JSON.parse(stored) as User;
    }
  } catch (e) {
    console.error('Error parsing current user from localStorage:', e);
  }
  return null;
};

export const onAuthStateChange = (callback: AuthCallback) => {
  authListeners.push(callback);

  const currentUser = getCurrentUser();
  setTimeout(() => {
    callback(currentUser);
  }, 0);

  return () => {
    authListeners = authListeners.filter((cb) => cb !== callback);
  };
};

export const signUp = async (signupData: SignupData): Promise<AuthResponse> => {
  const { email, name } = signupData;
  const cleanEmail = (email || '').trim().toLowerCase();

  const user: User = {
    uid: `user-${Date.now()}`,
    email: cleanEmail.includes('@') ? cleanEmail : `${cleanEmail}@gmail.com`,
    displayName: name || 'New User',
    name: name || 'New User',
    role: 'user',
    emailVerified: true,
    createdAt: new Date(),
    lastLoginAt: new Date(),
  };

  localStorage.setItem('fogsly_current_user', JSON.stringify(user));
  notifyAuthListeners(user);

  return {
    success: true,
    user,
  };
};

export const signIn = async (loginData: LoginData): Promise<AuthResponse> => {
  const { email } = loginData;
  const inputIdentifier = (email || '').trim().toLowerCase();
  const isNain = inputIdentifier === 'nain123' || inputIdentifier === 'nain123@gmail.com';
  const isAdminEmail =
    inputIdentifier === 'hafinain69@gmail.com' || inputIdentifier === 'crypticalmail@gmail.com';

  const user: User = isNain
    ? MOCK_NAIN_USER
    : {
        uid: `user-${inputIdentifier.replace(/[^a-z0-9]/g, '_') || Date.now()}`,
        email: inputIdentifier.includes('@') ? inputIdentifier : `${inputIdentifier}@gmail.com`,
        displayName: inputIdentifier.split('@')[0] || 'Member',
        name: inputIdentifier.split('@')[0] || 'Member',
        role: isAdminEmail ? 'admin' : 'user',
        isAdmin: isAdminEmail,
        emailVerified: true,
        createdAt: new Date(),
        lastLoginAt: new Date(),
      };

  localStorage.setItem('fogsly_current_user', JSON.stringify(user));
  notifyAuthListeners(user);

  return {
    success: true,
    user,
  };
};

export const signOutUser = async (): Promise<void> => {
  localStorage.removeItem('fogsly_current_user');
  notifyAuthListeners(null);
};

export const sendPasswordReset = async (_email: string): Promise<AuthResponse> => {
  return {
    success: true,
    message: 'Password reset link prepared for your local session.',
  };
};

export const verifyPasswordResetToken = async (_code: string): Promise<AuthResponse> => {
  return {
    success: true,
    email: 'nain123@gmail.com',
    message: 'Reset code verified successfully',
  };
};

export const signInWithGoogle = async (): Promise<AuthResponse & { isNewUser?: boolean }> => {
  const user: User = MOCK_NAIN_USER;
  localStorage.setItem('fogsly_current_user', JSON.stringify(user));
  notifyAuthListeners(user);

  return {
    success: true,
    user,
    isNewUser: false,
  };
};

export const resetPassword = async (_code: string, _newPassword: string): Promise<AuthResponse> => {
  return {
    success: true,
    message: 'Password updated successfully.',
  };
};
