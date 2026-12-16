import { ApiClientError } from './client';

const AUTH_NOTICE_KEY = 'csp_auth_notice';

export function setAuthNotice(message: string | null): void {
  try {
    if (message) {
      window.sessionStorage.setItem(AUTH_NOTICE_KEY, message);
    } else {
      window.sessionStorage.removeItem(AUTH_NOTICE_KEY);
    }
  } catch {
    // sessionStorage indisponible
  }
}

export function consumeAuthNotice(): string | null {
  try {
    const msg = window.sessionStorage.getItem(AUTH_NOTICE_KEY);
    if (msg) {
      window.sessionStorage.removeItem(AUTH_NOTICE_KEY);
    }
    return msg;
  } catch {
    return null;
  }
}

export function isMustChangePasswordError(err: unknown): boolean {
  if (!(err instanceof ApiClientError)) return false;
  if (err.code === 'MUST_CHANGE_PASSWORD') return true;
  if (err.status === 403 && err.code === 'FORBIDDEN' && err.details) {
    return err.details.reason === 'MUST_CHANGE_PASSWORD';
  }
  return false;
}

export function isAccountSuspendedError(err: unknown): boolean {
  return err instanceof ApiClientError && err.code === 'ACCOUNT_SUSPENDED';
}

export function isEndpointUnavailableError(err: unknown): boolean {
  return err instanceof ApiClientError && (err.status === 404 || err.status === 501);
}

function extractValidationDetails(details: Record<string, unknown> | null | undefined): string[] {
  if (!details) return [];
  const messages: string[] = [];
  for (const value of Object.values(details)) {
    if (typeof value === 'string' && value.trim()) {
      messages.push(value.trim());
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string' && item.trim()) {
          messages.push(item.trim());
        }
      }
    }
  }
  return messages;
}

export function formatApiError(
  err: unknown,
  fallback = 'Une erreur inattendue est survenue. Veuillez réessayer.',
): string {
  if (!(err instanceof ApiClientError)) {
    return fallback;
  }

  if (err.code === 'TOO_MANY_REQUESTS') {
    if (err.retryAfter && Number.isFinite(err.retryAfter) && err.retryAfter > 0) {
      return `Trop de tentatives. Veuillez réessayer dans ${Math.ceil(err.retryAfter)} secondes.`;
    }
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.';
  }

  if (err.code === 'ACCOUNT_SUSPENDED') {
    return 'Votre compte est suspendu. Veuillez contacter le secrétariat du Complexe Scolaire Protestant.';
  }

  if (err.code === 'INVALID_CREDENTIALS') {
    return 'Identifiant ou mot de passe incorrect. Vérifiez vos informations et réessayez.';
  }

  if (isMustChangePasswordError(err)) {
    return 'Vous devez modifier votre mot de passe temporaire avant d’accéder au portail.';
  }

  if (err.code === 'UNAUTHENTICATED') {
    return 'Votre session a expiré. Veuillez vous reconnecter.';
  }

  if (err.code === 'VALIDATION_ERROR') {
    const fieldMessages = extractValidationDetails(err.details);
    if (fieldMessages.length > 0) {
      return fieldMessages.join(' ');
    }
  }

  return err.message || fallback;
}
