import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Upload } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input, Textarea } from '@/components/ui/primitives';
import { ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

export function AdminSchoolPage() {
  const queryClient = useQueryClient();
  const schoolQuery = useQuery({ queryKey: ['public-school'], queryFn: api.getPublicSchool });

  const [name, setName] = useState('');
  const [slogan, setSlogan] = useState('');
  const [aboutText, setAboutText] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [phones, setPhones] = useState('');
  const [hours, setHours] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (!schoolQuery.data) return;
    setName(schoolQuery.data.name);
    setSlogan(schoolQuery.data.slogan ?? '');
    setAboutText(schoolQuery.data.about.join('\n\n'));
    setAddress(schoolQuery.data.contact.address ?? '');
    setEmail(schoolQuery.data.contact.email ?? '');
    setPhones(schoolQuery.data.contact.phones.join(', '));
    setHours(schoolQuery.data.contact.opening_hours ?? '');
  }, [schoolQuery.data]);

  const saveMutation = useMutation({
    mutationFn: api.updateSchool,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-school'] });
      setFeedback({ type: 'success', message: 'Page publique du collège mise à jour.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const imageMutation = useMutation({
    mutationFn: ({ type, file }: { type: 'logo' | 'hero'; file: File }) =>
      api.uploadSchoolImage(type, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-school'] });
      setFeedback({ type: 'success', message: 'Image mise à jour.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Upload refusé.' });
    },
  });

  if (schoolQuery.isLoading) return <LoadingList rows={4} />;
  if (schoolQuery.isError || !schoolQuery.data) {
    return <ErrorState onRetry={() => void schoolQuery.refetch()} />;
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({
      ...schoolQuery.data,
      name: name.trim(),
      slogan: slogan.trim() || null,
      about: aboutText
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean),
      contact: {
        address: address.trim() || null,
        email: email.trim() || null,
        phones: phones
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
        opening_hours: hours.trim() || null,
      },
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Page publique de l’établissement
        </h1>
        <p className="text-sm text-muted-foreground">
          Texte simple uniquement (pas de HTML). Images acceptées : JPG, PNG ou WebP, 2 Mo max (SVG interdit).
        </p>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Logo et image d’en-tête</CardTitle>
          <CardDescription>Format JPG, PNG ou WebP (max 2 Mo).</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-6">
          <img
            src={schoolQuery.data.logo_url ?? '/logo-college.jpg'}
            alt="Logo actuel"
            className="h-20 w-20 rounded-xl border border-border object-contain p-1"
          />
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary">
              <Upload className="h-4 w-4" />
              Changer le logo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) imageMutation.mutate({ type: 'logo', file: f });
                }}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informations affichées sur la page d’accueil</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <FieldLabel htmlFor="sc-name" required>
                Nom de l’établissement
              </FieldLabel>
              <Input id="sc-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <FieldLabel htmlFor="sc-slogan">Slogan</FieldLabel>
              <Input id="sc-slogan" value={slogan} onChange={(e) => setSlogan(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="sc-about">Présentation (séparez les paragraphes par une ligne vide)</FieldLabel>
              <Textarea
                id="sc-about"
                rows={4}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="sc-address">Adresse</FieldLabel>
                <Input id="sc-address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="sc-email">Email</FieldLabel>
                <Input id="sc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="sc-phones">Téléphones (séparés par des virgules)</FieldLabel>
                <Input id="sc-phones" value={phones} onChange={(e) => setPhones(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="sc-hours">Horaires d’ouverture</FieldLabel>
                <Input id="sc-hours" value={hours} onChange={(e) => setHours(e.target.value)} />
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={saveMutation.isPending}>
              <Save className="h-4 w-4" />
              Enregistrer les modifications
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
