import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isEndpointUnavailableError } from '@/api/errorMessages';
import { api } from '@/api/services';
import { formatDateTime } from '@/lib/utils';
import { Badge, Card, CardContent, Input } from '@/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  LoadingList,
  ModuleUnavailableState,
} from '@/components/ui/states';

export function AdminActivityLogPage() {
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['activity-logs', search],
    queryFn: () => api.getActivityLogs(search.trim() || undefined),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Journal d’activité</h1>
          <p className="text-sm text-muted-foreground">
            Traçabilité des actions sensibles : notes, confirmations, réouvertures, comptes et inscriptions.
          </p>
        </div>
        <Input
          placeholder="Filtrer par utilisateur ou action..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {query.isLoading ? (
        <LoadingList rows={5} />
      ) : query.isError ? (
        isEndpointUnavailableError(query.error) ? (
          <ModuleUnavailableState moduleName="Journal d’activité" />
        ) : (
          <ErrorState onRetry={() => void query.refetch()} />
        )
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          title="Aucune entrée trouvée"
          description="Aucun événement ne correspond à votre recherche."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {query.data.map((entry) => (
              <div key={entry.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">{entry.action}</span>
                    <Badge variant="neutral">{entry.actor_name}</Badge>
                  </div>
                  <p className="text-sm text-foreground">{entry.target}</p>
                  <p className="text-xs text-muted-foreground">{entry.details}</p>
                </div>
                <span className="font-mono text-xs text-muted-foreground shrink-0">
                  {formatDateTime(entry.created_at)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
