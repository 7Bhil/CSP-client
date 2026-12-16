import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiClientError, getAuthToken, setAuthToken } from '@/api/client';
import {
  isAccountSuspendedError,
  isMustChangePasswordError,
  setAuthNotice,
} from '@/api/errorMessages';
import { api } from '@/api/services';
import type { LoginRequest, User } from '@/api/types';
import { purgePwaCache } from '@/lib/utils';
import { AuthContext, type AuthContextValue } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [mustChangePasswordPending, setMustChangePasswordPending] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  const handleMeError = useCallback((err: unknown) => {
    if (isMustChangePasswordError(err)) {
      // Préserver la session et activer le mode changement de mot de passe obligatoire même après rechargement (user === null)
      setMustChangePasswordPending(true);
      setUser((prev) => (prev ? { ...prev, must_change_password: true } : prev));
      return;
    }

    if (isAccountSuspendedError(err)) {
      setAuthNotice(
        'Votre compte est suspendu. Veuillez contacter le secrétariat du Complexe Scolaire Protestant.',
      );
      setAuthToken(null);
      setUser(null);
      setMustChangePasswordPending(false);
      return;
    }

    if (err instanceof ApiClientError && (err.status === 401 || err.code === 'UNAUTHENTICATED')) {
      setAuthToken(null);
      setUser(null);
      setMustChangePasswordPending(false);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setMustChangePasswordPending(false);
      setIsLoading(false);
      return null;
    }
    try {
      const me = await api.me();
      setUser(me);
      setMustChangePasswordPending(Boolean(me.must_change_password));
      return me;
    } catch (err) {
      handleMeError(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [handleMeError]);

  useEffect(() => {
    if (!getAuthToken()) return;
    let active = true;
    api
      .me()
      .then((me) => {
        if (active) {
          setUser(me);
          setMustChangePasswordPending(Boolean(me.must_change_password));
        }
      })
      .catch((err) => {
        if (active) {
          handleMeError(err);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [handleMeError]);

  useEffect(() => {
    const handleAuthEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string }>).detail;
      if (!detail?.type) return;

      if (detail.type === 'must_change_password') {
        setMustChangePasswordPending(true);
        setUser((prev) => (prev ? { ...prev, must_change_password: true } : prev));
        return;
      }

      if (detail.type === 'suspended') {
        setAuthNotice(
          'Votre compte a été suspendu. Veuillez contacter le secrétariat du Complexe Scolaire Protestant.',
        );
        setAuthToken(null);
        setUser(null);
        setMustChangePasswordPending(false);
        queryClient.clear();
        return;
      }

      if (detail.type === 'unauthenticated') {
        setAuthNotice('Votre session a expiré. Veuillez vous reconnecter.');
        setAuthToken(null);
        setUser(null);
        setMustChangePasswordPending(false);
        queryClient.clear();
      }
    };

    window.addEventListener('csp:auth-event', handleAuthEvent);
    return () => window.removeEventListener('csp:auth-event', handleAuthEvent);
  }, [queryClient]);

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    const res = await api.login(payload);
    setAuthToken(res.token);
    setUser(res.user);
    setMustChangePasswordPending(Boolean(res.user.must_change_password));
    return res.user;
  }, []);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setMustChangePasswordPending(false);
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
    () => ({ user, isLoading, mustChangePasswordPending, login, logout, logoutAll, refreshUser }),
    [user, isLoading, mustChangePasswordPending, login, logout, logoutAll, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
