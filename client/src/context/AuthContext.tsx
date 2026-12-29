import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api';
import { User } from '../types';
import { useTheme } from './ThemeContext';
import { KeyboardLayoutId } from '../lib/layouts';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { email: string; username: string; fullName: string; password: string }) => Promise<{ user: User; verificationPreviewUrl?: string; message?: string }>;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateLocalUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setKeyboardLayout, setSoundEnabled, setTypingTheme, setAccessibility } = useTheme();

  const applyPreferences = useCallback(
    (u: User) => {
      if (u.keyboardLayout) setKeyboardLayout(u.keyboardLayout as KeyboardLayoutId);
      setSoundEnabled(u.soundEnabled);
      if (u.typingTheme) setTypingTheme(u.typingTheme);
      if (u.accessibility) setAccessibility(u.accessibility);
    },
    [setKeyboardLayout, setSoundEnabled, setTypingTheme, setAccessibility],
  );

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api<{ user: User }>('/auth/me');
      setUser(data.user);
      applyPreferences(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyPreferences]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    applyPreferences(data.user);
    return data.user;
  };

  const register = async (payload: { email: string; username: string; fullName: string; password: string }) => {
    const data = await api<{ token: string; user: User; verificationPreviewUrl?: string; message?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    applyPreferences(data.user);
    return { user: data.user, verificationPreviewUrl: data.verificationPreviewUrl, message: data.message };
  };

  const loginWithGoogle = async (credential: string) => {
    const data = await api<{ token: string; user: User }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    applyPreferences(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser,
        updateLocalUser: (u) => {
          setUser(u);
          applyPreferences(u);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
