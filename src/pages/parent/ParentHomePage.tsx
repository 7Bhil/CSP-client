import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  GraduationCap,
  Megaphone,
} from 'lucide-react';
import { isEndpointUnavailableError } from '@/api/errorMessages';
import { api } from '@/api/services';
import { cn, formatDate, formatGrade, getAppreciation } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Badge, StatusBadge } from '@/components/ui/primitives';
import { FadeInUp, StaggerContainer, StaggerItem } from '@/components/ui/motion';
import { CSP_EASE } from '@/components/ui/motionConstants';
import { EmptyState, ErrorState, LoadingCards, LoadingList } from '@/components/ui/states';

const evalTypeLabels = {
  interrogation: 'Interrogation',
  devoir: 'Devoir',
  composition: 'Composition',
};

export function ParentHomePage() {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const childrenQuery = useQuery({
    queryKey: ['my-children'],
    queryFn: api.getMyChildren,
  });

  const activeChild =
    childrenQuery.data?.find((c) => c.student.id === selectedStudentId) ?? childrenQuery.data?.[0];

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
  if (!childrenQuery.data || childrenQuery.data.length === 0 || !activeChild) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-6 w-6" />}
        title="Aucun enfant rattaché"
        description="Contactez le secrétariat du Complexe Scolaire Protestant pour associer vos enfants à votre compte parent."
      />
    );
  }

  const latestGrades = (gradesQuery.data?.subjects ?? [])
    .flatMap((s) =>
      s.grades.map((g) => ({
        ...g,
        subjectName: s.subject.name,
        subjectCode: s.subject.code,
        coefficient: s.coefficient,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const overall = gradesQuery.data?.overall_average ?? null;
  const evaluatedSubjectsCount = (gradesQuery.data?.subjects ?? []).filter(
    (s) => s.average !== null,
  ).length;
  const totalSubjectsCount = gradesQuery.data?.subjects.length ?? 0;
  const latestAnnouncement = announcementsQuery.data?.[0];
  const attendanceUnavailable =
    attendanceQuery.isError && isEndpointUnavailableError(attendanceQuery.error);
  const announcementsUnavailable =
    announcementsQuery.isError && isEndpointUnavailableError(announcementsQuery.error);

  const handleChildTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const list = childrenQuery.data ?? [];
    if (list.length <= 1) return;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % list.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + list.length) % list.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = list.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const target = list[nextIndex];
    if (target) {
      setSelectedStudentId(target.student.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* En-tête + Sélecteur d'enfant mobile-first */}
      <FadeInUp className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-primary">Espace famille</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Suivi de vos enfants
            </h1>
          </div>
          {gradesQuery.data?.period ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
              {gradesQuery.data.period.name} · {activeChild.enrollment.academic_year.label}
            </span>
          ) : null}
        </div>

        {/* Onglets enfants animés */}
        <div
          className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          role="tablist"
          aria-label="Sélectionner un enfant"
        >
          {childrenQuery.data.map((child, idx) => {
            const isSelected = child.student.id === activeChild.student.id;
            const initials = `${child.student.first_name[0] ?? ''}${child.student.last_name[0] ?? ''}`;
            return (
              <button
                key={child.student.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedStudentId(child.student.id)}
                onKeyDown={(e) => handleChildTabKeyDown(e, idx)}
                className={cn(
                  'relative flex shrink-0 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                  isSelected
                    ? 'border-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:border-primary/40',
                )}
              >
                {isSelected ? (
                  <motion.span
                    layoutId="parent-home-child-pill"
                    transition={{ duration: 0.3, ease: CSP_EASE }}
                    className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                  />
                ) : null}
                <span
                  className={cn(
                    'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold',
                    isSelected
                      ? 'bg-primary-foreground/15 text-primary-foreground'
                      : 'bg-primary-soft text-primary',
                  )}
                >
                  {initials}
                </span>
                <div className="relative z-10 min-w-0">
                  <p className="text-sm font-semibold leading-tight">
                    {child.student.first_name} {child.student.last_name}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-xs',
                      isSelected ? 'text-primary-foreground/85' : 'text-muted-foreground',
                    )}
                  >
                    {child.enrollment.classroom.name}
                  </p>
                </div>
                {child.unread_count > 0 ? (
                  <span
                    className={cn(
                      'relative z-10 ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      isSelected
                        ? 'bg-card text-primary'
                        : 'bg-accent-soft text-accent',
                    )}
                  >
                    Nouveau ({child.unread_count})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </FadeInUp>

      {/* Contenu animé par enfant sélectionné */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeChild.student.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: CSP_EASE }}
          className="space-y-8"
        >
          {/* Carte synthèse principale de l'élève */}
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="h-1 w-full bg-primary" aria-hidden="true" />
            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {activeChild.student.matricule}
                  </span>
                  <StatusBadge status={activeChild.student.status} />
                  {gradesQuery.data?.is_provisional ? (
                    <Badge variant="neutral">Moyenne provisoire</Badge>
                  ) : null}
                </div>

                <div className="flex items-baseline gap-3">
                  <p className="font-mono text-4xl font-semibold tabular-nums text-primary sm:text-5xl">
                    {overall !== null ? formatGrade(overall) : '—'}
                  </p>
                  <span className="text-base text-muted-foreground">/ 20</span>
                </div>

                <div className="space-y-1.5 max-w-md">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{getAppreciation(overall)}</span>
                    <span className="font-mono text-muted-foreground">
                      {evaluatedSubjectsCount}/{totalSubjectsCount} matières notées
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: overall !== null ? Math.min(1, Math.max(0, overall / 20)) : 0 }}
                      transition={{ duration: 0.55, ease: CSP_EASE }}
                      className="h-full w-full origin-left rounded-full bg-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                <Link
                  to={`/parent/notes?student=${activeChild.student.id}`}
                  className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full justify-between' })}
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    Consulter toutes les notes
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link
                  to={`/parent/bulletins?student=${activeChild.student.id}`}
                  className={buttonClasses({ variant: 'outline', size: 'lg', className: 'w-full justify-between' })}
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    Bulletin officiel A4 (PDF)
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Dernières notes confirmées */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  Dernières notes confirmées
                </h2>
                <p className="text-xs text-muted-foreground">
                  Notes validées par la direction pour {activeChild.student.first_name}
                </p>
              </div>
              <Link
                to={`/parent/notes?student=${activeChild.student.id}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Tout voir
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>

            {gradesQuery.isLoading ? (
              <LoadingList rows={3} />
            ) : latestGrades.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title="Aucune note publiée pour le moment"
                description="Les résultats apparaîtront ici dès leur confirmation par l’administration."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <StaggerContainer className="divide-y divide-border" stagger={0.06}>
                  {latestGrades.map((item) => (
                    <StaggerItem key={`${item.assessment_id}-${item.title}`}>
                      <Link
                        to={`/parent/notes?student=${activeChild.student.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-background/70"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {item.subjectName}
                            </span>
                            <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                              Coeff. {item.coefficient}
                            </span>
                            {item.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {evalTypeLabels[item.type]} · {item.title} · {formatDate(item.date)}
                          </p>
                          {!item.is_absent && item.value !== null ? (
                            <div className="h-1 w-full max-w-[200px] overflow-hidden rounded-full bg-secondary">
                              <motion.div
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: Math.min(1, Math.max(0, item.value / 20)) }}
                                transition={{ duration: 0.45, ease: CSP_EASE }}
                                className="h-full w-full origin-left rounded-full bg-primary"
                              />
                            </div>
                          ) : null}
                        </div>

                        <div className="shrink-0 text-right">
                          {item.is_absent ? (
                            <StatusBadge status="absence" />
                          ) : (
                            <p className="font-mono text-xl font-semibold tabular-nums text-foreground">
                              {formatGrade(item.value)}
                              <span className="text-xs font-normal text-muted-foreground">/20</span>
                            </p>
                          )}
                        </div>
                      </Link>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            )}
          </section>

          {/* Vie scolaire : Absences validées & Dernière annonce */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-accent" strokeWidth={1.75} />
                  <h2 className="text-base font-semibold text-foreground">
                    Absences et retards
                  </h2>
                </div>
                <Link
                  to="/parent/absences"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Historique complet
                </Link>
              </div>

              {attendanceUnavailable ? (
                <div className="rounded-xl border border-dashed border-accent/30 bg-accent-soft/30 p-4 text-sm text-muted-foreground">
                  Le suivi des absences et retards sera bientôt disponible sur ce serveur.
                </div>
              ) : attendanceQuery.data && attendanceQuery.data.length > 0 ? (
                <div className="space-y-2.5">
                  {attendanceQuery.data.slice(0, 3).map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{formatDate(rec.date)}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {rec.reason ?? 'Aucun motif précisé'}
                        </p>
                      </div>
                      <StatusBadge status={rec.type} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-background/60 p-4 text-sm text-muted-foreground">
                  Aucune absence ni retard validé pour {activeChild.student.first_name}.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-primary" strokeWidth={1.75} />
                  <h2 className="text-base font-semibold text-foreground">
                    Annonce de la direction
                  </h2>
                </div>
                <Link
                  to="/parent/annonces"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Toutes les annonces
                </Link>
              </div>

              {announcementsUnavailable ? (
                <div className="rounded-xl border border-dashed border-accent/30 bg-accent-soft/30 p-4 text-sm text-muted-foreground">
                  Les annonces de la direction seront bientôt disponibles sur ce serveur.
                </div>
              ) : latestAnnouncement ? (
                <div className="rounded-xl border border-border bg-background p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {latestAnnouncement.title}
                    </p>
                    {latestAnnouncement.is_new ? <Badge variant="accent">Nouveau</Badge> : null}
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {latestAnnouncement.summary}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Publiée le {formatDate(latestAnnouncement.published_at)}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-background/60 p-4 text-sm text-muted-foreground">
                  Aucune annonce publiée pour le moment.
                </div>
              )}
            </div>
          </section>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
