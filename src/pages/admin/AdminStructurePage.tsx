import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Modal,
  Select,
} from '@/components/ui/primitives';
import { ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

export function AdminStructurePage() {
  const queryClient = useQueryClient();
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  const [className, setClassName] = useState('');
  const [levelId, setLevelId] = useState('1');
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignClassroomId, setAssignClassroomId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: api.getAcademicYears });
  const levelsQuery = useQuery({ queryKey: ['levels'], queryFn: api.getLevels });
  const classroomsQuery = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
  });
  const subjectsQuery = useQuery({ queryKey: ['subjects'], queryFn: api.getSubjects });
  const assignmentsQuery = useQuery({
    queryKey: ['teaching-assignments'],
    queryFn: () => api.getTeachingAssignments(),
  });
  const teachersQuery = useQuery({
    queryKey: ['teachers-list'],
    queryFn: () => api.getUsers({ role: 'teacher', per_page: 100 }),
  });

  const activeYear = yearsQuery.data?.find((y) => y.status === 'active') ?? yearsQuery.data?.[0];

  const createClassMutation = useMutation({
    mutationFn: api.createClassroom,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['classrooms'] });
      setClassModalOpen(false);
      setClassName('');
      setFeedback({ type: 'success', message: 'Classe créée.' });
    },
  });

  const createSubjectMutation = useMutation({
    mutationFn: api.createSubject,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setSubjectModalOpen(false);
      setSubName('');
      setSubCode('');
      setFeedback({ type: 'success', message: 'Matière ajoutée.' });
    },
  });

  const createAssignMutation = useMutation({
    mutationFn: api.createTeachingAssignment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teaching-assignments'] });
      setAssignModalOpen(false);
      setFeedback({ type: 'success', message: 'Affectation enregistrée.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const deleteAssignMutation = useMutation({
    mutationFn: api.deleteTeachingAssignment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teaching-assignments'] });
    },
  });

  if (classroomsQuery.isLoading || subjectsQuery.isLoading) return <LoadingList rows={4} />;
  if (classroomsQuery.isError) return <ErrorState onRetry={() => void classroomsQuery.refetch()} />;

  const handleCreateClass = (e: FormEvent) => {
    e.preventDefault();
    if (!activeYear) return;
    createClassMutation.mutate({
      academic_year_id: activeYear.id,
      level_id: Number(levelId),
      name: className,
    });
  };

  const handleCreateSubject = (e: FormEvent) => {
    e.preventDefault();
    createSubjectMutation.mutate({ name: subName, code: subCode });
  };

  const handleCreateAssign = (e: FormEvent) => {
    e.preventDefault();
    const tid = Number(assignTeacherId || teachersQuery.data?.data[0]?.id);
    const cid = Number(assignClassroomId || classroomsQuery.data?.data[0]?.id);
    const sid = Number(assignSubjectId || subjectsQuery.data?.[0]?.id);
    if (!tid || !cid || !sid) return;
    createAssignMutation.mutate({ teacher_id: tid, classroom_id: cid, subject_id: sid });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Classes, matières et affectations
          </h1>
          <p className="text-sm text-muted-foreground">
            Structure pédagogique de l’année {activeYear?.label ?? ''}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => setClassModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Classe
          </Button>
          <Button variant="accent" size="sm" onClick={() => setSubjectModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Matière
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAssignModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Affectation
          </Button>
        </div>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      {/* Classes et coefficients */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(classroomsQuery.data?.data ?? []).map((cr) => (
          <Card key={cr.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{cr.name}</CardTitle>
                <Badge variant="primary">{cr.students_count ?? 0} élèves</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Matières & coefficients
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(cr.subjects ?? []).length > 0 ? (
                  cr.subjects!.map((s) => (
                    <Badge key={s.subject.id} variant="neutral">
                      {s.subject.code} (×{s.coefficient})
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">Aucune matière affectée.</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Affectations enseignants */}
      <Card>
        <CardHeader>
          <CardTitle>Affectations enseignants ↔ classes ↔ matières</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2.5 px-4">Enseignant</th>
                  <th className="py-2.5 px-4">Classe</th>
                  <th className="py-2.5 px-4">Matière</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(assignmentsQuery.data?.data ?? []).map((ta) => (
                  <tr key={ta.id}>
                    <td className="py-2.5 px-4 font-medium text-foreground">
                      {ta.teacher.first_name} {ta.teacher.last_name}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge variant="primary">{ta.classroom.name}</Badge>
                    </td>
                    <td className="py-2.5 px-4">{ta.subject.name}</td>
                    <td className="py-2.5 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteAssignMutation.mutate(ta.id)}
                        aria-label="Retirer l’affectation"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal open={classModalOpen} title="Nouvelle classe" onClose={() => setClassModalOpen(false)}>
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div>
            <FieldLabel htmlFor="cr-level" required>
              Niveau
            </FieldLabel>
            <Select id="cr-level" value={levelId} onChange={(e) => setLevelId(e.target.value)}>
              {(levelsQuery.data ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="cr-name" required>
              Nom de la classe
            </FieldLabel>
            <Input
              id="cr-name"
              placeholder="Ex. 5ème A"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setClassModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Créer
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={subjectModalOpen} title="Nouvelle matière" onClose={() => setSubjectModalOpen(false)}>
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div>
            <FieldLabel htmlFor="sub-name" required>
              Nom de la matière
            </FieldLabel>
            <Input id="sub-name" value={subName} onChange={(e) => setSubName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="sub-code" required>
              Code court
            </FieldLabel>
            <Input
              id="sub-code"
              placeholder="Ex. EPS"
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSubjectModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="accent">
              Ajouter
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={assignModalOpen} title="Nouvelle affectation" onClose={() => setAssignModalOpen(false)}>
        <form onSubmit={handleCreateAssign} className="space-y-4">
          <div>
            <FieldLabel htmlFor="ta-teacher" required>
              Enseignant
            </FieldLabel>
            <Select
              id="ta-teacher"
              value={assignTeacherId}
              onChange={(e) => setAssignTeacherId(e.target.value)}
            >
              {(teachersQuery.data?.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.first_name} {t.last_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="ta-class" required>
              Classe
            </FieldLabel>
            <Select
              id="ta-class"
              value={assignClassroomId}
              onChange={(e) => setAssignClassroomId(e.target.value)}
            >
              {(classroomsQuery.data?.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="ta-sub" required>
              Matière
            </FieldLabel>
            <Select
              id="ta-sub"
              value={assignSubjectId}
              onChange={(e) => setAssignSubjectId(e.target.value)}
            >
              {(subjectsQuery.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Affecter
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
