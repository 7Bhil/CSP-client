import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, CheckSquare, Clock, GraduationCap, Users } from 'lucide-react';
import { isEndpointUnavailableError } from '@/api/errorMessages';
import { api } from '@/api/services';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/primitives';
import { ErrorState, LoadingCards } from '@/components/ui/states';

export function AdminDashboardPage() {
  const dashQuery = useQuery({ queryKey: ['admin-dashboard'], queryFn: api.getAdminDashboard });
  const pendingAttendanceQuery = useQuery({
    queryKey: ['attendance-pending'],
    queryFn: () => api.getAttendance({ status: 'pending' }),
  });

  if (dashQuery.isLoading) return <LoadingCards count={4} />;
  if (dashQuery.isError || !dashQuery.data) {
    return <ErrorState onRetry={() => void dashQuery.refetch()} />;
  }

  const d = dashQuery.data;
  const attendanceUnavailable =
    pendingAttendanceQuery.isError && isEndpointUnavailableError(pendingAttendanceQuery.error);
  const pendingAbsences = pendingAttendanceQuery.data?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tableau de bord administration
          </h1>
          <p className="text-sm text-muted-foreground">
            Pilotage des validations, effectifs et périodes scolaires.
          </p>
        </div>
        {d.current_period ? (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <span className="font-medium text-foreground">{d.current_period.name}</span>
            <StatusBadge status={d.current_period.status} />
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-warning/30">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-warning">
              <span className="text-xs font-semibold uppercase">Notes à confirmer</span>
              <CheckSquare className="h-5 w-5" />
            </div>
            <p className="text-3xl font-bold tabular-nums text-foreground">{d.assessments_to_confirm}</p>
            <Link
              to="/admin/controle-notes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Ouvrir la file <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-accent">
              <span className="text-xs font-semibold uppercase">Absences à valider</span>
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-3xl font-bold tabular-nums text-foreground">
              {attendanceUnavailable ? '—' : pendingAbsences}
            </p>
            {attendanceUnavailable ? (
              <p className="text-xs text-muted-foreground">Bientôt disponible sur ce serveur</p>
            ) : (
              <Link
                to="/admin/absences"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Vérifier <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-primary">
              <span className="text-xs font-semibold uppercase">Élèves actifs</span>
              <GraduationCap className="h-5 w-5" />
            </div>
            <p className="text-3xl font-bold tabular-nums text-foreground">{d.students_active}</p>
            <p className="text-xs text-muted-foreground">
              + {d.students_inactive} inactif(s) sur l’année
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-primary">
              <span className="text-xs font-semibold uppercase">Classes ouvertes</span>
              <BookOpen className="h-5 w-5" />
            </div>
            <p className="text-3xl font-bold tabular-nums text-foreground">{d.classrooms}</p>
            <Link
              to="/admin/classes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Gérer la structure <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Actions rapides</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link to="/admin/controle-notes" className={buttonClasses({ variant: 'primary' })}>
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            Contrôler les notes soumises
          </Link>
          <Link to="/admin/eleves" className={buttonClasses({ variant: 'accent' })}>
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Inscrire ou importer des élèves
          </Link>
          <Link to="/admin/utilisateurs" className={buttonClasses({ variant: 'outline' })}>
            <Users className="h-4 w-4" aria-hidden="true" />
            Créer un compte enseignant / parent
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
