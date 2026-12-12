import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { setAuthToken } from '@/api/client';
import { resetMockStore } from '@/api/mockEngine';
import { api } from '@/api/services';
import { ParentGradesPage } from './ParentGradesPage';

describe('ParentGradesPage — affichage des notes confirmées', () => {
  beforeEach(async () => {
    resetMockStore();
    setAuthToken(null);
    const res = await api.login({ login: '+22901000005', password: 'password' });
    setAuthToken(res.token);
  });

  it('affiche les matières et notes décimales confirmées de l’enfant', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/parent/notes?student=101']}>
          <ParentGradesPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Notes par trimestre et matière')).toBeInTheDocument();
      expect(screen.getByText('Mathématiques')).toBeInTheDocument();
      expect(screen.getAllByText(/15,75/).length).toBeGreaterThan(0);
    });
  });
});
