import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/services';
import { formatDate, formatDateTime } from '@/lib/utils';
import { Badge, Button, Card, CardContent, Select, StatusBadge } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function TeacherTrackingPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['teacher-tracking', statusFilter],
    queryFn: () => api.getAssessments({ status: statusFilter || undefined, per_page: 50 }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Suivi des notes publiées
          </h1>
          <p className="text-sm text-muted-foreground">
            Statut de chaque lot d’évaluation : brouillon, soumis à l’administration ou confirmé aux parents.
          </p>
        </div>

        <Select
          aria-label="Filtrer par statut"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48"
        >
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="submitted">En attente (soumis)</option>
          <option value="confirmed">Confirmé</option>
        </Select>
      </div>

      {isLoading ? (
        <LoadingList rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Aucun lot trouvé"
          description="Aucune évaluation ne correspond à ce filtre."
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((a) => (
            <Card key={a.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.status} />
                    <Badge variant="primary">{a.classroom.name}</Badge>
                    <Badge variant="neutral">{a.subject.name}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">v{a.version}</span>
                  </div>
                  <p className="font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Date évaluation : {formatDate(a.date)}
                    {a.submitted_at ? ` · Soumis le ${formatDateTime(a.submitted_at)}` : ''}
                    {a.confirmed_at ? ` · Confirmé le ${formatDateTime(a.confirmed_at)}` : ''}
                  </p>
                </div>
                <Link to={`/enseignant/saisie/${a.id}`}>
                  <Button variant="outline" size="sm">
                    Voir le détail
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
