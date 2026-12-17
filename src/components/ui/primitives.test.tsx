import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button, Modal } from './primitives';
import { InlineAlert } from './states';
import { ComingSoonPage } from '@/pages/common/ComingSoonPage';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Ouvrir modale</Button>
      <Modal
        open={open}
        title="Confirmation"
        description="Action irréversible"
        onClose={() => setOpen(false)}
      >
        <Button onClick={() => setOpen(false)}>Valider</Button>
      </Modal>
    </div>
  );
}

describe('Modal accessible (#4)', () => {
  it('se ferme avec Échap et restaure le focus sur le bouton déclencheur', () => {
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Ouvrir modale' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAccessibleName('Confirmation');
    expect(dialog).toHaveAccessibleDescription('Action irréversible');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('se ferme au clic sur l’overlay', () => {
    render(<ModalHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir modale' }));
    const overlay = screen.getByRole('dialog');
    fireEvent.mouseDown(overlay);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('InlineAlert & ComingSoonPage (WCAG 2.2 + Brief 6.5)', () => {
  it('utilise role="status" pour succès/info et role="alert" pour erreur/avertissement', () => {
    const { rerender } = render(<InlineAlert variant="success" message="Enregistré" />);
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');

    rerender(<InlineAlert variant="error" message="Échec réseau" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Échec réseau');
  });

  it('affiche les 9 modules du brief et gère aria-pressed sur le bouton d’intérêt', () => {
    window.localStorage.removeItem('csp_upcoming_votes');
    render(<ComingSoonPage />);
    const voteButtons = screen.getAllByRole('button', { name: 'Je suis intéressé' });
    expect(voteButtons).toHaveLength(9);
    expect(voteButtons[0]).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(voteButtons[0]!);
    expect(screen.getByRole('button', { name: 'Intérêt enregistré' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
