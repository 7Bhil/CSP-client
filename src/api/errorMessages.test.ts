import { describe, expect, it } from 'vitest';
import { ApiClientError } from './client';
import {
  formatApiError,
  isAccountSuspendedError,
  isEndpointUnavailableError,
  isMustChangePasswordError,
} from './errorMessages';

describe('errorMessages (#14 & #15)', () => {
  it('détecte MUST_CHANGE_PASSWORD renvoyé par le middleware Laravel (403 FORBIDDEN + details.reason)', () => {
    const err = new ApiClientError(
      403,
      'FORBIDDEN',
      'Vous devez modifier votre mot de passe avant de continuer.',
      { reason: 'MUST_CHANGE_PASSWORD' },
    );

    expect(isMustChangePasswordError(err)).toBe(true);
    expect(formatApiError(err)).toMatch(/modifier votre mot de passe temporaire/i);
  });

  it('formate clairement ACCOUNT_SUSPENDED, INVALID_CREDENTIALS et TOO_MANY_REQUESTS avec Retry-After', () => {
    const suspended = new ApiClientError(403, 'ACCOUNT_SUSPENDED', 'Votre compte est suspendu.');
    expect(isAccountSuspendedError(suspended)).toBe(true);
    expect(formatApiError(suspended)).toMatch(/secrétariat/i);

    const invalid = new ApiClientError(401, 'INVALID_CREDENTIALS', 'Identifiants invalides.');
    expect(formatApiError(invalid)).toMatch(/incorrect/i);

    const throttled = new ApiClientError(429, 'TOO_MANY_REQUESTS', 'Trop de requêtes.', null, 45);
    expect(formatApiError(throttled)).toContain('45 secondes');

    const throttledNoHeader = new ApiClientError(429, 'TOO_MANY_REQUESTS', 'Trop de requêtes.');
    expect(formatApiError(throttledNoHeader)).toMatch(/patienter/i);
  });

  it('extrait les messages détaillés de VALIDATION_ERROR (422 mot de passe actuel / HIBP)', () => {
    const err = new ApiClientError(422, 'VALIDATION_ERROR', 'Les données fournies sont invalides.', {
      current_password: ['Le mot de passe actuel est incorrect.'],
      new_password: ['Ce mot de passe est apparu dans une fuite de données.'],
    });

    const formatted = formatApiError(err);
    expect(formatted).toContain('Le mot de passe actuel est incorrect.');
    expect(formatted).toContain('fuite de données');
  });

  it('détecte un module indisponible côté serveur (404 / 501)', () => {
    expect(isEndpointUnavailableError(new ApiClientError(404, 'NOT_FOUND', 'Introuvable'))).toBe(
      true,
    );
    expect(isEndpointUnavailableError(new ApiClientError(500, 'SERVER_ERROR', 'Erreur'))).toBe(
      false,
    );
  });
});
