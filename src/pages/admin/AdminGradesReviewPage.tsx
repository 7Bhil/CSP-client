import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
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

export function AdminGradesReviewPage() {
  const { id } = useParams();
  if (id) return <AdminAssessmentDetailView assessmentId={Number(id)} />;
  return <AdminAssessmentQueue />;
}

function AdminAssessmentQueue() {
  const [status, setStatus] = useState('submitted');
  const query = useQuery({
    queryKey: ['admin-assessments', status],
    queryFn: () => api.getAssessments({ status: status || undefined, per_page: 50 }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Contrôle des notes</h1>
          <p className="text-sm text-muted-foreground">
            Vérifiez les lots soumis par les enseignants, corrigez si besoin, puis confirmez pour publier aux parents.
          </p>
        </div>
        <Select
          aria-label="Filtrer par statut"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-48"
        >
          <option value="submitted">À confirmer (soumis)</option>
          <option value="confirmed">Confirmés</option>
          <option value="draft">Brouillons</option>
          <option value="">Tous</option>
        </Select>
      </div>

      {query.isLoading ? (
        <LoadingList rows={4} />
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : !query.data || query.data.data.length === 0 ? (
        <EmptyState
          title="Aucun lot dans cette file"
          description="Toutes les évaluations correspondant à ce filtre ont été traitées."
        />
      ) : (
        <div className="space-y-3">
          {query.data.data.map((a) => (
            <Card key={a.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.status} />
                    <Badge variant="primary">{a.classroom.name}</Badge>
                    <Badge variant="neutral">{a.subject.name}</Badge>
                  </div>
                  <p className="text-base font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Enseignant : {a.teacher.first_name} {a.teacher.last_name} · {formatDate(a.date)} ·{' '}
                    {a.progress.filled}/{a.progress.expected} notes
                  </p>
                </div>
                <Link
                  to={`/admin/controle-notes/${a.id}`}
                  className={buttonClasses({
                    variant: a.status === 'submitted' ? 'primary' : 'outline',
                    size: 'sm',
                  })}
                >
                  {a.status === 'submitted' ? 'Contrôler et confirmer' : 'Consulter'}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface AdminRowEdit {
  rawValue: string;
  isAbsent: boolean;
  comment: string;
  error?: string;
}

function AdminAssessmentDetailView({ assessmentId }: { assessmentId: number }) {
  const queryClient = useQueryClient();
  const [overrides, setOverrides] = useState<Record<number, AdminRowEdit>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [reopenOpen, setReopenOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const detailQuery = useQuery({
    queryKey: ['admin-assessment-detail', assessmentId],
    queryFn: () => api.getAssessment(assessmentId),
  });

  const getRowEdit = (r: NonNullable<typeof detailQuery.data>['rows'][number]): AdminRowEdit => {
    const existing = overrides[r.enrollment_id];
    if (existing) return existing;
    return {
      rawValue:
        r.grade && !r.grade.is_absent && r.grade.value !== null ? formatGrade(r.grade.value) : '',
      isAbsent: Boolean(r.grade?.is_absent),
      comment: r.grade?.comment ?? '',
    };
  };

  const saveCorrectionsMutation = useMutation({
    mutationFn: () => {
      const detail = detailQuery.data!;
      return api.saveGrades(assessmentId, {
        version: detail.version,
        grades: detail.rows
          .filter((r) => r.enrollment_status === 'active')
          .map((r) => {
            const e = getRowEdit(r);
            const parsed = parseGradeInput(e.rawValue);
            return {
              enrollment_id: r.enrollment_id,
              value: e.isAbsent ? null : parsed.value,
              is_absent: Boolean(e.isAbsent),
              comment: e.comment.trim() || null,
            };
          }),
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin-assessment-detail', assessmentId], updated);
      setOverrides({});
      setFeedback({ type: 'success', message: 'Corrections enregistrées et journalisées.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Erreur lors de la correction.',
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.confirmAssessment(assessmentId, { version: detailQuery.data!.version }),
    onSuccess: () => {
      setConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-assessment-detail', assessmentId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-assessments'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setFeedback({
        type: 'success',
        message: 'Évaluation confirmée. Les parents concernés ont été notifiés.',
      });
    },
    onError: (err) => {
      setConfirmOpen(false);
      setFeedback({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Confirmation impossible.',
      });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: () => api.reopenAssessment(assessmentId, { reason: reopenReason.trim() }),
    onSuccess: () => {
      setReopenOpen(false);
      setReopenReason('');
      void queryClient.invalidateQueries({ queryKey: ['admin-assessment-detail', assessmentId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-assessments'] });
      setFeedback({
        type: 'success',
        message: 'Évaluation rouverte en statut soumis. Les notes sont retirées de la vue parent jusqu’à nouvelle confirmation.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Réouverture impossible.',
      });
    },
  });

  if (detailQuery.isLoading) return <LoadingList rows={5} />;
  if (detailQuery.isError || !detailQuery.data) {
    return <ErrorState onRetry={() => void detailQuery.refetch()} />;
  }

  const detail = detailQuery.data;
  const canEdit = detail.status === 'submitted' || detail.status === 'draft';
  const hasErrors = Object.values(overrides).some((e) => Boolean(e.error));

  const updateRow = (
    row: NonNullable<typeof detailQuery.data>['rows'][number],
    patch: Partial<AdminRowEdit>,
  ) => {
    setOverrides((prev) => {
      const cur = prev[row.enrollment_id] ?? {
        rawValue:
          row.grade && !row.grade.is_absent && row.grade.value !== null
            ? formatGrade(row.grade.value)
            : '',
        isAbsent: Boolean(row.grade?.is_absent),
        comment: row.grade?.comment ?? '',
      };
      const next = { ...cur, ...patch };
      if (next.isAbsent) {
        next.rawValue = '';
        next.error = undefined;
      } else {
        const parsed = parseGradeInput(next.rawValue);
        next.error = parsed.valid ? undefined : parsed.error;
      }
      return { ...prev, [row.enrollment_id]: next };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/controle-notes"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à la file de contrôle
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{detail.title}</h1>
            <StatusBadge status={detail.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {detail.classroom.name} · {detail.subject.name} · Enseignant :{' '}
            {detail.teacher.first_name} {detail.teacher.last_name} · v{detail.version}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {detail.status === 'submitted' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveCorrectionsMutation.mutate()}
                disabled={saveCorrectionsMutation.isPending || hasErrors}
              >
                <Save className="h-4 w-4" />
                Enregistrer corrections
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setConfirmOpen(true)}
                disabled={confirmMutation.isPending || hasErrors}
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirmer et publier aux parents
              </Button>
            </>
          ) : null}
          {detail.status === 'confirmed' ? (
            <Button variant="outline" size="sm" onClick={() => setReopenOpen(true)}>
              <RotateCcw className="h-4 w-4" />
              Rouvrir pour correction
            </Button>
          ) : null}
        </div>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      {detail.rows.some((r) => r.grade?.needs_review) ? (
        <InlineAlert
          variant="warning"
          title="Vérification requise"
          message="Certaines notes sont marquées « À vérifier » suite à un changement d’inscription. Enregistrez la grille pour les acquitter avant de confirmer."
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Relevé du lot</CardTitle>
          <CardDescription>
            Toute correction effectuée en statut soumis est journalisée dans le journal d’activité.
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
                {detail.rows.map((row) => {
                  const e = getRowEdit(row);
                  const disabled = !canEdit || row.enrollment_status !== 'active';
                  return (
                    <tr key={row.enrollment_id}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {row.student.last_name} {row.student.first_name}
                          </span>
                          {row.grade?.needs_review ? (
                            <Badge variant="warning">À vérifier</Badge>
                          ) : null}
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          {row.student.matricule}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <Input
                          type="text"
                          inputMode="decimal"
                          aria-label={`Note de ${row.student.first_name} ${row.student.last_name}`}
                          aria-invalid={Boolean(e.error) || undefined}
                          aria-describedby={e.error ? `admin-grade-err-${row.enrollment_id}` : undefined}
                          value={e.rawValue}
                          disabled={disabled || e.isAbsent}
                          onChange={(ev) => updateRow(row, { rawValue: ev.target.value })}
                          className={e.error ? 'border-destructive' : undefined}
                        />
                        {e.error ? (
                          <p id={`admin-grade-err-${row.enrollment_id}`} className="mt-1 text-xs text-destructive">
                            {e.error}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <label className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md">
                          <input
                            type="checkbox"
                            checked={e.isAbsent}
                            disabled={disabled}
                            onChange={(ev) => updateRow(row, { isAbsent: ev.target.checked })}
                            aria-label={`Absent pour ${row.student.first_name} ${row.student.last_name}`}
                            className="h-4 w-4 accent-primary"
                          />
                        </label>
                      </td>
                      <td className="py-3 px-4">
                        <Input
                          type="text"
                          aria-label={`Appréciation pour ${row.student.first_name} ${row.student.last_name}`}
                          value={e.comment}
                          disabled={disabled}
                          onChange={(ev) => updateRow(row, { comment: ev.target.value })}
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
        open={confirmOpen}
        title="Confirmer et publier aux parents ?"
        description={`Les notes de « ${detail.title} » (${detail.classroom.name} · ${detail.subject.name}) deviendront immédiatement visibles dans l’espace parent.`}
        onClose={() => setConfirmOpen(false)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="primary"
            disabled={confirmMutation.isPending}
            onClick={() => confirmMutation.mutate()}
          >
            {confirmMutation.isPending ? 'Publication…' : 'Confirmer la publication'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={reopenOpen}
        title="Rouvrir l’évaluation"
        description="Les notes disparaîtront temporairement de l’espace parent jusqu’à la nouvelle confirmation."
        onClose={() => setReopenOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="reopen-reason" required>
              Motif de réouverture (journalisé)
            </FieldLabel>
            <Input
              id="reopen-reason"
              placeholder="Ex. Erreur de report sur une copie"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReopenOpen(false)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              disabled={reopenReason.trim().length < 3 || reopenMutation.isPending}
              onClick={() => reopenMutation.mutate()}
            >
              Confirmer la réouverture
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
