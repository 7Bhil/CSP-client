import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Clock, FileText, Megaphone } from 'lucide-react';
import { api } from '@/api/services';
import { cn, formatDate, formatGrade, getAppreciation } from '@/lib/utils';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingCards, LoadingList } from '@/components/ui/states';

export function ParentHomePage() {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  const childrenQuery = useQuery({
    queryKey: ['my-children'],
    queryFn: api.getMyChildren,
  });

  useEffect(() => {
    const first = childrenQuery.data?.[0];
    if (first && selectedStudentId === null) {
      setSelectedStudentId(first.student.id);
    }
  }, [childrenQuery.data, selectedStudentId]);

  const activeChild = childrenQuery.data?.find((c) => c.student.id === selectedStudentId) ?? childrenQuery.data?.[0];

  const gradesQuery = useQuery({
    queryKey: ['child-grades', activeChild?.student.id],
    queryFn: () => api.getChildGrades(activeChild!.student.id),
    enabled: Boolean(activeChild),
  });

  const attendanceQuery = useQuery({
    queryKey: ['parent-attendance', activeChild?.student.id],
    queryFn: () => api.getAttendance({ student_id: activeChild!.student.id }),
    enabled: Boolean(activeChild),
  });

  const announcementsQuery = useQuery({
    queryKey: ['announcements'],
    queryFn: api.getAnnouncements,
  });

  if (childrenQuery.isLoading) return <LoadingCards count={3} />;
  if (childrenQuery.isError) return <ErrorState onRetry={() => void childrenQuery.refetch()} />;
  if (!childrenQuery.data || childrenQuery.data.length === 0) {
    return (
      <EmptyState
        title="Aucun enfant rattaché"
        description="Contactez l’administration du collège pour rattacher vos enfants à votre compte parent."
      />
    );
  }

  const latestGrades = (gradesQuery.data?.subjects ?? [])
    .flatMap((s) =>
      s.grades.map((g) => ({
        ...g,
        subjectName: s.subject.name,
        coefficient: s.coefficient,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  const latestAnnouncement = announcementsQuery.data?.[0];

  return (
    <div className="space-y-6">
      {/* Sélecteur d'enfant mobile-first */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Suivi scolaire</h1>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {childrenQuery.data.map((child) => {
            const isSelected = child.student.id === activeChild?.student.id;
            return (
              <button
                key={child.student.id}
                type="button"
                onClick={() => setSelectedStudentId(child.student.id)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-left transition-colors',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-card text-foreground hover:bg-secondary',
                )}
              >
                <div>
                  <p className="text-sm font-semibold leading-tight">
                    {child.student.first_name} {child.student.last_name}
                  </p>
                  <p
                    className={cn(
                      'text-xs',
                      isSelected ? 'text-primary-foreground/85' : 'text-muted-foreground',
                    )}
                  >
                    {child.enrollment.classroom.name} · {child.enrollment.academic_year.label}
                  </p>
                </div>
                {child.unread_count > 0 ? (
                  <Badge
                    variant={isSelected ? 'neutral' : 'accent'}
                    className={isSelected ? 'bg-card text-primary border-transparent' : undefined}
                  >
                    Nouveau ({child.unread_count})
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Résumé du trimestre + accès rapide bulletin */}
      {activeChild ? (
        <Card className="border-primary/25 bg-primary-soft/35">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-muted-foreground">
                  {gradesQuery.data?.period.name ?? 'Trimestre en cours'}
                </p>
                <StatusBadge status={activeChild.student.status} />
                {gradesQuery.data?.is_provisional ? (
                  <Badge variant="neutral">Moyenne provisoire</Badge>
                ) : null}
              </div>
              <p className="text-3xl font-bold text-primary">
                {gradesQuery.data?.overall_average !== null &&
                gradesQuery.data?.overall_average !== undefined
                  ? `${formatGrade(gradesQuery.data.overall_average)} / 20`
                  : 'Aucune note'}
              </p>
              <p className="text-sm text-foreground">
                {getAppreciation(gradesQuery.data?.overall_average)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/parent/notes?student=${activeChild.student.id}`}>
                <Button variant="primary" size="md">
                  <BookOpen className="h-4 w-4" />
                  Voir toutes les notes
                </Button>
              </Link>
              <Link to={`/parent/bulletins?student=${activeChild.student.id}`}>
                <Button variant="accent" size="md">
                  <FileText className="h-4 w-4" />
                  Bulletin PDF
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Dernières notes confirmées */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Dernières notes confirmées</h2>
          <Link
            to={`/parent/notes?student=${activeChild?.student.id ?? ''}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Tout voir <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {gradesQuery.isLoading ? (
          <LoadingList rows={3} />
        ) : latestGrades.length === 0 ? (
          <EmptyState
            title="Aucune note publiée pour le moment"
            description="Les notes apparaîtront ici dès leur confirmation par l’administration."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {latestGrades.map((item) => (
              <Card key={`${item.assessment_id}-${item.title}`}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.subjectName}
                      </p>
                      {item.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(item.date)} · Coeff. {item.coefficient}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {item.is_absent ? (
                      <StatusBadge status="absence" />
                    ) : (
                      <p className="text-xl font-bold text-primary">
                        {formatGrade(item.value)}
                        <span className="text-xs font-normal text-muted-foreground">/20</span>
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Absences récentes + Dernière annonce */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" />
              <CardTitle>Absences et retards récents</CardTitle>
            </div>
            <Link to="/parent/absences" className="text-xs font-medium text-accent hover:underline">
              Historique
            </Link>
          </CardHeader>
          <CardContent>
            {attendanceQuery.data && attendanceQuery.data.length > 0 ? (
              <div className="space-y-3">
                {attendanceQuery.data.slice(0, 3).map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">{formatDate(rec.date)}</p>
                      <p className="text-xs text-muted-foreground">{rec.reason ?? 'Aucun motif précisé'}</p>
                    </div>
                    <StatusBadge status={rec.type} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune absence ni retard validé pour cet enfant.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              <CardTitle>Dernière annonce de l’école</CardTitle>
            </div>
            <Link to="/parent/annonces" className="text-xs font-medium text-primary hover:underline">
              Toutes les annonces
            </Link>
          </CardHeader>
          <CardContent>
            {latestAnnouncement ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{latestAnnouncement.title}</p>
                  {latestAnnouncement.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                </div>
                <p className="text-sm text-muted-foreground">{latestAnnouncement.summary}</p>
                <p className="text-xs text-muted-foreground">
                  Publiée le {formatDate(latestAnnouncement.published_at)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Aucune annonce publiée.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
