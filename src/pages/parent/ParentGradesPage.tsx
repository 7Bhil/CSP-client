import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, FileText } from 'lucide-react';
import { api } from '@/api/services';
import { cn, formatDate, formatGrade, getAppreciation } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Badge, Select, StatusBadge } from '@/components/ui/primitives';
import { FadeInUp } from '@/components/ui/motion';
import { CSP_EASE } from '@/components/ui/motionConstants';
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
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<number, boolean>>({});
  const seenSentRef = useRef<Set<number>>(new Set());

  const childrenQuery = useQuery({
    queryKey: ['my-children'],
    queryFn: api.getMyChildren,
  });

  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: api.getAcademicYears,
  });

  const activeChild =
    childrenQuery.data?.find((c) => c.student.id === studentId) ?? childrenQuery.data?.[0];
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

  const { mutate: markSeen } = useMutation({
    mutationFn: api.markChildSeen,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-children'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const activeStudentId = activeChild?.student.id;
  const activeUnreadCount = activeChild?.unread_count ?? 0;

  useEffect(() => {
    if (activeStudentId && activeUnreadCount > 0 && !seenSentRef.current.has(activeStudentId)) {
      seenSentRef.current.add(activeStudentId);
      markSeen(activeStudentId);
    }
  }, [activeStudentId, activeUnreadCount, markSeen]);

  if (childrenQuery.isLoading) return <LoadingList rows={4} />;
  if (childrenQuery.isError) return <ErrorState onRetry={() => void childrenQuery.refetch()} />;
  if (!activeChild || !childrenQuery.data) {
    return (
      <EmptyState
        icon={<BookOpen className="h-6 w-6" />}
        title="Aucun élève trouvé"
        description="Aucun enfant n’est actuellement associé à votre compte."
      />
    );
  }

  const activePeriodId = periodId ?? gradesQuery.data?.period.id;
  const overall = gradesQuery.data?.overall_average ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <FadeInUp className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-primary">Relevé détaillé</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Notes par trimestre et matière
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

            <Link
              to={`/parent/bulletins?student=${activeChild.student.id}`}
              className={buttonClasses({ variant: 'outline', size: 'sm' })}
            >
              <FileText className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              Voir le bulletin A4
            </Link>
          </div>
        </div>

        {/* Sélecteur d'enfant si fratrie */}
        {childrenQuery.data.length > 1 ? (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {childrenQuery.data.map((c) => {
              const selected = c.student.id === activeChild.student.id;
              return (
                <button
                  key={c.student.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setStudentId(c.student.id);
                    setSearchParams({ student: String(c.student.id) });
                  }}
                  className={cn(
                    'relative shrink-0 rounded-xl border px-4 py-2 text-sm font-medium transition-colors',
                    selected
                      ? 'border-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/40',
                  )}
                >
                  {selected ? (
                    <motion.span
                      layoutId="parent-grades-child-pill"
                      transition={{ duration: 0.25, ease: CSP_EASE }}
                      className="absolute inset-0 rounded-xl bg-primary"
                    />
                  ) : null}
                  <span className="relative z-10">
                    {c.student.first_name} · {c.enrollment.classroom.name}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Onglets Trimestres segmentés */}
        {selectedYear ? (
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-card p-1.5">
            {selectedYear.periods.map((p) => {
              const isActive = activePeriodId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setPeriodId(p.id)}
                  className={cn(
                    'relative rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm',
                    isActive
                      ? 'text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="parent-grades-term-pill"
                      transition={{ duration: 0.28, ease: CSP_EASE }}
                      className="absolute inset-0 rounded-lg bg-accent shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10">{p.name}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </FadeInUp>

      {gradesQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : gradesQuery.isError ? (
        <ErrorState onRetry={() => void gradesQuery.refetch()} />
      ) : !gradesQuery.data || gradesQuery.data.subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Aucune matière configurée"
          description="Les notes de ce trimestre apparaîtront dès leur validation par la direction."
        />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${activeChild.student.id}-${gradesQuery.data.period.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: CSP_EASE }}
            className="space-y-5"
          >
            {/* Bandeau moyenne générale */}
            <div className="rounded-2xl border border-primary/20 bg-card p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {gradesQuery.data.period.name} · {activeChild.enrollment.classroom.name}
                    </span>
                    {gradesQuery.data.is_provisional ? (
                      <Badge variant="neutral">Provisoire</Badge>
                    ) : (
                      <Badge variant="success">Complet</Badge>
                    )}
                  </div>
                  <p className="font-mono text-3xl font-semibold tabular-nums text-primary">
                    {overall !== null ? `${formatGrade(overall)} / 20` : 'En attente de notes'}
                  </p>
                </div>

                <div className="space-y-1.5 sm:text-right sm:min-w-[220px]">
                  <p className="text-sm font-semibold text-foreground">
                    {getAppreciation(overall)}
                  </p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: overall !== null ? Math.min(1, Math.max(0, overall / 20)) : 0 }}
                      transition={{ duration: 0.5, ease: CSP_EASE }}
                      className="h-full w-full origin-left rounded-full bg-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Accordéons par matière */}
            <div className="space-y-3">
              {gradesQuery.data.subjects.map((sub) => {
                const defaultOpen = sub.grades.length > 0;
                const isOpen =
                  collapsedSubjects[sub.subject.id] !== undefined
                    ? !collapsedSubjects[sub.subject.id]
                    : defaultOpen;
                const hasNew = sub.grades.some((g) => g.is_new);

                return (
                  <div
                    key={sub.subject.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`subject-panel-${sub.subject.id}`}
                      onClick={() =>
                        setCollapsedSubjects((prev) => ({
                          ...prev,
                          [sub.subject.id]: isOpen,
                        }))
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-background/60"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold text-foreground">
                            {sub.subject.name}
                          </span>
                          <span className="rounded bg-secondary px-2 py-0.5 font-mono text-xs text-muted-foreground">
                            Coeff. {sub.coefficient}
                          </span>
                          {hasNew ? <Badge variant="accent">Nouveau</Badge> : null}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-secondary">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{
                                scaleX: sub.average !== null ? Math.min(1, Math.max(0, sub.average / 20)) : 0,
                              }}
                              transition={{ duration: 0.45, ease: CSP_EASE }}
                              className="h-full w-full origin-left rounded-full bg-primary"
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {sub.grades.length} évaluation(s) · {getAppreciation(sub.average)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <p className="font-mono text-xl font-semibold tabular-nums text-primary">
                          {sub.average !== null ? formatGrade(sub.average) : '—'}
                          <span className="text-xs font-normal text-muted-foreground">/20</span>
                        </p>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                          className="text-muted-foreground"
                          aria-hidden="true"
                        >
                          <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                        </motion.span>
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          id={`subject-panel-${sub.subject.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: CSP_EASE }}
                          className="overflow-hidden border-t border-border bg-background/60"
                        >
                          <div className="px-5 py-3">
                            {sub.grades.length === 0 ? (
                              <p className="py-2 text-xs text-muted-foreground">
                                Aucune note confirmée dans cette matière pour ce trimestre.
                              </p>
                            ) : (
                              <div className="divide-y divide-border">
                                {sub.grades.map((g) => (
                                  <div
                                    key={g.assessment_id}
                                    className="flex items-center justify-between gap-3 py-3 text-sm"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-medium text-foreground">{g.title}</p>
                                        <Badge variant="neutral">
                                          {evaluationTypeLabels[g.type]}
                                        </Badge>
                                        {g.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                                      </div>
                                      <p className="text-xs text-muted-foreground">
                                        {formatDate(g.date)}
                                      </p>
                                    </div>
                                    <div className="shrink-0">
                                      {g.is_absent ? (
                                        <StatusBadge status="absence" />
                                      ) : (
                                        <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                                          {formatGrade(g.value)}
                                          <span className="text-xs font-normal text-muted-foreground">
                                            /{g.max}
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
