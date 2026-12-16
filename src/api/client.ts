import type { ApiErrorPayload, ErrorCode } from './types';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: Record<string, unknown> | null;
  public readonly retryAfter?: number;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown> | null,
    retryAfter?: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

/**
 * Stockage du jeton d'authentification Sanctum.
 *
 * NOTE SÉCURITÉ (#7) :
 * - En mode API Bearer actuel (spécification v1.2, `supports_credentials => false`),
 *   le jeton Sanctum est stocké en `localStorage` (expiration 7 jours, révoqué à la déconnexion
 *   et sur changement/réinitialisation de mot de passe).
 * - Pour réduire l'exposition en cas de XSS lors du passage en production avec le vrai backend,
 *   la migration cible consiste à basculer vers un cookie `httpOnly; Secure; SameSite=Lax`
 *   émis par Laravel Sanctum (mode SPA stateful avec `credentials: 'include'`) et à supprimer
 *   la lecture/écriture du jeton côté JavaScript.
 */
const TOKEN_STORAGE_KEY = 'csp_auth_token';
let memoryToken: string | null = null;

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const storage = window.localStorage;
    if (
      storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function' &&
      typeof storage.removeItem === 'function'
    ) {
      return storage;
    }
    return null;
  } catch {
    return null;
  }
}

export function getAuthToken(): string | null {
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      return storage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}

export function setAuthToken(token: string | null): void {
  memoryToken = token;
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    if (token) {
      storage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      storage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Stockage indisponible (navigation privée stricte) — fallback mémoire actif
  }
}

const rawUseMocks = import.meta.env.VITE_USE_MOCKS;
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

/**
 * Sécurité prod (#6) :
 * - En développement/test : mocks actifs par défaut tant que `VITE_USE_MOCKS !== 'false'`.
 * - En production (`import.meta.env.PROD`) : mocks DÉSACTIVÉS par défaut ; ils ne s'activent
 *   que si `VITE_USE_MOCKS === 'true'` est explicitement posé.
 */
export const USE_MOCKS = import.meta.env.PROD
  ? rawUseMocks === 'true'
  : (rawUseMocks ?? 'true') !== 'false';

if (import.meta.env.PROD && !USE_MOCKS && !rawApiBaseUrl) {
  throw new Error(
    '[CSP] Configuration invalide : VITE_API_BASE_URL doit être défini en production lorsque VITE_USE_MOCKS est désactivé.',
  );
}

export const API_BASE_URL = (rawApiBaseUrl ?? 'http://localhost:8000/api/v1').replace(/\/$/, '');

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  isFormData?: boolean;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
  }
  const qs = params.toString();
  return `${API_BASE_URL}${normalizedPath}${qs ? `?${qs}` : ''}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';

  if (USE_MOCKS) {
    const { handleMockRequest } = await import('./mockEngine');
    return handleMockRequest<T>(method, path, options);
  }

  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': 'fr',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    if (options.isFormData && options.body instanceof FormData) {
      body = options.body;
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body,
    });
  } catch {
    throw new ApiClientError(
      0,
      'SERVER_ERROR',
      'Connexion au serveur impossible. Vérifiez votre réseau et réessayez.',
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as unknown) : null;

  if (!response.ok) {
    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
    const err = payload as ApiErrorPayload | null;
    const errorCode = err?.error?.code ?? 'SERVER_ERROR';
    const errorDetails = err?.error?.details ?? null;
    const apiErr = new ApiClientError(
      response.status,
      errorCode,
      err?.error?.message ?? 'Une erreur est survenue.',
      errorDetails,
      retryAfter,
    );

    const isAuthRoute = path.startsWith('/auth/login') || path.startsWith('/auth/logout');
    if (token && !isAuthRoute && typeof window !== 'undefined') {
      if (errorCode === 'ACCOUNT_SUSPENDED') {
        window.dispatchEvent(new CustomEvent('csp:auth-event', { detail: { type: 'suspended' } }));
      } else if (
        errorCode === 'MUST_CHANGE_PASSWORD' ||
        (response.status === 403 &&
          errorCode === 'FORBIDDEN' &&
          errorDetails?.reason === 'MUST_CHANGE_PASSWORD')
      ) {
        window.dispatchEvent(
          new CustomEvent('csp:auth-event', { detail: { type: 'must_change_password' } }),
        );
      } else if (response.status === 401 && errorCode === 'UNAUTHENTICATED') {
        window.dispatchEvent(
          new CustomEvent('csp:auth-event', { detail: { type: 'unauthenticated' } }),
        );
      }
    }

    throw apiErr;
  }

  return payload as T;
}
