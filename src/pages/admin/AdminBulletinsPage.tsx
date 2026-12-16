import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, FileText, Printer, Search, Users } from 'lucide-react';
import { api } from '@/api/services';
import { formatGrade, getAppreciation } from '@/lib/utils';
import { BulletinA4Sheet } from '@/components/bulletins/BulletinA4Sheet';
import { Badge, Button, Card, CardContent, Input, Select } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function AdminBulletinsPage() {
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [familyName, setFamilyName] = useState('');
  const [previewStudentId, setPreviewStudentId] = useState<number | null>(null);
  const [printMode, setPrintMode] = useState<'all' | 'single'>('all');
  const [pendingPrint, setPendingPrint] = useState<'all' | 'single' | null>(null);

  const classroomsQuery = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
  });
  const yearsQuery = useQuery({
    queryKey: ['academic-years'],
    queryFn: api.getAcademicYears,
  });
  const schoolQuery = useQuery({
    queryKey: ['public-school'],
    queryFn: api.getPublicSchool,
  });

  const classrooms = classroomsQuery.data?.data ?? [];
  const activeClassroomId = selectedClassroomId
    ? Number(selectedClassroomId)
    : (classrooms[0]?.id ?? null);

  const activeYear = yearsQuery.data?.find((y) => y.status === 'active') ?? yearsQuery.data?.[0];
  const periods = activeYear?.periods ?? [];
  const activePeriodId = selectedPeriodId
    ? Number(selectedPeriodId)
    : (periods.find((p) => p.status === 'open')?.id ?? periods[0]?.id ?? undefined);

  const bulletinsQuery = useQuery({
    queryKey: ['admin-classroom-bulletins', activeClassroomId, activePeriodId],
    queryFn: () =>
      api.getClassroomBulletins(activeClassroomId!, {
        period_id: activePeriodId,
      }),
    enabled: Boolean(activeClassroomId),
  });

  const allBulletins = bulletinsQuery.data ?? [];
  const normalizedFamilyName = familyName.trim().toLowerCase();
  const filteredBulletins = allBulletins.filter((b) =>
    normalizedFamilyName ? b.student.last_name.toLowerCase().includes(normalizedFamilyName) : true,
  );

  const previewBulletin =
    filteredBulletins.find((b) => b.student.id === previewStudentId) ?? filteredBulletins[0] ?? null;

  const singlePrintBulletin =
    allBulletins.find((b) => b.student.id === previewStudentId) ?? previewBulletin;

  const classStats = allBulletins[0]?.class_stats;

  useEffect(() => {
    if (!pendingPrint) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        window.print();
        setPendingPrint(null);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [pendingPrint, printMode, previewStudentId]);

  const triggerPrintAll = () => {
    setPrintMode('all');
    setPendingPrint('all');
  };

  const triggerPrintSingle = (studentId: number) => {
    setPreviewStudentId(studentId);
    setPrintMode('single');
    setPendingPrint('single');
  };

  return (
    <div className="space-y-6">
      {/* Barre de contrôle (masquée à l'impression) */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Bulletins scolaires (Administration)
          </h1>
          <p className="text-sm text-muted-foreground">
            Aperçu officiel, classement de classe et export PDF A4 individuel ou par classe.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-48">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <Input
              type="search"
              aria-label="Rechercher par nom de famille"
              placeholder="Nom de famille..."
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Choisir une classe"
            value={activeClassroomId ? String(activeClassroomId) : ''}
            onChange={(e) => {
              setSelectedClassroomId(e.target.value);
              setPreviewStudentId(null);
            }}
            className="w-40"
          >
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Choisir un trimestre"
            value={activePeriodId ? String(activePeriodId) : ''}
            onChange={(e) => setSelectedPeriodId(e.target.value)}
            className="w-40"
          >
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Button
            variant="primary"
            onClick={triggerPrintAll}
            disabled={allBulletins.length === 0}
          >
            <Printer className="h-4 w-4" />
            Exporter la classe ({allBulletins.length})
          </Button>
        </div>
      </div>

      {/* Statistiques synthétiques de la classe (écran uniquement) */}
      {classStats && allBulletins.length > 0 ? (
        <div className="no-print grid gap-3 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Effectif classé
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-foreground">
                {classStats.ranked_students} / {classStats.total_students}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Moyenne de classe</p>
              <p className="mt-1 font-mono text-xl font-bold text-primary">
                {classStats.class_average !== null
                  ? `${formatGrade(classStats.class_average)} / 20`
                  : '—'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Meilleure moyenne</p>
              <p className="mt-1 font-mono text-xl font-bold text-success">
                {classStats.highest_average !== null
                  ? `${formatGrade(classStats.highest_average)} / 20`
                  : '—'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Plus faible moyenne</p>
              <p className="mt-1 font-mono text-xl font-bold text-warning">
                {classStats.lowest_average !== null
                  ? `${formatGrade(classStats.lowest_average)} / 20`
                  : '—'}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Liste + Aperçu écran (masqués à l'impression) */}
      <div className="no-print">
        {classroomsQuery.isLoading || bulletinsQuery.isLoading ? (
          <LoadingList rows={4} />
        ) : classroomsQuery.isError || bulletinsQuery.isError ? (
          <ErrorState onRetry={() => void bulletinsQuery.refetch()} />
        ) : filteredBulletins.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="Aucun bulletin dans cette sélection"
            description={
              normalizedFamilyName
                ? 'Aucun élève ne correspond à ce nom de famille.'
                : 'Sélectionnez une classe contenant des élèves inscrits.'
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              {filteredBulletins.map((b) => {
                const isSelected = previewBulletin?.student.id === b.student.id;
                const rankLabel =
                  b.class_stats?.rank != null
                    ? `${b.class_stats.rank}${b.class_stats.rank === 1 ? 'er' : 'e'} / ${b.class_stats.total_students}`
                    : 'Non classé';
                return (
                  <Card
                    key={b.student.id}
                    className={isSelected ? 'border-primary ring-1 ring-primary/30' : undefined}
                  >
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-foreground">
                            {b.student.last_name} {b.student.first_name}
                          </p>
                          <Badge variant="primary">{rankLabel}</Badge>
                          <Badge variant={b.overall_average !== null ? 'success' : 'neutral'}>
                            {b.overall_average !== null
                              ? `${formatGrade(b.overall_average)} / 20`
                              : 'En attente de notes'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Matricule : {b.student.matricule} · {b.classroom_name ?? '—'} ·{' '}
                          {getAppreciation(b.overall_average)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant={isSelected ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setPreviewStudentId(b.student.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Aperçu A4
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => triggerPrintSingle(b.student.id)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          PDF
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {previewBulletin ? (
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Aperçu du bulletin officiel A4 — {previewBulletin.student.last_name}{' '}
                  {previewBulletin.student.first_name}
                </h2>
                <BulletinA4Sheet bulletin={previewBulletin} school={schoolQuery.data} />
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Zone dédiée à l'impression PDF A4 (1 bulletin par page si export classe complète) */}
      <div className="hidden print:block" data-testid="admin-bulletins-print-area">
        {(printMode === 'single' && singlePrintBulletin ? [singlePrintBulletin] : allBulletins).map(
          (b) => (
            <div key={b.student.id} className="print-page-break">
              <BulletinA4Sheet bulletin={b} school={schoolQuery.data} />
            </div>
          ),
        )}
      </div>
    </div>
  );
}
