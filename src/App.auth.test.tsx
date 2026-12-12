import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { setAuthToken } from '@/api/client';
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

  it('redirige un parent qui tente d’accéder à /admin vers son espace parent', async () => {
    const res = await api.login({ login: '+22901000005', password: 'password' });
    setAuthToken(res.token);

    renderAt('/admin');
    await waitFor(() => {
      expect(screen.getByText('Suivi de vos enfants')).toBeInTheDocument();
    });
  });
});
