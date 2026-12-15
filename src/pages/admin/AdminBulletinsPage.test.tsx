import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { setAuthToken } from '@/api/client';
import { resetMockStore } from '@/api/mockEngine';
import { api } from '@/api/services';
import { AdminBulletinsPage } from './AdminBulletinsPage';

describe('AdminBulletinsPage', () => {
  beforeEach(async () => {
    resetMockStore();
    setAuthToken(null);
    const loginRes = await api.login({ login: 'KOUASSI', password: 'password' });
    setAuthToken(loginRes.token);
  });

  it('affiche les statistiques de classe, le rang et l’aperçu A4 des bulletins', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminBulletinsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Bulletins scolaires \(Administration\)/i)).toBeInTheDocument();
    expect(await screen.findByText(/Effectif classé/i)).toBeInTheDocument();
    expect((await screen.findAllByText(/Moyenne de classe/i)).length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText(/Aperçu du bulletin officiel A4/i)).toBeInTheDocument();
  });
});
