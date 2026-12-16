import { createContext, useContext } from 'react';
import type { LoginRequest, Role, User } from '@/api/types';

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  mustChangePasswordPending: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
