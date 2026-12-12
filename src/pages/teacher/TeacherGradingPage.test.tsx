import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { setAuthToken } from '@/api/client';
import { resetMockStore } from '@/api/mockEngine';
import { api } from '@/api/services';
import { TeacherGradingPage } from './TeacherGradingPage';

describe('TeacherGradingPage — saisie décimale, dirty guard et modale de suppression (#5, #9, #10)', () => {
  beforeEach(async () => {
    resetMockStore();
    setAuthToken(null);
    const res = await api.login({ login: 'prof@csp.bj', password: 'password' });
    setAuthToken(res.token);
  });

  it('valide les bornes décimales, enregistre le brouillon et demande confirmation avant suppression', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/enseignant/saisie/405']}>
          <Routes>
            <Route path="/enseignant/saisie/:id" element={<TeacherGradingPage />} />
            <Route path="/enseignant/saisie" element={<div>Liste évaluations</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const gradeInput = await screen.findByLabelText(/Note de Prisca ZINSOU/i);

    // Note hors bornes -> message d'erreur + bouton Enregistrer désactivé
    fireEvent.change(gradeInput, { target: { value: '21' } });
    expect(screen.getAllByText(/comprise entre 0 et 20/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Enregistrer/i })).toBeDisabled();

    // Note décimale valide -> badge non enregistré puis sauvegarde
    fireEvent.change(gradeInput, { target: { value: '16,5' } });
    expect(screen.getByText('Modifications non enregistrées')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/i }));

    await waitFor(() => {
      expect(screen.getByText('Notes enregistrées en brouillon.')).toBeInTheDocument();
    });

    // Clic sur supprimer -> modale de confirmation obligatoire (#10)
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer le brouillon' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Supprimer cette évaluation ?')).toBeInTheDocument();
  });
});
