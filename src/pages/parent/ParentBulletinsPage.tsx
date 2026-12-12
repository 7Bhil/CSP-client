import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Printer, Search } from 'lucide-react';
import { api } from '@/api/services';
import { CSP_DATA } from '@/data/cspData';
import { cn, formatGrade, getAppreciation } from '@/lib/utils';
import { Badge, Button, Input } from '@/components/ui/primitives';
import { FadeInUp } from '@/components/ui/motion';
import { CSP_EASE } from '@/components/ui/motionConstants';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function ParentBulletinsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudent = searchParams.get('student') ? Number(searchParams.get('student')) : null;
  const [studentId, setStudentId] = useState<number | null>(initialStudent);
  const [familyName, setFamilyName] = useState('');
  const [periodId, setPeriodId] = useState<number | undefined>(undefined);

  const childrenQuery = useQuery({ queryKey: ['my-children'], queryFn: api.getMyChildren });
  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: api.getAcademicYears });
  const schoolQuery = useQuery({ queryKey: ['public-school'], queryFn: api.getPublicSchool });

  const normalizedFamilyName = familyName.trim().toLowerCase();
  const filteredChildren = (childrenQuery.data ?? []).filter((c) =>
    normalizedFamilyName
      ? c.student.last_name.toLowerCase().includes(normalizedFamilyName)
      : true,
  );

  const activeChild =
    filteredChildren.find((c) => c.student.id === studentId) ?? filteredChildren[0];
  const activeYear = yearsQuery.data?.find((y) => y.status === 'active') ?? yearsQuery.data?.[0];

  const gradesQuery = useQuery({
    queryKey: ['child-grades-bulletin', activeChild?.student.id, periodId],
    queryFn: () => api.getChildGrades(activeChild!.student.id, { period_id: periodId }),
    enabled: Boolean(activeChild),
  });

  if (childrenQuery.isLoading) return <LoadingList rows={4} />;
  if (childrenQuery.isError) return <ErrorState onRetry={() => void childrenQuery.refetch()} />;
  if (!childrenQuery.data || childrenQuery.data.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="Aucun bulletin disponible"
        description="Aucun enfant n’est actuellement associé à votre compte."
      />
    );
  }

  const activePeriodId = periodId ?? gradesQuery.data?.period.id;
  const totalCoefficients = (gradesQuery.data?.subjects ?? []).reduce(
    (sum, s) => (s.average !== null ? sum + s.coefficient : sum),
    0,
  );
  const totalWeightedPoints = (gradesQuery.data?.subjects ?? []).reduce(
    (sum, s) => (s.average !== null ? sum + s.average * s.coefficient : sum),
    0,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Barre de contrôle (masquée à l'impression) */}
      <FadeInUp className="no-print space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-primary">Document officiel</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Bulletins scolaires A4
            </h1>
          </div>
          <Button variant="primary" size="md" onClick={() => window.print()}>
            <Printer className="h-4 w-4" strokeWidth={1.75} />
            Télécharger / Imprimer en PDF
          </Button>
        </div>

        {/* Recherche par nom de famille */}
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            aria-label="Rechercher un bulletin par nom de famille"
            placeholder="Entrer le nom de famille..."
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Sélecteur d'enfant si fratrie */}
        {filteredChildren.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {filteredChildren.map((c) => {
              const selected = c.student.id === activeChild?.student.id;
              return (
                <button
                  key={c.student.id}
                  type="button"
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
                      layoutId="parent-bulletin-child-pill"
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

        {/* Sélecteur de trimestre */}
        {activeYear ? (
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-card p-1.5">
            {activeYear.periods.map((p) => {
              const isActive = activePeriodId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodId(p.id)}
                  className={cn(
                    'relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                    isActive
                      ? 'text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="parent-bulletin-term-pill"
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

      {/* Modèle officiel A4 */}
      {!activeChild ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Aucun élève trouvé"
          description="Aucun bulletin ne correspond à ce nom de famille."
        />
      ) : gradesQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : gradesQuery.isError || !gradesQuery.data ? (
        <ErrorState onRetry={() => void gradesQuery.refetch()} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.article
            key={`${activeChild.student.id}-${gradesQuery.data.period.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: CSP_EASE }}
            className="print-a4 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
          >
            <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
            <div className="p-6 sm:p-10 space-y-6">
              {/* En-tête officiel */}
              <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={schoolQuery.data?.logo_url ?? '/logo-college.jpg'}
                    alt="Logo Complexe Scolaire Protestant"
                    className="h-16 w-16 rounded-xl border border-border bg-card object-contain p-1"
                  />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      République du Bénin · {CSP_DATA.location.postalBox}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-primary sm:text-2xl">
                      {schoolQuery.data?.name ?? CSP_DATA.school.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Bulletin de notes officiel · Année {activeChild.enrollment.academic_year.label}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <p className="font-display text-lg font-semibold text-accent">
                    {gradesQuery.data.period.name}
                  </p>
                  <Badge variant={gradesQuery.data.is_provisional ? 'neutral' : 'success'}>
                    {gradesQuery.data.is_provisional ? 'Bulletin provisoire' : 'Bulletin définitif'}
                  </Badge>
                </div>
              </header>

              {/* Identité élève */}
              <div className="grid gap-4 rounded-xl border border-border bg-background p-4 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Nom de famille</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {activeChild.student.last_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Prénoms</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {activeChild.student.first_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Classe</p>
                  <p className="mt-0.5 font-semibold text-primary">
                    {activeChild.enrollment.classroom.name}
                  </p>
                </div>
              </div>

              {/* Vue mobile lisible sans défilement horizontal (masquée sur desktop & print) */}
              <div className="space-y-2.5 sm:hidden print:hidden">
                {gradesQuery.data.subjects.map((sub) => (
                  <div
                    key={sub.subject.id}
                    className="rounded-xl border border-border bg-background p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{sub.subject.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Coeff. {sub.coefficient} · {getAppreciation(sub.average)}
                        </p>
                      </div>
                      <p className="font-mono text-lg font-semibold tabular-nums text-primary shrink-0">
                        {sub.average !== null ? formatGrade(sub.average) : '—'}
                        <span className="text-xs font-normal text-muted-foreground">/20</span>
                      </p>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      Notes :{' '}
                      {sub.grades.length > 0
                        ? sub.grades
                            .map((g) => (g.is_absent ? 'Abs.' : formatGrade(g.value)))
                            .join(' · ')
                        : 'Aucune'}
                    </p>
                  </div>
                ))}
              </div>

              {/* Tableau officiel A4 (desktop et impression PDF) */}
              <div className="hidden sm:block print:block overflow-x-auto rounded-xl border border-border">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-secondary/70 text-left text-xs text-muted-foreground">
                      <th className="py-3 px-4 font-semibold">Matière</th>
                      <th className="py-3 px-3 font-semibold text-center">Coeff.</th>
                      <th className="py-3 px-3 font-semibold">Notes (/20)</th>
                      <th className="py-3 px-3 font-semibold text-right">Moyenne</th>
                      <th className="py-3 px-3 font-semibold text-right">Points</th>
                      <th className="py-3 px-4 font-semibold">Appréciation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {gradesQuery.data.subjects.map((sub) => {
                      const weighted =
                        sub.average !== null
                          ? Math.round(sub.average * sub.coefficient * 100) / 100
                          : null;
                      return (
                        <tr key={sub.subject.id}>
                          <td className="py-3 px-4 font-medium text-foreground">
                            {sub.subject.name}
                          </td>
                          <td className="py-3 px-3 text-center font-mono tabular-nums">
                            {sub.coefficient}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-muted-foreground">
                            {sub.grades.length > 0
                              ? sub.grades
                                  .map((g) => (g.is_absent ? 'Abs.' : formatGrade(g.value)))
                                  .join(' · ')
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-primary">
                            {sub.average !== null ? formatGrade(sub.average) : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-foreground">
                            {weighted !== null ? formatGrade(weighted) : '—'}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground">
                            {getAppreciation(sub.average)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border bg-background font-semibold">
                      <td className="py-3 px-4 text-foreground">Total pondéré</td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums">
                        {totalCoefficients}
                      </td>
                      <td className="py-3 px-3" />
                      <td className="py-3 px-3" />
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-foreground">
                        {totalCoefficients > 0
                          ? formatGrade(Math.round(totalWeightedPoints * 100) / 100)
                          : '—'}
                      </td>
                      <td className="py-3 px-4" />
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Synthèse trimestrielle */}
              <div className="grid gap-4 rounded-xl border border-primary/25 bg-primary-soft/30 p-5 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Moyenne générale</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-primary">
                    {gradesQuery.data.overall_average !== null
                      ? `${formatGrade(gradesQuery.data.overall_average)} / 20`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Appréciation du conseil</p>
                  <p className="mt-1 font-semibold text-foreground">
                    {getAppreciation(gradesQuery.data.overall_average)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Établissement</p>
                  <p className="mt-1 text-xs text-muted-foreground">{CSP_DATA.location.address}</p>
                </div>
              </div>

              {/* Zones de visas */}
              <div className="grid gap-6 pt-2 sm:grid-cols-2 text-xs text-muted-foreground">
                <div className="rounded-xl border border-dashed border-border p-4 min-h-[88px]">
                  <p className="font-semibold text-foreground">Visa du professeur principal</p>
                </div>
                <div className="rounded-xl border border-dashed border-border p-4 min-h-[88px]">
                  <p className="font-semibold text-foreground">Cachet et signature de la Direction</p>
                </div>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      )}
    </div>
  );
}
