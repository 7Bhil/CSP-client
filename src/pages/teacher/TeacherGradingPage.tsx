import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Save, Send, Trash2 } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import type { AssessmentType } from '@/api/types';
import { formatDate, formatGrade, parseGradeInput } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

interface RowDraft {
  rawValue: string;
  isAbsent: boolean;
  comment: string;
  error?: string;
}

export function TeacherGradingPage() {
  const { id } = useParams();
  if (id) {
    return <TeacherAssessmentEditor assessmentId={Number(id)} />;
  }
  return <TeacherAssessmentList />;
}

function TeacherAssessmentList() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [classroomId, setClassroomId] = useState(searchParams.get('classroom') ?? '');
  const [subjectId, setSubjectId] = useState(searchParams.get('subject') ?? '');
  const [type, setType] = useState<AssessmentType>('devoir');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = useState<string | null>(null);

  const teachingQuery = useQuery({ queryKey: ['my-teaching'], queryFn: api.getMyTeaching });
  const assessmentsQuery = useQuery({
    queryKey: ['teacher-assessments'],
    queryFn: () => api.getAssessments({ per_page: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: api.createAssessment,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
      void queryClient.invalidateQueries({ queryKey: ['my-teaching'] });
      setCreateOpen(false);
      navigate(`/enseignant/saisie/${created.id}`);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Erreur lors de la création.');
    },
  });

  const assignments = teachingQuery.data?.assignments ?? [];
  const currentPeriod = teachingQuery.data?.current_period;

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const selectedAssignment =
      assignments.find(
        (a) =>
          String(a.classroom.id) === classroomId &&
          (!subjectId || String(a.subject.id) === subjectId),
      ) ?? assignments[0];

    if (!selectedAssignment || !currentPeriod) {
      setFormError('Aucune affectation ou trimestre ouvert disponible.');
      return;
    }
    if (!title.trim()) {
      setFormError('Veuillez saisir un intitulé pour l’évaluation.');
      return;
    }

    createMutation.mutate({
      classroom_id: selectedAssignment.classroom.id,
      subject_id: selectedAssignment.subject.id,
      period_id: currentPeriod.id,
      type,
      title: title.trim(),
      date,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Saisie des notes</h1>
          <p className="text-sm text-muted-foreground">
            Créez une évaluation, saisissez les notes décimales sur 20 (pas de 0,25), puis soumettez à l’administration.
          </p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Nouvelle évaluation
        </Button>
      </div>

      {assessmentsQuery.isLoading ? (
        <LoadingList rows={4} />
      ) : assessmentsQuery.isError ? (
        <ErrorState onRetry={() => void assessmentsQuery.refetch()} />
      ) : !assessmentsQuery.data || assessmentsQuery.data.data.length === 0 ? (
        <EmptyState
          title="Aucune évaluation"
          description="Créez votre première évaluation pour commencer la saisie des notes."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Créer une évaluation
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {assessmentsQuery.data.data.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{item.classroom.name}</Badge>
                    <Badge variant="neutral">{item.subject.name}</Badge>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-base font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.period.name} · {formatDate(item.date)} · Progression :{' '}
                    <span className="font-semibold text-foreground">
                      {item.progress.filled} / {item.progress.expected}
                    </span>{' '}
                    élèves
                  </p>
                </div>
                <Link
                  to={`/enseignant/saisie/${item.id}`}
                  className={buttonClasses({
                    variant: item.status === 'draft' ? 'primary' : 'outline',
                    size: 'sm',
                  })}
                >
                  {item.status === 'draft' ? 'Ouvrir la grille' : 'Consulter'}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        title="Nouvelle évaluation"
        description={
          currentPeriod
            ? `Trimestre actif : ${currentPeriod.name} (${currentPeriod.starts_on} au ${currentPeriod.ends_on})`
            : undefined
        }
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError ? <InlineAlert variant="error" message={formError} /> : null}
          <div>
            <FieldLabel htmlFor="ass-assignment" required>
              Classe et matière
            </FieldLabel>
            <Select
              id="ass-assignment"
              value={`${classroomId}:${subjectId}`}
              onChange={(e) => {
                const [cr, sub] = e.target.value.split(':');
                setClassroomId(cr ?? '');
                setSubjectId(sub ?? '');
              }}
            >
              {assignments.map((a) => (
                <option key={a.id} value={`${a.classroom.id}:${a.subject.id}`}>
                  {a.classroom.name} — {a.subject.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="ass-type" required>
                Type d’évaluation
              </FieldLabel>
              <Select
                id="ass-type"
                value={type}
                onChange={(e) => setType(e.target.value as AssessmentType)}
              >
                <option value="interrogation">Interrogation</option>
                <option value="devoir">Devoir</option>
                <option value="composition">Composition</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ass-date" required>
                Date
              </FieldLabel>
              <Input
                id="ass-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="ass-title" required>
              Intitulé
            </FieldLabel>
            <Input
              id="ass-title"
              placeholder="Ex. Devoir n°2 — Équations du premier degré"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Création…' : 'Créer et saisir les notes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function TeacherAssessmentEditor({ assessmentId }: { assessmentId: number }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [overrides, setOverrides] = useState<Record<number, RowDraft>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [missingIds, setMissingIds] = useState<number[]>([]);

  const detailQuery = useQuery({
    queryKey: ['assessment-detail', assessmentId],
    queryFn: () => api.getAssessment(assessmentId),
  });

  const isDirty = Object.keys(overrides).length > 0;

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const getRowDraft = (row: NonNullable<typeof detailQuery.data>['rows'][number]): RowDraft => {
    const existing = overrides[row.enrollment_id];
    if (existing) return existing;
    return {
      rawValue:
        row.grade && !row.grade.is_absent && row.grade.value !== null
          ? formatGrade(row.grade.value)
          : '',
      isAbsent: Boolean(row.grade?.is_absent),
      comment: row.grade?.comment ?? '',
    };
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const detail = detailQuery.data!;
      const gradesPayload = detail.rows
        .filter((r) => r.enrollment_status === 'active')
        .map((r) => {
          const d = getRowDraft(r);
          const parsed = parseGradeInput(d.rawValue);
          return {
            enrollment_id: r.enrollment_id,
            value: d.isAbsent ? null : parsed.value,
            is_absent: Boolean(d.isAbsent),
            comment: d.comment.trim() || null,
          };
        });
      return api.saveGrades(assessmentId, {
        version: detail.version,
        grades: gradesPayload,
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['assessment-detail', assessmentId], updated);
      void queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
      setOverrides({});
      setMissingIds([]);
      setFeedback({ type: 'success', message: 'Notes enregistrées en brouillon.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Échec de l’enregistrement.',
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const saved = await saveMutation.mutateAsync();
      return api.submitAssessment(assessmentId, { version: saved.version });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assessment-detail', assessmentId] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
      void queryClient.invalidateQueries({ queryKey: ['my-teaching'] });
      setOverrides({});
      setFeedback({
        type: 'success',
        message: 'Évaluation soumise à l’administration pour confirmation.',
      });
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        if (err.code === 'ASSESSMENT_INCOMPLETE' && Array.isArray(err.details?.missing_enrollment_ids)) {
          setMissingIds(err.details.missing_enrollment_ids as number[]);
        }
        setFeedback({ type: 'error', message: err.message });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteAssessment(assessmentId),
    onSuccess: () => {
      setDeleteOpen(false);
      setOverrides({});
      void queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
      navigate('/enseignant/saisie');
    },
  });

  if (detailQuery.isLoading) return <LoadingList rows={5} />;
  if (detailQuery.isError || !detailQuery.data) {
    return <ErrorState onRetry={() => void detailQuery.refetch()} />;
  }

  const detail = detailQuery.data;
  const isEditable = detail.status === 'draft';
  const hasValidationError = Object.values(overrides).some((d) => Boolean(d.error));

  const updateRow = (
    row: NonNullable<typeof detailQuery.data>['rows'][number],
    patch: Partial<RowDraft>,
  ) => {
    setOverrides((prev) => {
      const current = prev[row.enrollment_id] ?? {
        rawValue:
          row.grade && !row.grade.is_absent && row.grade.value !== null
            ? formatGrade(row.grade.value)
            : '',
        isAbsent: Boolean(row.grade?.is_absent),
        comment: row.grade?.comment ?? '',
      };
      const updated = { ...current, ...patch };
      if (updated.isAbsent) {
        updated.rawValue = '';
        updated.error = undefined;
      } else {
        const parsed = parseGradeInput(updated.rawValue);
        updated.error = parsed.valid ? undefined : parsed.error;
      }
      return { ...prev, [row.enrollment_id]: updated };
    });
  };

  const handleBackClick = () => {
    if (isDirty) {
      setLeaveOpen(true);
    } else {
      navigate('/enseignant/saisie');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour aux évaluations
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{detail.title}</h1>
            <StatusBadge status={detail.status} />
            {isDirty ? <Badge variant="warning">Modifications non enregistrées</Badge> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {detail.classroom.name} · {detail.subject.name} · {detail.period.name} ·{' '}
            {formatDate(detail.date)} (version {detail.version})
          </p>
        </div>

        {isEditable ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || hasValidationError}
            >
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending || hasValidationError}
            >
              <Send className="h-4 w-4" />
              Publier à l’administration
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              disabled={deleteMutation.isPending}
              aria-label="Supprimer le brouillon"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ) : null}
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      {/* Barre de progression de saisie */}
      {(() => {
        const activeRows = detail.rows.filter((r) => r.enrollment_status === 'active');
        const filledCount = activeRows.filter((r) => {
          const d = getRowDraft(r);
          return d.isAbsent || (d.rawValue.trim() !== '' && !d.error);
        }).length;
        const pct = activeRows.length > 0 ? Math.round((filledCount / activeRows.length) * 100) : 0;
        return (
          <div className="rounded-xl border border-border bg-card px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-semibold text-foreground">Progression de la saisie</span>
              <span className="font-mono text-xs text-primary font-semibold">
                {filledCount} / {activeRows.length} élèves ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full sm:w-56 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Vue mobile cartes par élève (#2) */}
      <div className="space-y-3 sm:hidden">
        {detail.rows.map((row) => {
          const d = getRowDraft(row);
          const isMissing = missingIds.includes(row.enrollment_id);
          const rowDisabled = !isEditable || row.enrollment_status !== 'active';
          return (
            <Card
              key={row.enrollment_id}
              className={isMissing ? 'border-destructive bg-destructive-soft/30' : undefined}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">
                      {row.student.last_name} {row.student.first_name}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {row.student.matricule}
                      {row.enrollment_status !== 'active' ? ' · Inactif' : ''}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={d.isAbsent}
                      disabled={rowDisabled}
                      onChange={(e) => updateRow(row, { isAbsent: e.target.checked })}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    Absent
                  </label>
                </div>

                <div>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Note /20 (ex. 14,5)"
                    aria-label={`Note (mobile) de ${row.student.first_name} ${row.student.last_name}`}
                    aria-invalid={Boolean(d.error) || undefined}
                    aria-describedby={d.error ? `mobile-grade-err-${row.enrollment_id}` : undefined}
                    value={d.rawValue}
                    disabled={rowDisabled || d.isAbsent}
                    onChange={(e) => updateRow(row, { rawValue: e.target.value })}
                    className={d.error ? 'border-destructive' : undefined}
                  />
                  {d.error ? (
                    <p id={`mobile-grade-err-${row.enrollment_id}`} className="mt-1 text-xs text-destructive">
                      {d.error}
                    </p>
                  ) : null}
                </div>

                <Input
                  type="text"
                  placeholder="Appréciation facultative"
                  aria-label={`Appréciation pour ${row.student.first_name} ${row.student.last_name}`}
                  maxLength={200}
                  value={d.comment}
                  disabled={rowDisabled}
                  onChange={(e) => updateRow(row, { comment: e.target.value })}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Vue desktop tableau avec navigation Entrée -> élève suivant */}
      <Card className="hidden sm:block">
        <CardHeader>
          <CardTitle>Grille de saisie des notes (/20)</CardTitle>
          <CardDescription>
            Accepte les nombres à virgule par pas de 0,25 (ex. 12,5 ou 15,75). Appuyez sur Entrée pour passer à l’élève suivant.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-4 font-semibold">Élève</th>
                  <th className="py-3 px-4 font-semibold w-40">Note (/20)</th>
                  <th className="py-3 px-4 font-semibold w-28 text-center">Absent</th>
                  <th className="py-3 px-4 font-semibold">Appréciation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {detail.rows.map((row, rowIdx) => {
                  const d = getRowDraft(row);
                  const isMissing = missingIds.includes(row.enrollment_id);
                  const rowDisabled = !isEditable || row.enrollment_status !== 'active';
                  return (
                    <tr
                      key={row.enrollment_id}
                      className={isMissing ? 'bg-destructive-soft/40' : undefined}
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-foreground">
                          {row.student.last_name} {row.student.first_name}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {row.student.matricule}
                          {row.enrollment_status !== 'active' ? ' · Inactif' : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <Input
                          type="text"
                          inputMode="decimal"
                          data-grade-index={rowIdx}
                          placeholder="ex. 14,5"
                          value={d.rawValue}
                          disabled={rowDisabled || d.isAbsent}
                          onChange={(e) => updateRow(row, { rawValue: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const nextInput = document.querySelector<HTMLInputElement>(
                                `input[data-grade-index="${rowIdx + 1}"]:not([disabled])`,
                              );
                              nextInput?.focus();
                            }
                          }}
                          className={d.error ? 'border-destructive' : undefined}
                          aria-label={`Note de ${row.student.first_name} ${row.student.last_name}`}
                          aria-invalid={Boolean(d.error) || undefined}
                          aria-describedby={d.error ? `desktop-grade-err-${row.enrollment_id}` : undefined}
                        />
                        {d.error ? (
                          <p id={`desktop-grade-err-${row.enrollment_id}`} className="mt-1 text-xs text-destructive">
                            {d.error}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <label className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md">
                          <input
                            type="checkbox"
                            checked={d.isAbsent}
                            disabled={rowDisabled}
                            onChange={(e) => updateRow(row, { isAbsent: e.target.checked })}
                            className="h-4 w-4 rounded border-input text-primary accent-primary"
                            aria-label={`Absent pour ${row.student.first_name} ${row.student.last_name}`}
                          />
                        </label>
                      </td>
                      <td className="py-3 px-4">
                        <Input
                          type="text"
                          placeholder="Appréciation facultative"
                          aria-label={`Appréciation pour ${row.student.first_name} ${row.student.last_name}`}
                          maxLength={200}
                          value={d.comment}
                          disabled={rowDisabled}
                          onChange={(e) => updateRow(row, { comment: e.target.value })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={deleteOpen}
        title="Supprimer cette évaluation ?"
        description={`Le brouillon « ${detail.title} » et toutes les notes saisies seront définitivement supprimés.`}
        onClose={() => setDeleteOpen(false)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            {deleteMutation.isPending ? 'Suppression…' : 'Confirmer la suppression'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={leaveOpen}
        title="Quitter sans enregistrer ?"
        description="Vous avez des notes modifiées qui ne sont pas encore enregistrées."
        onClose={() => setLeaveOpen(false)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setLeaveOpen(false)}>
            Rester sur la grille
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setLeaveOpen(false);
              navigate('/enseignant/saisie');
            }}
          >
            Quitter sans enregistrer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
