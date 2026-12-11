import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '@/api/services';
import { cn, formatDate, formatGrade, getAppreciation } from '@/lib/utils';
import { Badge, Card, CardContent, Select, StatusBadge } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

const evaluationTypeLabels = {
  interrogation: 'Interrogation',
  devoir: 'Devoir',
  composition: 'Composition',
};

export function ParentGradesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const initialStudent = searchParams.get('student') ? Number(searchParams.get('student')) : null;
  const [studentId, setStudentId] = useState<number | null>(initialStudent);
  const [yearId, setYearId] = useState<number | undefined>(undefined);
  const [periodId, setPeriodId] = useState<number | undefined>(undefined);
  const [expandedSubjectId, setExpandedSubjectId] = useState<number | null>(null);

  const childrenQuery = useQuery({
    queryKey: ['my-children'],
    queryFn: api.getMyChildren,
  });

  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: api.getAcademicYears,
  });

  useEffect(() => {
    const first = childrenQuery.data?.[0];
    if (first && studentId === null) {
      setStudentId(first.student.id);
    }
  }, [childrenQuery.data, studentId]);

  const activeChild = childrenQuery.data?.find((c) => c.student.id === studentId) ?? childrenQuery.data?.[0];
  const selectedYear =
    yearsQuery.data?.find((y) => y.id === yearId) ??
    yearsQuery.data?.find((y) => y.status === 'active') ??
    yearsQuery.data?.[0];

  const gradesQuery = useQuery({
    queryKey: ['child-grades', activeChild?.student.id, selectedYear?.id, periodId],
    queryFn: () =>
      api.getChildGrades(activeChild!.student.id, {
        academic_year_id: selectedYear?.id,
        period_id: periodId,
      }),
    enabled: Boolean(activeChild),
  });

  const markSeenMutation = useMutation({
    mutationFn: api.markChildSeen,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-children'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  useEffect(() => {
    if (activeChild && activeChild.unread_count > 0 && !markSeenMutation.isPending) {
      markSeenMutation.mutate(activeChild.student.id);
    }
  }, [activeChild?.student.id]);

  if (childrenQuery.isLoading) return <LoadingList rows={4} />;
  if (childrenQuery.isError) return <ErrorState onRetry={() => void childrenQuery.refetch()} />;
  if (!activeChild) {
    return (
      <EmptyState
        title="Aucun élève trouvé"
        description="Aucun enfant n’est actuellement associé à votre compte."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Notes par matière</h1>
          <p className="text-sm text-muted-foreground">
            Seules les notes confirmées par l’administration sont affichées.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {childrenQuery.data && childrenQuery.data.length > 1 ? (
            <Select
              aria-label="Sélectionner un enfant"
              value={activeChild.student.id}
              onChange={(e) => {
                const next = Number(e.target.value);
                setStudentId(next);
                setSearchParams({ student: String(next) });
              }}
              className="w-48"
            >
              {childrenQuery.data.map((c) => (
                <option key={c.student.id} value={c.student.id}>
                  {c.student.first_name} ({c.enrollment.classroom.name})
                </option>
              ))}
            </Select>
          ) : null}

          {activeChild.available_years.length > 1 ? (
            <Select
              aria-label="Année scolaire"
              value={selectedYear?.id ?? ''}
              onChange={(e) => {
                setYearId(Number(e.target.value));
                setPeriodId(undefined);
              }}
              className="w-36"
            >
              {activeChild.available_years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </div>

      {/* Onglets Trimestres */}
      {selectedYear ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {selectedYear.periods.map((p) => {
            const isActive = (periodId ?? gradesQuery.data?.period.id) === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodId(p.id)}
                className={cn(
                  'shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-border bg-card text-foreground hover:bg-secondary',
                )}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {gradesQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : gradesQuery.isError ? (
        <ErrorState onRetry={() => void gradesQuery.refetch()} />
      ) : !gradesQuery.data || gradesQuery.data.subjects.length === 0 ? (
        <EmptyState
          title="Aucune matière configurée"
          description="Les notes de ce trimestre apparaîtront dès leur validation."
        />
      ) : (
        <>
          {/* Bandeau moyenne générale */}
          <Card className="border-primary/20 bg-primary-soft/30">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Moyenne générale · {gradesQuery.data.period.name}
                </p>
                <p className="text-2xl font-bold text-primary">
                  {gradesQuery.data.overall_average !== null
                    ? `${formatGrade(gradesQuery.data.overall_average)} / 20`
                    : 'En attente'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">
                  {getAppreciation(gradesQuery.data.overall_average)}
                </p>
                {gradesQuery.data.is_provisional ? (
                  <p className="text-xs text-muted-foreground">
                    Moyenne provisoire (certaines matières n’ont pas encore de note).
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Liste des matières avec détail dépliable */}
          <div className="space-y-3">
            {gradesQuery.data.subjects.map((sub) => {
              const isOpen = expandedSubjectId === sub.subject.id || sub.grades.length > 0;
              const hasNew = sub.grades.some((g) => g.is_new);
              return (
                <Card key={sub.subject.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSubjectId((prev) =>
                        prev === sub.subject.id ? null : sub.subject.id,
                      )
                    }
                    className="flex w-full items-center justify-between gap-4 p-4 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-semibold text-foreground">{sub.subject.name}</p>
                        <Badge variant="neutral">Coeff. {sub.coefficient}</Badge>
                        {hasNew ? <Badge variant="accent">Nouveau</Badge> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {sub.grades.length} évaluation(s) · {getAppreciation(sub.average)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-lg font-bold text-primary">
                          {sub.average !== null ? formatGrade(sub.average) : '—'}
                          <span className="text-xs font-normal text-muted-foreground">/20</span>
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {isOpen ? (
                    <div className="border-t border-border bg-background/60 px-4 py-3">
                      {sub.grades.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Aucune note confirmée dans cette matière pour ce trimestre.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {sub.grades.map((g) => (
                            <div
                              key={g.assessment_id}
                              className="flex items-center justify-between gap-3 py-2.5 text-sm"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-medium text-foreground">{g.title}</p>
                                  <Badge variant="neutral">{evaluationTypeLabels[g.type]}</Badge>
                                  {g.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                                </div>
                                <p className="text-xs text-muted-foreground">{formatDate(g.date)}</p>
                              </div>
                              <div className="shrink-0 font-semibold">
                                {g.is_absent ? (
                                  <StatusBadge status="absence" />
                                ) : (
                                  <span className="text-foreground">
                                    {formatGrade(g.value)} / {g.max}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
