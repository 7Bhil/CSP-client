import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, ClipboardList, Users } from 'lucide-react';
import { api } from '@/api/services';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Badge, Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingCards } from '@/components/ui/states';

export function TeacherDashboardPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-teaching'],
    queryFn: api.getMyTeaching,
  });

  if (isLoading) return <LoadingCards count={3} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tableau de bord enseignant
          </h1>
          <p className="text-sm text-muted-foreground">
            Année scolaire {data.academic_year.label}
            {data.current_period ? ` · ${data.current_period.name}` : ''}
          </p>
        </div>
        <Link to="/enseignant/saisie" className={buttonClasses({ variant: 'primary' })}>
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          Saisir des notes
        </Link>
      </div>

      {data.current_period ? (
        <Card className="border-accent/25 bg-accent-soft/25">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-foreground">
                Période active : {data.current_period.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Du {data.current_period.starts_on} au {data.current_period.ends_on}
              </p>
            </div>
            <StatusBadge status={data.current_period.status} />
          </CardContent>
        </Card>
      ) : null}

      {data.assignments.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Aucune classe attribuée"
          description="L’administration ne vous a pas encore affecté de classe pour cette année scolaire."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.assignments.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="primary">{item.classroom.name}</Badge>
                    <CardTitle className="mt-2">{item.subject.name}</CardTitle>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {item.students_count} élèves
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-background p-3 text-center text-xs">
                  <div>
                    <p className="text-base font-bold tabular-nums text-foreground">{item.assessments.draft}</p>
                    <p className="text-muted-foreground">Brouillons</p>
                  </div>
                  <div>
                    <p className="text-base font-bold tabular-nums text-warning">{item.assessments.submitted}</p>
                    <p className="text-muted-foreground">Soumis</p>
                  </div>
                  <div>
                    <p className="text-base font-bold tabular-nums text-success">{item.assessments.confirmed}</p>
                    <p className="text-muted-foreground">Confirmés</p>
                  </div>
                </div>

                <Link
                  to={`/enseignant/saisie?classroom=${item.classroom.id}&subject=${item.subject.id}`}
                  className={buttonClasses({ variant: 'outline', size: 'sm', className: 'w-full' })}
                >
                  Gérer les évaluations
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
