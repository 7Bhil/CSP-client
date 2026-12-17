import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Plus } from 'lucide-react';
import { formatApiError, isEndpointUnavailableError } from '@/api/errorMessages';
import { api } from '@/api/services';
import type { Announcement } from '@/api/types';
import { useAuth } from '@/contexts/useAuth';
import { formatDate } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingList,
  ModuleUnavailableState,
} from '@/components/ui/states';

export function AnnouncementsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';

  const [selected, setSelected] = useState<Announcement | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Announcement['audience']>('all');
  const [formError, setFormError] = useState<string | null>(null);

  const query = useQuery({ queryKey: ['announcements'], queryFn: api.getAnnouncements });
  const moduleUnavailable = query.isError && isEndpointUnavailableError(query.error);

  const createMutation = useMutation({
    mutationFn: api.createAnnouncement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      setBody('');
      setFormError(null);
    },
    onError: (err) => {
      setFormError(formatApiError(err, 'Impossible de publier l’annonce.'));
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ title, summary, body, audience });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Annonces de l’école</h1>
          <p className="text-sm text-muted-foreground">
            Communications officielles de la direction du Complexe Scolaire Protestant.
          </p>
        </div>
        {isAdmin && !moduleUnavailable ? (
          <Button
            variant="primary"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Publier une annonce
          </Button>
        ) : null}
      </div>

      {query.isLoading ? (
        <LoadingList rows={3} />
      ) : query.isError ? (
        isEndpointUnavailableError(query.error) ? (
          <ModuleUnavailableState moduleName="Annonces de l’école" />
        ) : (
          <ErrorState onRetry={() => void query.refetch()} />
        )
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" />}
          title="Aucune annonce publiée"
          description="Les informations de la direction apparaîtront ici."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {query.data.map((a) => (
            <Card key={a.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  {a.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                  <span className="text-xs text-muted-foreground">
                    {formatDate(a.published_at)} · {a.author_name}
                  </span>
                </div>
                <CardTitle className="mt-1">{a.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{a.summary}</p>
                <Button variant="outline" size="sm" onClick={() => setSelected(a)}>
                  Lire l’annonce complète
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={selected !== null}
        title={selected?.title ?? ''}
        description={
          selected ? `Publiée le ${formatDate(selected.published_at)} par ${selected.author_name}` : undefined
        }
        onClose={() => setSelected(null)}
      >
        <div className="whitespace-pre-line text-sm leading-relaxed text-foreground">
          {selected?.body}
        </div>
      </Modal>

      <Modal open={createOpen} title="Nouvelle annonce" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          {formError ? <InlineAlert variant="error" message={formError} /> : null}
          <div>
            <FieldLabel htmlFor="ann-title" required>
              Titre
            </FieldLabel>
            <Input id="ann-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="ann-audience" required>
              Public visé
            </FieldLabel>
            <Select
              id="ann-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value as Announcement['audience'])}
            >
              <option value="all">Toute l’école</option>
              <option value="parents">Parents uniquement</option>
              <option value="teachers">Enseignants uniquement</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="ann-summary" required>
              Résumé court
            </FieldLabel>
            <Input id="ann-summary" value={summary} onChange={(e) => setSummary(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="ann-body" required>
              Contenu complet
            </FieldLabel>
            <Textarea id="ann-body" rows={5} value={body} onChange={(e) => setBody(e.target.value)} required />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Publication…' : 'Publier'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
