import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus } from 'lucide-react';
import { formatApiError, isEndpointUnavailableError } from '@/api/errorMessages';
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
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<'absence' | 'retard'>('absence');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  const query = useQuery({
    queryKey: ['attendance', user?.role],
    queryFn: () => api.getAttendance(),
  });

  const moduleUnavailable = query.isError && isEndpointUnavailableError(query.error);

  const classroomsQuery = useQuery({
    queryKey: ['classrooms-attendance'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
    enabled: (isAdmin || isTeacher) && !moduleUnavailable,
  });

  const classrooms = classroomsQuery.data?.data ?? [];
  const effectiveClassroomId =
    selectedClassroomId || (classrooms[0] ? String(classrooms[0].id) : '');

  const studentsQuery = useQuery({
    queryKey: ['attendance-students', effectiveClassroomId],
    queryFn: () =>
      api.getStudents({
        classroom_id: effectiveClassroomId ? Number(effectiveClassroomId) : undefined,
      }),
    enabled: (isAdmin || isTeacher) && createOpen && Boolean(effectiveClassroomId),
  });

  const students = studentsQuery.data?.data ?? [];
  const effectiveStudentId =
    students.some((s) => String(s.id) === selectedStudentId)
      ? selectedStudentId
      : students[0]
        ? String(students[0].id)
        : '';

  const createMutation = useMutation({
    mutationFn: api.createAttendance,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setCreateOpen(false);
      setReason('');
      setFormError(null);
      setFeedback({
        type: 'success',
        message: isTeacher
          ? 'Absence enregistrée. Elle sera visible par les parents après validation de l’administration.'
          : 'Absence enregistrée et validée.',
      });
    },
    onError: (err) => {
      setFormError(formatApiError(err, 'Impossible d’enregistrer le signalement.'));
    },
  });

  const validateMutation = useMutation({
    mutationFn: api.validateAttendance,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-pending'] });
      setFeedback({
        type: 'success',
        message: 'Enregistrement validé et désormais visible côté parents.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: formatApiError(err, 'Impossible de valider cet enregistrement.'),
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!effectiveClassroomId || !effectiveStudentId) {
      setFormError('Veuillez sélectionner une classe et un élève.');
      return;
    }
    createMutation.mutate({
      student_id: Number(effectiveStudentId),
      classroom_id: Number(effectiveClassroomId),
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
        {(isTeacher || isAdmin) && !moduleUnavailable ? (
          <Button
            variant="primary"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Signaler une absence / un retard
          </Button>
        ) : null}
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      {query.isLoading ? (
        <LoadingList rows={4} />
      ) : query.isError ? (
        moduleUnavailable ? (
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
                    disabled={validateMutation.isPending}
                    onClick={() => validateMutation.mutate(rec.id)}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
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
          {formError ? <InlineAlert variant="error" message={formError} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="att-class" required>
                Classe
              </FieldLabel>
              <Select
                id="att-class"
                value={effectiveClassroomId}
                onChange={(e) => {
                  setSelectedClassroomId(e.target.value);
                  setSelectedStudentId('');
                }}
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="att-student" required>
                Élève
              </FieldLabel>
              <Select
                id="att-student"
                value={effectiveStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={studentsQuery.isLoading || students.length === 0}
              >
                {students.length === 0 ? (
                  <option value="">
                    {studentsQuery.isLoading ? 'Chargement…' : 'Aucun élève dans cette classe'}
                  </option>
                ) : (
                  students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.last_name} {s.first_name}
                    </option>
                  ))
                )}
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
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
