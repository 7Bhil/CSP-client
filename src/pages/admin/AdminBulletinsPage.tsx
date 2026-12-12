import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { api } from '@/api/services';
import { Badge, Button, Card, CardContent, Select } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function AdminBulletinsPage() {
  const [classroomId, setClassroomId] = useState('');
  const classroomsQuery = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
  });
  const studentsQuery = useQuery({
    queryKey: ['admin-bulletin-students', classroomId],
    queryFn: () =>
      api.getStudents({
        status: 'active',
        classroom_id: classroomId ? Number(classroomId) : undefined,
      }),
  });
  const schoolQuery = useQuery({ queryKey: ['public-school'], queryFn: api.getPublicSchool });

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Bulletins scolaires (Administration)
          </h1>
          <p className="text-sm text-muted-foreground">
            Vérification et impression / export PDF individuel ou par classe au format A4.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            aria-label="Filtrer par classe"
            value={classroomId}
            onChange={(e) => setClassroomId(e.target.value)}
            className="w-44"
          >
            <option value="">Toutes les classes</option>
            {(classroomsQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Exporter / Imprimer PDF
          </Button>
        </div>
      </div>

      {studentsQuery.isLoading ? (
        <LoadingList rows={4} />
      ) : studentsQuery.isError ? (
        <ErrorState onRetry={() => void studentsQuery.refetch()} />
      ) : !studentsQuery.data || studentsQuery.data.data.length === 0 ? (
        <EmptyState
          title="Aucun élève actif"
          description="Sélectionnez une classe contenant des élèves inscrits."
        />
      ) : (
        <div className="space-y-4">
          {studentsQuery.data.data.map((st) => (
            <Card key={st.id} className="print-a4">
              <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={schoolQuery.data?.logo_url ?? '/logo-college.jpg'}
                    alt="Logo"
                    className="h-11 w-11 rounded-lg border border-border object-contain p-0.5"
                  />
                  <div>
                    <p className="font-bold text-foreground">
                      {st.last_name} {st.first_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{st.matricule}</span> ·{' '}
                      {st.current_enrollment?.classroom.name ?? '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 no-print">
                  <Badge variant="success">Prêt pour édition A4</Badge>
                  <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
