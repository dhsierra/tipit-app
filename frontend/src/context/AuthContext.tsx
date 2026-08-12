import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { api, getToken, setToken } from '../api/client';
import type { AuthResponse, User, UserRole } from '../types';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (data: {
    email: string;
    password: string;
    full_name: string;
    role: UserRole;
  }) => Promise<User>;
  signInSSO: (
    provider: 'google' | 'apple' | 'x',
    role: UserRole,
    fullName: string,
  ) => Promise<User>;
  refreshUser: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<User>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function persistSession(res: AuthResponse): Promise<User> {
  await setToken(res.access_token);
  return res.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (token) {
          const me = await api.me();
          setUser(me);
        }
      } catch {
        await setToken(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async signIn(email, password) {
        const res = await api.login(email, password);
        const next = await persistSession(res);
        setUser(next);
        return next;
      },
      async signUp(data) {
        const res = await api.register({
          email: data.email,
          password: data.password,
          full_name: data.full_name,
          role: data.role === 'owner' ? 'owner' : 'tipper',
        });
        const next = await persistSession(res);
        setUser(next);
        return next;
      },
      async signInSSO(provider, role, fullName) {
        const email = `${provider}.${role}@tipit.demo`;
        const res = await api.sso({
          email,
          full_name: fullName,
          role: role === 'owner' ? 'owner' : 'tipper',
          auth_provider: provider,
        });
        const next = await persistSession(res);
        setUser(next);
        return next;
      },
      async refreshUser() {
        const me = await api.me();
        setUser(me);
      },
      async updateUser(patch) {
        const me = await api.updateOnboarding(patch);
        setUser(me);
        return me;
      },
      async signOut() {
        await setToken(null);
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
