import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { setAuthToken } from '@/api/client';
import { resetMockStore } from '@/api/mockEngine';
import { api } from '@/api/services';
import { AdminGradesReviewPage } from './AdminGradesReviewPage';

describe('AdminGradesReviewPage — contrôle, confirmation avec modale et réouverture', () => {
  beforeEach(async () => {
    resetMockStore();
    setAuthToken(null);
    const res = await api.login({ login: 'admin@csp.bj', password: 'password' });
    setAuthToken(res.token);
  });

  it('ouvre la modale de confirmation puis publie les notes aux parents', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/admin/controle-notes/403']}>
          <Routes>
            <Route path="/admin/controle-notes/:id" element={<AdminGradesReviewPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const publishBtn = await screen.findByRole('button', {
      name: /Confirmer et publier aux parents/i,
    });
    fireEvent.click(publishBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Confirmer et publier aux parents ?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmer la publication' }));

    await waitFor(() => {
      expect(
        screen.getByText('Évaluation confirmée. Les parents concernés ont été notifiés.'),
      ).toBeInTheDocument();
    });
  });
});
