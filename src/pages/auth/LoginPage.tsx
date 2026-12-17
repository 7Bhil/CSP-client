import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { USE_MOCKS } from '@/api/client';
import { consumeAuthNotice, formatApiError } from '@/api/errorMessages';
import { getHomeRouteForRole, useAuth } from '@/contexts/useAuth';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input } from '@/components/ui/primitives';
import { InlineAlert } from '@/components/ui/states';

const DEMO_ACCOUNTS = [
  { label: 'Parent (Marthe SOSSOU)', login: 'SOSSOU', password: 'password' },
  { label: 'Enseignant (Clarisse HOUNSOU)', login: 'HOUNSOU', password: 'password' },
  { label: 'Administration (Samuel KOUASSI)', login: 'KOUASSI', password: 'password' },
  { label: 'Parent (1ère connexion)', login: '+22901000006', password: 'password' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => consumeAuthNotice());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!identifier.trim() || !password) {
      setErrorMessage('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedUser = await login({
        login: identifier.trim(),
        password,
        device_name: navigator.userAgent.slice(0, 60),
      });
      if (loggedUser.must_change_password) {
        navigate('/changer-mot-de-passe', { replace: true });
      } else {
        navigate(getHomeRouteForRole(loggedUser.role), { replace: true });
      }
    } catch (err) {
      setErrorMessage(
        formatApiError(err, 'Une erreur inattendue est survenue. Veuillez réessayer.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col justify-center px-4 py-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à la page du collège
          </Link>
          <img
            src="/logo-college.jpg"
            alt="Logo Complexe Scolaire Protestant"
            className="mx-auto h-20 w-20 rounded-xl border border-border bg-card object-contain p-1.5 shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Connexion au portail
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Complexe Scolaire Protestant
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Identifiez-vous</CardTitle>
            <CardDescription>
              Utilisez votre numéro de téléphone ou votre nom de famille.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMessage ? <InlineAlert variant="error" message={errorMessage} /> : null}

              <div>
                <FieldLabel htmlFor="login" required>
                  Numéro de téléphone ou nom de famille
                </FieldLabel>
                <Input
                  id="login"
                  name="login"
                  type="text"
                  autoComplete="username"
                  placeholder="Ex. +22901000005 ou SOSSOU"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errorMessage) || undefined}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-sm font-medium text-foreground">
                    Mot de passe <span className="text-destructive">*</span>
                  </label>
                  <Link
                    to="/mot-de-passe-oublie"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Mot de passe oublié ?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    aria-invalid={Boolean(errorMessage) || undefined}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                <Lock className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Connexion en cours…' : 'Se connecter'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {USE_MOCKS ? (
          <Card className="border-accent/30 bg-accent-soft/40">
            <CardContent className="p-4 space-y-2.5">
              <p className="text-xs font-semibold text-accent">
                Mode démonstration actif (VITE_USE_MOCKS=true)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.login}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.login);
                      setPassword(acc.password);
                      setErrorMessage(null);
                    }}
                    className="rounded-lg border border-border bg-card px-3 py-2 text-left text-xs hover:border-primary transition-colors"
                  >
                    <p className="font-semibold text-foreground">{acc.label}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{acc.login}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
