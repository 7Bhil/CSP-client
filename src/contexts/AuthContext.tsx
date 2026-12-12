import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getAuthToken, setAuthToken } from '@/api/client';
import { api } from '@/api/services';
import type { LoginRequest, Role, User } from '@/api/types';
import { purgePwaCache } from '@/lib/utils';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomeRouteForRole(role: Role): string {
  switch (role) {
    case 'parent':
      return '/parent';
    case 'teacher':
      return '/enseignant';
    case 'admin':
      return '/admin';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }
    try {
      const me = await api.me();
      setUser(me);
      return me;
    } catch {
      setAuthToken(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return;
    let active = true;
    api
      .me()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          setAuthToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    const res = await api.login(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    queryClient.clear();
    await purgePwaCache();
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Déconnexion locale garantie même hors ligne
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await api.logoutAll();
    } catch {
      // Déconnexion locale garantie
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, logout, logoutAll, refreshUser }),
    [user, isLoading, login, logout, logoutAll, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
