import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { formatApiError } from '@/api/errorMessages';
import { api } from '@/api/services';
import type { Role } from '@/api/types';
import { useAuth } from '@/contexts/useAuth';
import { formatDate } from '@/lib/utils';
import { Badge, Button, FieldLabel, Input, Modal, StatusBadge } from '@/components/ui/primitives';
import { FadeInUp } from '@/components/ui/motion';
import { InlineAlert } from '@/components/ui/states';

const roleLabels: Record<Role, string> = {
  admin: 'Administration',
  teacher: 'Enseignant',
  parent: 'Parent d’élève',
};

export function ProfilePage() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState<'single' | 'all' | null>(null);
  const [confirmLogoutAllOpen, setConfirmLogoutAllOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  if (!user) return null;

  const initials = `${user.first_name[0] ?? ''}${user.last_name[0] ?? ''}`;
  const hasMinLength = newPassword.length >= 8;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!hasMinLength) {
      setFeedback({
        type: 'error',
        message: 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
      });
      return;
    }
    if (!passwordsMatch) {
      setFeedback({
        type: 'error',
        message: 'La confirmation ne correspond pas au nouveau mot de passe.',
      });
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
        message: 'Mot de passe mis à jour. Vos autres appareils ont été déconnectés.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: formatApiError(err, 'Erreur lors de la mise à jour du mot de passe.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoutSingle = async () => {
    setLoggingOut('single');
    await logout();
    navigate('/connexion');
  };

  const handleLogoutAll = async () => {
    setLoggingOut('all');
    await logoutAll();
    navigate('/connexion');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* En-tête identité du compte */}
      <FadeInUp>
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft font-mono text-lg font-semibold text-primary sm:h-16 sm:w-16 sm:text-xl">
                {initials}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground">
                    {user.first_name} {user.last_name}
                  </h1>
                  <StatusBadge status={user.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="accent">{roleLabels[user.role]}</Badge>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Membre depuis le {formatDate(user.created_at)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs">
              <UserCheck className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
              <div>
                <p className="text-muted-foreground">Identifiant de connexion</p>
                <p className="font-mono font-semibold text-foreground">{user.login}</p>
              </div>
            </div>
          </div>
        </section>
      </FadeInUp>

      {/* Grille principale : Coordonnées + Sessions | Mot de passe */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Colonne gauche : Coordonnées & Sessions */}
        <div className="lg:col-span-5 space-y-6">
          <FadeInUp delay={0.05}>
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Coordonnées du compte
                </h2>
                <p className="text-xs text-muted-foreground">
                  Pour modifier ces informations, contactez le secrétariat du collège.
                </p>
              </div>

              <dl className="divide-y divide-border text-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4 text-primary" strokeWidth={1.75} />
                    Téléphone
                  </dt>
                  <dd className="font-mono font-medium text-foreground">{user.phone ?? '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="inline-flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4 text-accent" strokeWidth={1.75} />
                    Email
                  </dt>
                  <dd className="truncate font-medium text-foreground">{user.email ?? '—'}</dd>
                </div>
              </dl>
            </section>
          </FadeInUp>

          <FadeInUp delay={0.1}>
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Sessions et déconnexion
                </h2>
                <p className="text-xs text-muted-foreground">
                  Déconnectez cet appareil ou fermez toutes vos sessions ouvertes sur d’autres téléphones ou ordinateurs.
                </p>
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full justify-start"
                  onClick={() => void handleLogoutSingle()}
                  disabled={loggingOut !== null}
                >
                  <LogOut className="h-4 w-4 text-foreground" strokeWidth={1.75} aria-hidden="true" />
                  {loggingOut === 'single' ? 'Déconnexion…' : 'Se déconnecter de cet appareil'}
                </Button>

                <Button
                  variant="destructive"
                  size="lg"
                  className="w-full justify-start"
                  onClick={() => setConfirmLogoutAllOpen(true)}
                  disabled={loggingOut !== null}
                >
                  <ShieldAlert className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {loggingOut === 'all' ? 'Révocation…' : 'Déconnecter tous mes appareils'}
                </Button>
              </div>
            </section>
          </FadeInUp>
        </div>

        {/* Colonne droite : Changement de mot de passe */}
        <FadeInUp delay={0.08} className="lg:col-span-7">
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Sécurité et mot de passe
              </h2>
              <p className="text-xs text-muted-foreground">
                Votre session courante reste ouverte après modification ; les autres appareils sont automatiquement déconnectés.
              </p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

              <div>
                <FieldLabel htmlFor="prof-current" required>
                  Mot de passe actuel
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="prof-current"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={submitting}
                    className="pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    aria-label={
                      showCurrent
                        ? 'Masquer le mot de passe actuel'
                        : 'Afficher le mot de passe actuel'
                    }
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="prof-new" required>
                    Nouveau mot de passe
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      id="prof-new"
                      type={showNew ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={submitting}
                      minLength={8}
                      className="pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                      aria-label={
                        showNew
                          ? 'Masquer le nouveau mot de passe'
                          : 'Afficher le nouveau mot de passe'
                      }
                    >
                      {showNew ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="prof-confirm" required>
                    Confirmer le mot de passe
                  </FieldLabel>
                  <Input
                    id="prof-confirm"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={submitting}
                    minLength={8}
                    required
                  />
                </div>
              </div>

              {/* Critères visuels en temps réel */}
              <div className="flex flex-wrap gap-4 rounded-xl border border-border bg-background px-4 py-3 text-xs">
                <span
                  className={
                    hasMinLength
                      ? 'inline-flex items-center gap-1.5 font-medium text-success'
                      : 'inline-flex items-center gap-1.5 text-muted-foreground'
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Au moins 8 caractères
                </span>
                <span
                  className={
                    passwordsMatch
                      ? 'inline-flex items-center gap-1.5 font-medium text-success'
                      : 'inline-flex items-center gap-1.5 text-muted-foreground'
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Confirmation identique
                </span>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={submitting}
                >
                  <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {submitting ? 'Mise à jour…' : 'Enregistrer le nouveau mot de passe'}
                </Button>
              </div>
            </form>
          </section>
        </FadeInUp>
      </div>

      <Modal
        open={confirmLogoutAllOpen}
        title="Déconnecter tous vos appareils ?"
        description="Toutes vos sessions ouvertes sur vos téléphones et ordinateurs seront révoquées immédiatement, y compris celle-ci."
        onClose={() => setConfirmLogoutAllOpen(false)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmLogoutAllOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="destructive"
            disabled={loggingOut !== null}
            onClick={() => {
              setConfirmLogoutAllOpen(false);
              void handleLogoutAll();
            }}
          >
            {loggingOut === 'all' ? 'Révocation…' : 'Confirmer la déconnexion'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
