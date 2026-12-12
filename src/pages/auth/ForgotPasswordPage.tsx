import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, PhoneCall } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input } from '@/components/ui/primitives';
import { InlineAlert } from '@/components/ui/states';

export function ForgotPasswordPage() {
  const [login, setLogin] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!login.trim()) return;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <Link
          to="/connexion"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à la connexion
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Mot de passe oublié</CardTitle>
            <CardDescription>
              Pour protéger les comptes et les données des élèves, la réinitialisation passe par l’administration du collège.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {sent ? (
              <InlineAlert
                variant="success"
                title="Demande enregistrée"
                message="Présentez-vous au secrétariat ou appelez l’administration avec votre identifiant pour recevoir un nouveau mot de passe temporaire."
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <FieldLabel htmlFor="forgot-login" required>
                    Votre numéro de téléphone ou nom de famille
                  </FieldLabel>
                  <Input
                    id="forgot-login"
                    placeholder="Ex. +22901000005"
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="accent" className="w-full">
                  <PhoneCall className="h-4 w-4" />
                  Signaler l’oubli au secrétariat
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
