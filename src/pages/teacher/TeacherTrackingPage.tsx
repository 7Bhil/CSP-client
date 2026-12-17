import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '@/api/services';
import { cn, formatDate, formatDateTime } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Badge, Card, CardContent, StatusBadge } from '@/components/ui/primitives';
import { CSP_EASE } from '@/components/ui/motionConstants';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

const STATUS_TABS = [
  { id: '', label: 'Tous' },
  { id: 'draft', label: 'Brouillons' },
  { id: 'submitted', label: 'En attente' },
  { id: 'confirmed', label: 'Confirmés' },
];

export function TeacherTrackingPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['teacher-tracking', statusFilter],
    queryFn: () => api.getAssessments({ status: statusFilter || undefined, per_page: 50 }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-medium text-primary">Espace enseignant</p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Suivi des lots d’évaluation
          </h1>
          <p className="text-sm text-muted-foreground">
            Statut de chaque lot : brouillon, soumis à la direction ou confirmé aux parents.
          </p>
        </div>

        <div className="inline-grid w-full max-w-md grid-cols-4 gap-1 rounded-xl border border-border bg-card p-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'relative rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                  active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="teacher-track-pill"
                    transition={{ duration: 0.25, ease: CSP_EASE }}
                    className="absolute inset-0 rounded-lg bg-primary shadow-sm"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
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
                    Évaluation : {formatDate(a.date)}
                    {a.submitted_at ? ` · Soumis le ${formatDateTime(a.submitted_at)}` : ''}
                    {a.confirmed_at ? ` · Confirmé le ${formatDateTime(a.confirmed_at)}` : ''}
                  </p>
                </div>
                <Link
                  to={`/enseignant/saisie/${a.id}`}
                  className={buttonClasses({
                    variant: a.status === 'draft' ? 'primary' : 'outline',
                    size: 'sm',
                  })}
                >
                  {a.status === 'draft' ? 'Reprendre la saisie' : 'Voir le détail'}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
