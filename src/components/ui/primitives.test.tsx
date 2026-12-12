import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button, Modal } from './primitives';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Ouvrir modale</Button>
      <Modal open={open} title="Confirmation" onClose={() => setOpen(false)}>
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

    expect(screen.getByRole('dialog')).toBeInTheDocument();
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
