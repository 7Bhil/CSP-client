import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Upload } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import type { School } from '@/api/types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FieldLabel, Input, Textarea } from '@/components/ui/primitives';
import { ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

interface SchoolFormDraft {
  name?: string;
  slogan?: string;
  aboutText?: string;
  address?: string;
  email?: string;
  phones?: string;
  hours?: string;
}

export function AdminSchoolPage() {
  const queryClient = useQueryClient();
  const schoolQuery = useQuery({ queryKey: ['public-school'], queryFn: api.getPublicSchool });

  const [draft, setDraft] = useState<SchoolFormDraft>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const saveMutation = useMutation({
    mutationFn: api.updateSchool,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-school'] });
      setDraft({});
      setFeedback({ type: 'success', message: 'Page publique du collège mise à jour.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const imageMutation = useMutation({
    mutationFn: ({ type, file }: { type: 'logo' | 'hero'; file: File }) =>
      api.uploadSchoolImage(type, file),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['public-school'] });
      setFeedback({
        type: 'success',
        message: vars.type === 'hero' ? 'Photo d’en-tête mise à jour.' : 'Logo mis à jour.',
      });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Upload refusé.' });
    },
  });

  if (schoolQuery.isLoading) return <LoadingList rows={4} />;
  if (schoolQuery.isError || !schoolQuery.data) {
    return <ErrorState onRetry={() => void schoolQuery.refetch()} />;
  }

  const school: School = schoolQuery.data;
  const name = draft.name ?? school.name;
  const slogan = draft.slogan ?? school.slogan ?? '';
  const aboutText = draft.aboutText ?? school.about.join('\n\n');
  const address = draft.address ?? school.contact.address ?? '';
  const email = draft.email ?? school.contact.email ?? '';
  const phones = draft.phones ?? school.contact.phones.join(', ');
  const hours = draft.hours ?? school.contact.opening_hours ?? '';

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({
      ...school,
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
          <CardTitle>Logo et photo d’en-tête (hero)</CardTitle>
          <CardDescription>Format JPG, PNG ou WebP (max 2 Mo, SVG interdit).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Logo officiel</p>
            <img
              src={school.logo_url ?? '/logo-college.jpg'}
              alt="Logo actuel"
              className="h-24 w-24 rounded-xl border border-border object-contain p-1"
            />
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

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              Photo d’en-tête (hero)
            </p>
            <img
              src={school.hero_image_url ?? '/hero-csp.webp'}
              alt="Photo d’en-tête actuelle"
              className="h-24 w-full rounded-xl border border-border object-cover"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary">
              <Upload className="h-4 w-4" />
              Changer la photo d’en-tête
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) imageMutation.mutate({ type: 'hero', file: f });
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
              <Input
                id="sc-name"
                value={name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="sc-slogan">Slogan</FieldLabel>
              <Input
                id="sc-slogan"
                value={slogan}
                onChange={(e) => setDraft((d) => ({ ...d, slogan: e.target.value }))}
              />
            </div>
            <div>
              <FieldLabel htmlFor="sc-about">
                Présentation (séparez les paragraphes par une ligne vide)
              </FieldLabel>
              <Textarea
                id="sc-about"
                rows={4}
                value={aboutText}
                onChange={(e) => setDraft((d) => ({ ...d, aboutText: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="sc-address">Adresse</FieldLabel>
                <Input
                  id="sc-address"
                  value={address}
                  onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sc-email">Email</FieldLabel>
                <Input
                  id="sc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sc-phones">Téléphones (séparés par des virgules)</FieldLabel>
                <Input
                  id="sc-phones"
                  value={phones}
                  onChange={(e) => setDraft((d) => ({ ...d, phones: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="sc-hours">Horaires d’ouverture</FieldLabel>
                <Input
                  id="sc-hours"
                  value={hours}
                  onChange={(e) => setDraft((d) => ({ ...d, hours: e.target.value }))}
                />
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
