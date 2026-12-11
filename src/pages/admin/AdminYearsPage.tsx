import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightCircle, Plus } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import type { PeriodStatus } from '@/api/types';
import { formatDate } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import { ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

export function AdminYearsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [label, setLabel] = useState('2027-2028');
  const [startsOn, setStartsOn] = useState('2027-09-13');
  const [endsOn, setEndsOn] = useState('2028-06-30');
  const [promoYearId, setPromoYearId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: api.getAcademicYears });
  const promoPreviewQuery = useQuery({
    queryKey: ['promotion-preview', promoYearId],
    queryFn: () => api.getPromotionPreview(promoYearId!),
    enabled: promoYearId !== null,
  });

  const createMutation = useMutation({
    mutationFn: api.createAcademicYear,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      setCreateOpen(false);
      setFeedback({ type: 'success', message: 'Année scolaire créée en brouillon avec 3 trimestres.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const activateMutation = useMutation({
    mutationFn: api.activateAcademicYear,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      setFeedback({ type: 'success', message: 'Année activée. L’année précédente a été clôturée.' });
    },
  });

  const periodMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: PeriodStatus }) =>
      api.updatePeriod(id, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      setFeedback({ type: 'success', message: 'Statut du trimestre mis à jour.' });
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ label, starts_on: startsOn, ends_on: endsOn });
  };

  if (yearsQuery.isLoading) return <LoadingList rows={3} />;
  if (yearsQuery.isError || !yearsQuery.data) {
    return <ErrorState onRetry={() => void yearsQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Années scolaires et trimestres
          </h1>
          <p className="text-sm text-muted-foreground">
            Une seule année active à la fois. Un trimestre clôturé bloque toute écriture de notes.
          </p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Nouvelle année scolaire
        </Button>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      <div className="space-y-4">
        {yearsQuery.data.map((year) => (
          <Card key={year.id}>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">{year.label}</CardTitle>
                  <StatusBadge status={year.status} />
                </div>
                <CardDescription>
                  Du {formatDate(year.starts_on)} au {formatDate(year.ends_on)}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {year.status === 'draft' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => activateMutation.mutate(year.id)}
                  >
                    Activer cette année
                  </Button>
                ) : null}
                {year.status === 'active' ? (
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={() => setPromoYearId(year.id)}
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    Aperçu passage d’année (+1)
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-3">
                {year.periods.map((period) => (
                  <div
                    key={period.id}
                    className="rounded-lg border border-border bg-background p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm text-foreground">{period.name}</p>
                      <StatusBadge status={period.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(period.starts_on)} – {formatDate(period.ends_on)}
                    </p>
                    {year.status === 'active' ? (
                      <Select
                        aria-label={`Statut ${period.name}`}
                        value={period.status}
                        onChange={(e) =>
                          periodMutation.mutate({
                            id: period.id,
                            status: e.target.value as PeriodStatus,
                          })
                        }
                        className="h-8 text-xs"
                      >
                        <option value="upcoming">À venir</option>
                        <option value="open">Ouvert</option>
                        <option value="closed">Clôturé</option>
                      </Select>
                    ) : null}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={createOpen} title="Nouvelle année scolaire" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <FieldLabel htmlFor="yr-label" required>
              Libellé
            </FieldLabel>
            <Input id="yr-label" value={label} onChange={(e) => setLabel(e.target.value)} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="yr-start" required>
                Début
              </FieldLabel>
              <Input
                id="yr-start"
                type="date"
                value={startsOn}
                onChange={(e) => setStartsOn(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="yr-end" required>
                Fin
              </FieldLabel>
              <Input
                id="yr-end"
                type="date"
                value={endsOn}
                onChange={(e) => setEndsOn(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              Créer en brouillon
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={promoYearId !== null}
        title="Aperçu du passage à l’année suivante (+1)"
        description="Vérification automatique avant application en transaction unique."
        onClose={() => setPromoYearId(null)}
      >
        {promoPreviewQuery.isLoading ? (
          <LoadingList rows={3} />
        ) : promoPreviewQuery.data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="rounded-lg bg-success-soft p-2.5">
                <p className="text-lg font-bold text-success">{promoPreviewQuery.data.summary.promoted}</p>
                <p className="text-success">Admis</p>
              </div>
              <div className="rounded-lg bg-accent-soft p-2.5">
                <p className="text-lg font-bold text-accent">{promoPreviewQuery.data.summary.graduated}</p>
                <p className="text-accent">Diplômés</p>
              </div>
              <div className="rounded-lg bg-warning-soft p-2.5">
                <p className="text-lg font-bold text-warning">{promoPreviewQuery.data.summary.repeated}</p>
                <p className="text-warning">Redoubl.</p>
              </div>
              <div className="rounded-lg bg-secondary p-2.5">
                <p className="text-lg font-bold text-foreground">{promoPreviewQuery.data.summary.left}</p>
                <p className="text-muted-foreground">Partis</p>
              </div>
            </div>
            <div className="divide-y divide-border rounded-lg border border-border">
              {promoPreviewQuery.data.items.map((item) => (
                <div key={item.enrollment_id} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <p className="font-semibold text-foreground">
                      {item.student.last_name} {item.student.first_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.from_classroom.name}
                      {item.proposed_level ? ` -> ${item.proposed_level.name}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.needs_attention ? <Badge variant="warning">À vérifier</Badge> : null}
                    <StatusBadge status={item.proposed_outcome} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
