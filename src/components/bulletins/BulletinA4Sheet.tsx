import type { ChildGrades, School } from '@/api/types';
import { CSP_DATA } from '@/data/cspData';
import { cn, formatGrade, getAppreciation } from '@/lib/utils';
import { Badge } from '@/components/ui/primitives';

function formatRank(rank: number | null, total: number): string {
  if (rank === null || total <= 0) return '—';
  const suffix = rank === 1 ? 'er' : 'e';
  return `${rank}${suffix} / ${total}`;
}

export interface BulletinA4SheetProps {
  bulletin: ChildGrades;
  school?: School | null;
  classroomName?: string;
  academicYearLabel?: string;
  className?: string;
}

export function BulletinA4Sheet({
  bulletin,
  school,
  classroomName,
  academicYearLabel,
  className,
}: BulletinA4SheetProps) {
  const totalCoefficients = bulletin.subjects.reduce(
    (sum, s) => (s.average !== null ? sum + s.coefficient : sum),
    0,
  );
  const totalWeightedPoints = bulletin.subjects.reduce(
    (sum, s) => (s.average !== null ? sum + s.average * s.coefficient : sum),
    0,
  );

  const resolvedClassroom = classroomName ?? bulletin.classroom_name ?? '—';
  const resolvedYear = academicYearLabel ?? bulletin.academic_year_label ?? '—';
  const stats = bulletin.class_stats;

  return (
    <article
      className={cn(
        'print-a4 overflow-hidden rounded-2xl border border-border bg-card shadow-sm',
        className,
      )}
    >
      <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
      <div className="p-6 sm:p-10 space-y-6">
        {/* En-tête officiel */}
        <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={school?.logo_url ?? '/logo-college.jpg'}
              alt="Logo Complexe Scolaire Protestant"
              className="h-16 w-16 rounded-xl border border-border bg-card object-contain p-1"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                République du Bénin · {CSP_DATA.location.postalBox}
              </p>
              <h2 className="font-display text-xl font-semibold text-primary sm:text-2xl">
                {school?.name ?? CSP_DATA.school.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                Bulletin de notes officiel · Année {resolvedYear}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right space-y-1">
            <p className="font-display text-lg font-semibold text-accent">
              {bulletin.period.name}
            </p>
            <Badge variant={bulletin.is_provisional ? 'neutral' : 'success'}>
              {bulletin.is_provisional ? 'Bulletin provisoire' : 'Bulletin définitif'}
            </Badge>
          </div>
        </header>

        {/* Identité élève (photo + nom, prénoms, matricule, classe — Section 7 du brief) */}
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center text-sm">
          {bulletin.student.photo_url ? (
            <img
              src={bulletin.student.photo_url}
              alt={`Photo de ${bulletin.student.first_name} ${bulletin.student.last_name}`}
              className="h-14 w-14 shrink-0 rounded-xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
            />
          ) : (
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-soft font-mono text-base font-semibold text-primary"
              aria-hidden="true"
            >
              {`${bulletin.student.first_name[0] ?? ''}${bulletin.student.last_name[0] ?? ''}`}
            </div>
          )}
          <div className="grid flex-1 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Nom de famille</p>
              <p className="mt-0.5 font-semibold text-foreground">{bulletin.student.last_name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Prénoms</p>
              <p className="mt-0.5 font-semibold text-foreground">{bulletin.student.first_name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Matricule</p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                {bulletin.student.matricule}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Classe</p>
              <p className="mt-0.5 font-semibold text-primary">{resolvedClassroom}</p>
            </div>
          </div>
        </div>

        {/* Vue mobile lisible sans défilement horizontal (masquée sur desktop & print) */}
        <div className="space-y-2.5 sm:hidden print:hidden">
          {bulletin.subjects.map((sub) => (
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
              {bulletin.subjects.map((sub) => {
                const weighted =
                  sub.average !== null
                    ? Math.round(sub.average * sub.coefficient * 100) / 100
                    : null;
                return (
                  <tr key={sub.subject.id}>
                    <td className="py-3 px-4 font-medium text-foreground">{sub.subject.name}</td>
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

        {/* Synthèse trimestrielle + Statistiques de classe (Section 7 du brief) */}
        <div className="grid gap-4 rounded-xl border border-primary/25 bg-primary-soft/30 p-5 sm:grid-cols-2 lg:grid-cols-5 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Moyenne générale</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-primary">
              {bulletin.overall_average !== null
                ? `${formatGrade(bulletin.overall_average)} / 20`
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Rang</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-accent">
              {stats ? formatRank(stats.rank, stats.total_students) : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Moyenne de classe</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-foreground">
              {stats?.class_average !== null && stats?.class_average !== undefined
                ? `${formatGrade(stats.class_average)} / 20`
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Meilleure / Plus faible</p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
              {stats?.highest_average !== null && stats?.highest_average !== undefined
                ? formatGrade(stats.highest_average)
                : '—'}{' '}
              /{' '}
              {stats?.lowest_average !== null && stats?.lowest_average !== undefined
                ? formatGrade(stats.lowest_average)
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Appréciation générale</p>
            <p className="mt-1 font-semibold text-foreground">
              {getAppreciation(bulletin.overall_average)}
            </p>
          </div>
        </div>

        {/* Zones de visas */}
        <div className="grid gap-4 pt-2 sm:grid-cols-3 text-xs text-muted-foreground">
          <div className="rounded-xl border border-dashed border-border p-4 min-h-[84px]">
            <p className="font-semibold text-foreground">Visa du professeur principal</p>
          </div>
          <div className="rounded-xl border border-dashed border-border p-4 min-h-[84px]">
            <p className="font-semibold text-foreground">Cachet et signature de la Direction</p>
          </div>
          <div className="rounded-xl border border-dashed border-border p-4 min-h-[84px]">
            <p className="font-semibold text-foreground">Signature des parents</p>
          </div>
        </div>
      </div>
    </article>
  );
}
