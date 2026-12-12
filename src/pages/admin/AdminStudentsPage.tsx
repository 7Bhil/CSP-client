import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Upload, UserCheck, UserMinus } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import type { ImportReport, InactiveReason, StudentSex } from '@/api/types';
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
import { EmptyState, ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

export function AdminStudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<{ enrollmentId: number; name: string } | null>(null);
  const [deactivateReason, setDeactivateReason] = useState<InactiveReason>('absent_at_start');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('2013-05-10');
  const [sex, setSex] = useState<StudentSex>('F');
  const [classroomId, setClassroomId] = useState('');

  const [importFile, setImportFile] = useState<File | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const studentsQuery = useQuery({
    queryKey: ['admin-students', search, statusFilter],
    queryFn: () =>
      api.getStudents({ q: search.trim() || undefined, status: statusFilter || undefined }),
  });

  const classroomsQuery = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => api.getClassrooms({ per_page: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: api.createStudent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setCreateOpen(false);
      setFirstName('');
      setLastName('');
      setFeedback({ type: 'success', message: 'Élève créé et inscrit.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: InactiveReason }) =>
      api.deactivateEnrollment(id, { reason }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      setDeactivateTarget(null);
      setFeedback({
        type: 'success',
        message: 'Inscription désactivée. L’historique est conservé et les enseignants ont été informés.',
      });
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: api.reactivateEnrollment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      setFeedback({ type: 'success', message: 'Inscription réactivée.' });
    },
  });

  const importMutation = useMutation({
    mutationFn: ({ file, dryRun }: { file: File; dryRun: boolean }) =>
      api.importStudents(file, dryRun),
    onSuccess: (report) => {
      setImportReport(report);
      if (!report.dry_run) {
        void queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      }
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur import.' });
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      first_name: firstName,
      last_name: lastName,
      birth_date: birthDate,
      sex,
      classroom_id: classroomId ? Number(classroomId) : null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Élèves et inscriptions
          </h1>
          <p className="text-sm text-muted-foreground">
            Annuaire complet, inscriptions par année scolaire et import Excel/CSV avec prévisualisation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { setImportReport(null); setImportOpen(true); }}>
            <Upload className="h-4 w-4" />
            Importer CSV / Excel
          </Button>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nouvel élève
          </Button>
        </div>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Rechercher nom, prénom ou matricule..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          aria-label="Statut élève"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-44"
        >
          <option value="">Tous les statuts</option>
          <option value="active">Actifs</option>
          <option value="inactive">Inactifs</option>
          <option value="former">Anciens</option>
        </Select>
      </div>

      {studentsQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : studentsQuery.isError ? (
        <ErrorState onRetry={() => void studentsQuery.refetch()} />
      ) : !studentsQuery.data || studentsQuery.data.data.length === 0 ? (
        <EmptyState
          title="Aucun élève trouvé"
          description="Ajoutez un élève ou importez une liste CSV/Excel."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-4">Élève</th>
                  <th className="py-3 px-4">Matricule</th>
                  <th className="py-3 px-4">Classe active</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {studentsQuery.data.data.map((st) => (
                  <tr key={st.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-foreground">
                        {st.last_name} {st.first_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Né(e) le {formatDate(st.birth_date)} · {st.sex}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{st.matricule}</td>
                    <td className="py-3 px-4">
                      {st.current_enrollment ? (
                        <Badge variant="primary">{st.current_enrollment.classroom.name}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Non inscrit</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={st.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {st.current_enrollment?.status === 'active' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setDeactivateTarget({
                              enrollmentId: st.current_enrollment!.id,
                              name: `${st.first_name} ${st.last_name}`,
                            })
                          }
                        >
                          <UserMinus className="h-4 w-4 text-warning" />
                          Désactiver
                        </Button>
                      ) : st.current_enrollment?.status === 'inactive' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => reactivateMutation.mutate(st.current_enrollment!.id)}
                        >
                          <UserCheck className="h-4 w-4 text-success" />
                          Réactiver
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal open={createOpen} title="Nouvel élève" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-first" required>
                Prénom
              </FieldLabel>
              <Input id="st-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div>
              <FieldLabel htmlFor="st-last" required>
                Nom
              </FieldLabel>
              <Input id="st-last" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-birth" required>
                Date de naissance
              </FieldLabel>
              <Input
                id="st-birth"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="st-sex" required>
                Sexe
              </FieldLabel>
              <Select id="st-sex" value={sex} onChange={(e) => setSex(e.target.value as StudentSex)}>
                <option value="F">Féminin</option>
                <option value="M">Masculin</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="st-class">Classe (année active)</FieldLabel>
            <Select
              id="st-class"
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
            >
              <option value="">Inscrire plus tard</option>
              {(classroomsQuery.data?.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              Créer l’élève
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deactivateTarget !== null}
        title="Désactiver l’inscription"
        description={
          deactivateTarget
            ? `L’élève ${deactivateTarget.name} disparaîtra des listes de saisie tout en conservant son historique.`
            : undefined
        }
        onClose={() => setDeactivateTarget(null)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="deact-reason" required>
              Motif
            </FieldLabel>
            <Select
              id="deact-reason"
              value={deactivateReason}
              onChange={(e) => setDeactivateReason(e.target.value as InactiveReason)}
            >
              <option value="absent_at_start">Absent depuis la rentrée</option>
              <option value="left_school">A quitté l’établissement</option>
              <option value="transferred">Transféré dans un autre collège</option>
              <option value="other">Autre motif</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeactivateTarget(null)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deactivateTarget &&
                deactivateMutation.mutate({
                  id: deactivateTarget.enrollmentId,
                  reason: deactivateReason,
                })
              }
            >
              Confirmer la désactivation
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={importOpen}
        title="Importer des élèves et parents (CSV / Excel)"
        description="Lancez toujours une simulation (dry-run) avant l’import définitif. 5 Mo max."
        onClose={() => setImportOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="imp-file" required>
              Fichier .xlsx ou .csv
            </FieldLabel>
            <Input
              id="imp-file"
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                setImportFile(e.target.files?.[0] ?? null);
                setImportReport(null);
              }}
            />
          </div>

          {importReport ? (
            <div className="space-y-3 rounded-lg border border-border bg-background p-4 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-foreground">
                  {importReport.dry_run ? 'Résultat de la simulation' : 'Import terminé'}
                </p>
                <Badge variant={importReport.dry_run ? 'accent' : 'success'}>
                  {importReport.dry_run ? 'Simulation' : 'Appliqué'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Créés : <strong>{importReport.created}</strong> · Mis à jour :{' '}
                <strong>{importReport.updated}</strong> · Ignorés :{' '}
                <strong>{importReport.skipped}</strong>
              </p>
              {importReport.errors.length > 0 ? (
                <div className="space-y-1 text-xs text-destructive">
                  {importReport.errors.map((er, idx) => (
                    <p key={idx}>
                      Ligne {er.row} ({er.field ?? 'général'}) : {er.message}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Fermer
            </Button>
            <Button
              variant="accent"
              disabled={!importFile || importMutation.isPending}
              onClick={() => importFile && importMutation.mutate({ file: importFile, dryRun: true })}
            >
              1. Simuler (dry-run)
            </Button>
            {importReport?.dry_run ? (
              <Button
                variant="primary"
                disabled={!importFile || importMutation.isPending}
                onClick={() =>
                  importFile && importMutation.mutate({ file: importFile, dryRun: false })
                }
              >
                2. Importer définitivement
              </Button>
            ) : null}
          </div>
        </div>
      </Modal>
    </div>
  );
}
