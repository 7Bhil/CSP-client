import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut } from 'lucide-react';
import { formatApiError } from '@/api/errorMessages';
import { api } from '@/api/services';
import { getHomeRouteForRole, useAuth } from '@/contexts/useAuth';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input } from '@/components/ui/primitives';
import { InlineAlert } from '@/components/ui/states';

export function ChangePasswordPage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      const updated = await refreshUser();
      if (updated) {
        navigate(getHomeRouteForRole(updated.role), { replace: true });
      } else {
        setError(
          'Mot de passe mis à jour, mais impossible de charger votre profil. Veuillez actualiser la page.',
        );
      }
    } catch (err) {
      setError(formatApiError(err, 'Impossible de modifier le mot de passe.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <img
            src="/logo-college.jpg"
            alt="Logo Complexe Scolaire Protestant"
            className="mx-auto h-16 w-16 rounded-xl border border-border bg-card object-contain p-1"
          />
          <h1 className="text-2xl font-bold text-foreground">Changement de mot de passe requis</h1>
          <p className="text-sm text-muted-foreground">
            Bienvenue{user?.first_name ? ` ${user.first_name}` : ''}. Par sécurité, définissez votre mot de passe personnel avant d’accéder au portail.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Nouveau mot de passe</CardTitle>
            <CardDescription>Minimum 8 caractères. Évitez les mots de passe trop simples.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? <InlineAlert variant="error" message={error} /> : null}

              <div>
                <FieldLabel htmlFor="current-password" required>
                  Mot de passe temporaire actuel
                </FieldLabel>
                <Input
                  id="current-password"
                  name="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div>
                <FieldLabel htmlFor="new-password" required>
                  Nouveau mot de passe
                </FieldLabel>
                <Input
                  id="new-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={submitting}
                  minLength={8}
                  required
                />
              </div>

              <div>
                <FieldLabel htmlFor="confirm-password" required>
                  Confirmer le nouveau mot de passe
                </FieldLabel>
                <Input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  minLength={8}
                  required
                />
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Enregistrement…' : 'Valider et accéder à mon espace'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await logout();
              navigate('/connexion');
            }}
          >
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </Button>
        </div>
      </div>
    </div>
  );
}
