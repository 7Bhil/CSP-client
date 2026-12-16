import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

  afterEach(() => {
    vi.restoreAllMocks();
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

  it('conserve toute la classe lors de l’export complet même avec un filtre nom et synchronise l’impression via rAF', async () => {
    const classrooms = await api.getClassrooms({ per_page: 50 });
    const firstClassroomId = classrooms.data[0]!.id;
    await api.createStudent({
      first_name: 'Mireille',
      last_name: 'ZINSOU',
      birth_date: '2014-06-15',
      sex: 'F',
      classroom_id: firstClassroomId,
    });

    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(0);
        return 1;
      });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminBulletinsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await screen.findByText(/Aperçu du bulletin officiel A4/i);

    const exportBtn = screen.getByRole('button', { name: /Exporter la classe/i });
    const initialCountMatch = exportBtn.textContent?.match(/\((\d+)\)/);
    const totalCount = Number(initialCountMatch?.[1] ?? 0);
    expect(totalCount).toBeGreaterThan(1);

    // Appliquer un filtre sur un nom de famille précis (ne laisse que ZINSOU à l'écran)
    const searchInput = screen.getByLabelText(/Rechercher par nom de famille/i);
    fireEvent.change(searchInput, { target: { value: 'ZINSOU' } });

    // Le bouton d'export classe complète conserve le total complet
    expect(
      screen.getByRole('button', { name: new RegExp(`Exporter la classe \\(${totalCount}\\)`) }),
    ).toBeInTheDocument();

    // Lancer l'export classe entière
    fireEvent.click(exportBtn);
    await waitFor(() => {
      expect(printSpy).toHaveBeenCalledTimes(1);
    });
    expect(rafSpy).toHaveBeenCalled();

    const printArea = screen.getByTestId('admin-bulletins-print-area');
    expect(within(printArea).getAllByRole('article')).toHaveLength(totalCount);

    // Lancer un export individuel PDF
    const singlePdfButtons = screen.getAllByRole('button', { name: /^PDF$/i });
    fireEvent.click(singlePdfButtons[0]!);
    await waitFor(() => {
      expect(printSpy).toHaveBeenCalledTimes(2);
    });
    expect(within(printArea).getAllByRole('article')).toHaveLength(1);
  });
});
