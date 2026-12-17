import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Printer, Search } from 'lucide-react';
import { api } from '@/api/services';
import { cn } from '@/lib/utils';
import { BulletinA4Sheet } from '@/components/bulletins/BulletinA4Sheet';
import { Button, Input } from '@/components/ui/primitives';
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
          <Button
            variant="primary"
            size="md"
            disabled={!activeChild || gradesQuery.isLoading || gradesQuery.isError || !gradesQuery.data}
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
            placeholder="Entrer le nom de famille…"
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
                  aria-pressed={isActive}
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
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${activeChild.student.id}-${gradesQuery.data.period.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: CSP_EASE }}
          >
            <BulletinA4Sheet
              bulletin={gradesQuery.data}
              school={schoolQuery.data}
              classroomName={activeChild.enrollment.classroom.name}
              academicYearLabel={activeChild.enrollment.academic_year.label}
            />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
