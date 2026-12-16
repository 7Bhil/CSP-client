import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, getAuthToken, setAuthToken } from '@/api/client';
import { resetMockStore } from '@/api/mockEngine';
import { api } from '@/api/services';
import { App } from '@/App';
import { AuthProvider } from '@/contexts/AuthContext';

function renderAt(initialRoute: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ProtectedRoute & AuthContext (#9)', () => {
  beforeEach(() => {
    resetMockStore();
    setAuthToken(null);
  });

  it('redirige un utilisateur non authentifié vers /connexion', async () => {
    renderAt('/parent');
    await waitFor(() => {
      expect(screen.getByText('Connexion au portail')).toBeInTheDocument();
    });
  });

  it('redirige un utilisateur must_change_password=true vers /changer-mot-de-passe', async () => {
    const res = await api.login({ login: '+22901000006', password: 'password' });
    setAuthToken(res.token);

    renderAt('/parent');
    await waitFor(() => {
      expect(screen.getByText('Changement de mot de passe requis')).toBeInTheDocument();
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirige un parent qui tente d’accéder à /admin vers son espace parent', async () => {
    const res = await api.login({ login: '+22901000005', password: 'password' });
    setAuthToken(res.token);

    renderAt('/admin');
    await waitFor(() => {
      expect(screen.getByText('Suivi de vos enfants')).toBeInTheDocument();
    });
  });

  it('préserve le jeton et reste sur /changer-mot-de-passe après rechargement si /auth/me renvoie MUST_CHANGE_PASSWORD', async () => {
    setAuthToken('mock-token-must-change');
    vi.spyOn(api, 'me').mockRejectedValueOnce(
      new ApiClientError(
        403,
        'FORBIDDEN',
        'Vous devez modifier votre mot de passe avant de continuer.',
        { reason: 'MUST_CHANGE_PASSWORD' },
      ),
    );

    renderAt('/changer-mot-de-passe');
    await waitFor(() => {
      expect(screen.getByText('Changement de mot de passe requis')).toBeInTheDocument();
    });
    expect(getAuthToken()).toBe('mock-token-must-change');
  });

  it('redirige vers /changer-mot-de-passe (et non /connexion) après rechargement d’une page protégée si /auth/me renvoie MUST_CHANGE_PASSWORD', async () => {
    setAuthToken('mock-token-must-change-reload');
    vi.spyOn(api, 'me').mockRejectedValueOnce(
      new ApiClientError(
        403,
        'FORBIDDEN',
        'Vous devez modifier votre mot de passe avant de continuer.',
        { reason: 'MUST_CHANGE_PASSWORD' },
      ),
    );

    renderAt('/parent');
    await waitFor(() => {
      expect(screen.getByText('Changement de mot de passe requis')).toBeInTheDocument();
    });
    expect(screen.queryByText('Connexion au portail')).not.toBeInTheDocument();
    expect(getAuthToken()).toBe('mock-token-must-change-reload');
  });

  it('efface le jeton et affiche un message clair en cas de compte suspendu au rafraîchissement', async () => {
    setAuthToken('mock-token-suspended');
    vi.spyOn(api, 'me').mockRejectedValueOnce(
      new ApiClientError(403, 'ACCOUNT_SUSPENDED', 'Votre compte est suspendu.'),
    );

    renderAt('/parent');
    await waitFor(() => {
      expect(screen.getByText('Connexion au portail')).toBeInTheDocument();
    });
    expect(getAuthToken()).toBeNull();
    expect(screen.getByText(/compte est suspendu/i)).toBeInTheDocument();
  });
});
