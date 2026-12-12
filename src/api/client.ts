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

const TOKEN_STORAGE_KEY = 'csp_auth_token';

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Stockage indisponible (navigation privée stricte)
  }
}

export const USE_MOCKS = (import.meta.env.VITE_USE_MOCKS ?? 'true') !== 'false';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '');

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
    throw new ApiClientError(
      response.status,
      err?.error?.code ?? 'SERVER_ERROR',
      err?.error?.message ?? 'Une erreur est survenue.',
      err?.error?.details ?? null,
      retryAfter,
    );
  }

  return payload as T;
}
