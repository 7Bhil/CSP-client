import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, ShieldAlert } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/utils';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input, StatusBadge } from '@/components/ui/primitives';
import { InlineAlert } from '@/components/ui/states';

export function ProfilePage() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!user) return null;

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 8) {
      setFeedback({ type: 'error', message: 'Minimum 8 caractères requis.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'La confirmation ne correspond pas.' });
      return;
    }
    setSubmitting(true);
    try {
      await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        message: 'Mot de passe mis à jour. Les autres appareils ont été déconnectés.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Erreur lors de la mise à jour.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Mon profil</h1>
        <p className="text-sm text-muted-foreground">Informations du compte et sécurité de session.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations personnelles</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-muted-foreground">Nom complet</p>
            <p className="font-semibold text-foreground">
              {user.first_name} {user.last_name}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Identifiant</p>
            <p className="font-mono text-foreground">{user.login}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Téléphone</p>
            <p className="text-foreground">{user.phone ?? '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Email</p>
            <p className="text-foreground">{user.email ?? '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Statut du compte</p>
            <div className="mt-1">
              <StatusBadge status={user.status} />
            </div>
          </div>
          <div>
            <p className="text-muted-foreground">Compte créé le</p>
            <p className="text-foreground">{formatDate(user.created_at)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Changer mon mot de passe</CardTitle>
          <CardDescription>
            Votre session actuelle reste active ; tous vos autres appareils seront déconnectés.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            {feedback ? (
              <InlineAlert variant={feedback.type} message={feedback.message} />
            ) : null}
            <div>
              <FieldLabel htmlFor="prof-current" required>
                Mot de passe actuel
              </FieldLabel>
              <Input
                id="prof-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="prof-new" required>
                  Nouveau mot de passe
                </FieldLabel>
                <Input
                  id="prof-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="prof-confirm" required>
                  Confirmation
                </FieldLabel>
                <Input
                  id="prof-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={submitting}>
              <KeyRound className="h-4 w-4" />
              {submitting ? 'Mise à jour...' : 'Enregistrer le nouveau mot de passe'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions actives</CardTitle>
          <CardDescription>
            Déconnectez cet appareil ou révoquez toutes vos sessions ouvertes.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={async () => {
              await logout();
              navigate('/connexion');
            }}
          >
            <LogOut className="h-4 w-4" />
            Déconnexion de cet appareil
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              await logoutAll();
              navigate('/connexion');
            }}
          >
            <ShieldAlert className="h-4 w-4" />
            Déconnecter tous les appareils
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
