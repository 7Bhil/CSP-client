import { beforeEach, describe, expect, it } from 'vitest';
import { ApiClientError, setAuthToken } from './client';
import { resetMockStore } from './mockEngine';
import { api } from './services';

describe('API Mock Engine — règles métier et sécurité', () => {
  beforeEach(() => {
    resetMockStore();
    setAuthToken(null);
  });

  it('bloque un compte avec must_change_password=true sur les endpoints métier', async () => {
    const loginRes = await api.login({ login: '+22901000006', password: 'password' });
    setAuthToken(loginRes.token);
    expect(loginRes.user.must_change_password).toBe(true);

    await expect(api.getMyChildren()).rejects.toMatchObject({
      status: 403,
      code: 'MUST_CHANGE_PASSWORD',
    });
  });

  it('protège contre IDOR : un parent ne peut pas lire les notes d’un enfant qui n’est pas le sien (404)', async () => {
    const loginRes = await api.login({ login: '+22901000005', password: 'password' });
    setAuthToken(loginRes.token);

    // 101 appartient à Marthe SOSSOU
    const own = await api.getChildGrades(101);
    expect(own.student.id).toBe(101);

    // 103 appartient à Éric AGBO -> doit renvoyer 404 NOT_FOUND
    await expect(api.getChildGrades(103)).rejects.toBeInstanceOf(ApiClientError);
    await expect(api.getChildGrades(103)).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('permet à un enseignant de saisir des notes décimales et refuse une note hors pas 0,25', async () => {
    const loginRes = await api.login({ login: 'prof@csp.bj', password: 'password' });
    setAuthToken(loginRes.token);

    const detail = await api.getAssessment(405);
    const saved = await api.saveGrades(405, {
      version: detail.version,
      grades: [{ enrollment_id: 305, value: 15.75, is_absent: false, comment: 'Bon travail' }],
    });
    expect(saved.rows[0]?.grade?.value).toBe(15.75);

    await expect(
      api.saveGrades(405, {
        version: saved.version,
        grades: [{ enrollment_id: 305, value: 15.33, is_absent: false }],
      }),
    ).rejects.toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
  });
});
