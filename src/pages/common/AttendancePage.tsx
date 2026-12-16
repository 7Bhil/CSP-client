import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus } from 'lucide-react';
import { isEndpointUnavailableError } from '@/api/errorMessages';
import { api } from '@/api/services';
import { useAuth } from '@/contexts/useAuth';
import { formatDate } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  FieldLabel,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingList,
  ModuleUnavailableState,
} from '@/components/ui/states';

export function AttendancePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [studentId, setStudentId] = useState('101');
  const [classroomId, setClassroomId] = useState('13');
  const [date, setDate] = useState('2026-12-11');
  const [type, setType] = useState<'absence' | 'retard'>('absence');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  const query = useQuery({
    queryKey: ['attendance', user?.role],
    queryFn: () => api.getAttendance(),
  });

  const classroomsQuery = useQuery({
    queryKey: ['classrooms-attendance'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
    enabled: isAdmin || isTeacher,
  });

  const createMutation = useMutation({
    mutationFn: api.createAttendance,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setCreateOpen(false);
      setReason('');
      setFeedback(
        isTeacher
          ? 'Absence enregistrée. Elle sera visible par les parents après validation de l’administration.'
          : 'Absence enregistrée et validée.',
      );
    },
  });

  const validateMutation = useMutation({
    mutationFn: api.validateAttendance,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-pending'] });
      setFeedback('Enregistrement validé et désormais visible côté parents.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      student_id: Number(studentId),
      classroom_id: Number(classroomId),
      date,
      type,
      reason: reason.trim() || null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isAdmin ? 'Absences et retards à valider' : 'Absences et retards'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? 'Les saisies des enseignants deviennent visibles aux parents après validation.'
              : isTeacher
                ? 'Marquage rapide des absences et retards en classe.'
                : 'Historique validé par l’administration.'}
          </p>
        </div>
        {isTeacher || isAdmin ? (
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Signaler une absence / un retard
          </Button>
        ) : null}
      </div>

      {feedback ? <InlineAlert variant="success" message={feedback} /> : null}

      {query.isLoading ? (
        <LoadingList rows={4} />
      ) : query.isError ? (
        isEndpointUnavailableError(query.error) ? (
          <ModuleUnavailableState moduleName="Suivi des absences et retards" />
        ) : (
          <ErrorState onRetry={() => void query.refetch()} />
        )
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          title="Aucun signalement"
          description="Aucune absence ni aucun retard enregistré pour le moment."
        />
      ) : (
        <div className="space-y-3">
          {query.data.map((rec) => (
            <Card key={rec.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{rec.student_name}</p>
                    <Badge variant="primary">{rec.classroom_name}</Badge>
                    <StatusBadge status={rec.type} />
                    <StatusBadge status={rec.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(rec.date)} · Saisi par {rec.recorded_by}
                    {rec.reason ? ` · Motif : ${rec.reason}` : ''}
                  </p>
                </div>
                {isAdmin && rec.status === 'pending' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => validateMutation.mutate(rec.id)}
                  >
                    <Check className="h-4 w-4" />
                    Valider
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={createOpen} title="Signaler une absence ou un retard" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="att-class" required>
                Classe
              </FieldLabel>
              <Select
                id="att-class"
                value={classroomId}
                onChange={(e) => setClassroomId(e.target.value)}
              >
                {(classroomsQuery.data?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="att-student" required>
                Élève (ID)
              </FieldLabel>
              <Select
                id="att-student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              >
                <option value="101">Aïcha SOSSOU</option>
                <option value="102">Kévin SOSSOU</option>
                <option value="103">Nadège AGBO</option>
                <option value="104">Jules GBAGUIDI</option>
                <option value="105">Prisca ZINSOU</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="att-type" required>
                Type
              </FieldLabel>
              <Select
                id="att-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'absence' | 'retard')}
              >
                <option value="absence">Absence</option>
                <option value="retard">Retard</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="att-date" required>
                Date
              </FieldLabel>
              <Input
                id="att-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="att-reason">Motif / précision</FieldLabel>
            <Input
              id="att-reason"
              placeholder="Ex. Retard de 15 min au cours de Mathématiques"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
