import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { api } from '@/api/services';
import { formatGrade, getAppreciation } from '@/lib/utils';
import { Button, Card, CardContent, Select } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function ParentBulletinsPage() {
  const [searchParams] = useSearchParams();
  const initialStudent = searchParams.get('student') ? Number(searchParams.get('student')) : null;
  const [studentId, setStudentId] = useState<number | null>(initialStudent);
  const [periodId, setPeriodId] = useState<number | undefined>(undefined);

  const childrenQuery = useQuery({ queryKey: ['my-children'], queryFn: api.getMyChildren });
  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: api.getAcademicYears });
  const schoolQuery = useQuery({ queryKey: ['public-school'], queryFn: api.getPublicSchool });

  useEffect(() => {
    const first = childrenQuery.data?.[0];
    if (first && studentId === null) setStudentId(first.student.id);
  }, [childrenQuery.data, studentId]);

  const activeChild = childrenQuery.data?.find((c) => c.student.id === studentId) ?? childrenQuery.data?.[0];
  const activeYear = yearsQuery.data?.find((y) => y.status === 'active') ?? yearsQuery.data?.[0];

  const gradesQuery = useQuery({
    queryKey: ['child-grades-bulletin', activeChild?.student.id, periodId],
    queryFn: () => api.getChildGrades(activeChild!.student.id, { period_id: periodId }),
    enabled: Boolean(activeChild),
  });

  if (childrenQuery.isLoading) return <LoadingList rows={4} />;
  if (childrenQuery.isError) return <ErrorState onRetry={() => void childrenQuery.refetch()} />;
  if (!activeChild) {
    return (
      <EmptyState
        title="Aucun bulletin disponible"
        description="Aucun enfant n’est rattaché à votre compte."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Bulletins scolaires</h1>
          <p className="text-sm text-muted-foreground">
            Aperçu officiel au format A4, prêt pour l’impression ou l’export PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {childrenQuery.data && childrenQuery.data.length > 1 ? (
            <Select
              value={activeChild.student.id}
              onChange={(e) => setStudentId(Number(e.target.value))}
              className="w-48"
            >
              {childrenQuery.data.map((c) => (
                <option key={c.student.id} value={c.student.id}>
                  {c.student.first_name} {c.student.last_name}
                </option>
              ))}
            </Select>
          ) : null}

          {activeYear ? (
            <Select
              value={periodId ?? gradesQuery.data?.period.id ?? ''}
              onChange={(e) => setPeriodId(Number(e.target.value))}
              className="w-40"
            >
              {activeYear.periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          ) : null}

          <Button variant="primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Télécharger / Imprimer PDF
          </Button>
        </div>
      </div>

      {gradesQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : gradesQuery.isError || !gradesQuery.data ? (
        <ErrorState onRetry={() => void gradesQuery.refetch()} />
      ) : (
        /* Modèle officiel A4 */
        <Card className="print-a4 mx-auto max-w-4xl border-border bg-card">
          <CardContent className="p-6 sm:p-10 space-y-6">
            {/* En-tête officiel */}
            <div className="flex flex-col gap-4 border-b-2 border-primary pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <img
                  src={schoolQuery.data?.logo_url ?? '/logo-college.jpg'}
                  alt="Logo établissement"
                  className="h-16 w-16 rounded-lg border border-border object-contain p-1"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    République du Bénin
                  </p>
                  <h2 className="text-xl font-bold text-primary">
                    {schoolQuery.data?.name ?? 'Complexe Scolaire Protestant'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Bulletin scolaire · Année {activeChild.enrollment.academic_year.label}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm font-bold uppercase text-accent">
                  {gradesQuery.data.period.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Classe : {activeChild.enrollment.classroom.name}
                </p>
              </div>
            </div>

            {/* Identité élève */}
            <div className="grid gap-3 rounded-lg border border-border bg-background p-4 sm:grid-cols-4 text-sm">
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Nom et prénoms</p>
                <p className="font-bold text-foreground">
                  {activeChild.student.last_name} {activeChild.student.first_name}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Matricule</p>
                <p className="font-mono font-semibold text-foreground">
                  {activeChild.student.matricule}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Classe</p>
                <p className="font-semibold text-foreground">
                  {activeChild.enrollment.classroom.name}
                </p>
              </div>
            </div>

            {/* Tableau par matière */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/70 text-left text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3 font-semibold">Matière</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Coeff.</th>
                    <th className="py-2.5 px-3 font-semibold">Notes (/20)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Moyenne</th>
                    <th className="py-2.5 px-3 font-semibold">Appréciation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {gradesQuery.data.subjects.map((sub) => (
                    <tr key={sub.subject.id}>
                      <td className="py-3 px-3 font-medium text-foreground">{sub.subject.name}</td>
                      <td className="py-3 px-3 text-center font-mono">{sub.coefficient}</td>
                      <td className="py-3 px-3 text-xs text-muted-foreground">
                        {sub.grades.length > 0
                          ? sub.grades
                              .map((g) => (g.is_absent ? 'Abs.' : formatGrade(g.value)))
                              .join(' · ')
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-primary">
                        {sub.average !== null ? formatGrade(sub.average) : '—'}
                      </td>
                      <td className="py-3 px-3 text-xs text-muted-foreground">
                        {getAppreciation(sub.average)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Synthèse & statistiques */}
            <div className="grid gap-4 rounded-lg border border-primary/25 bg-primary-soft/25 p-4 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Moyenne générale</p>
                <p className="text-2xl font-bold text-primary">
                  {gradesQuery.data.overall_average !== null
                    ? `${formatGrade(gradesQuery.data.overall_average)} / 20`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Appréciation générale</p>
                <p className="font-semibold text-foreground">
                  {getAppreciation(gradesQuery.data.overall_average)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Statut du bulletin</p>
                <p className="font-medium text-accent">
                  {gradesQuery.data.is_provisional ? 'Provisoire (en cours de saisie)' : 'Définitif'}
                </p>
              </div>
            </div>

            {/* Zone de signature */}
            <div className="grid gap-6 pt-4 sm:grid-cols-2 text-xs text-muted-foreground">
              <div className="rounded-lg border border-dashed border-border p-4 min-h-[84px]">
                <p className="font-semibold text-foreground">Visa du professeur principal</p>
              </div>
              <div className="rounded-lg border border-dashed border-border p-4 min-h-[84px]">
                <p className="font-semibold text-foreground">Cachet et signature de la Direction</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
