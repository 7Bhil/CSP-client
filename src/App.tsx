import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from '@/api/types';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingCards } from '@/components/ui/states';
import { getHomeRouteForRole, useAuth } from '@/contexts/useAuth';
import { SchoolHomePage } from '@/pages/public/SchoolHomePage';
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ChangePasswordPage = lazy(() =>
  import('@/pages/auth/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/common/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/common/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const AttendancePage = lazy(() =>
  import('@/pages/common/AttendancePage').then((m) => ({ default: m.AttendancePage })),
);
const AnnouncementsPage = lazy(() =>
  import('@/pages/common/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })),
);
const ComingSoonPage = lazy(() =>
  import('@/pages/common/ComingSoonPage').then((m) => ({ default: m.ComingSoonPage })),
);

// Espace Parent
const ParentHomePage = lazy(() =>
  import('@/pages/parent/ParentHomePage').then((m) => ({ default: m.ParentHomePage })),
);
const ParentGradesPage = lazy(() =>
  import('@/pages/parent/ParentGradesPage').then((m) => ({ default: m.ParentGradesPage })),
);
const ParentBulletinsPage = lazy(() =>
  import('@/pages/parent/ParentBulletinsPage').then((m) => ({ default: m.ParentBulletinsPage })),
);

// Espace Enseignant
const TeacherDashboardPage = lazy(() =>
  import('@/pages/teacher/TeacherDashboardPage').then((m) => ({ default: m.TeacherDashboardPage })),
);
const TeacherGradingPage = lazy(() =>
  import('@/pages/teacher/TeacherGradingPage').then((m) => ({ default: m.TeacherGradingPage })),
);
const TeacherTrackingPage = lazy(() =>
  import('@/pages/teacher/TeacherTrackingPage').then((m) => ({ default: m.TeacherTrackingPage })),
);

// Espace Administration
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminGradesReviewPage = lazy(() =>
  import('@/pages/admin/AdminGradesReviewPage').then((m) => ({ default: m.AdminGradesReviewPage })),
);
const AdminBulletinsPage = lazy(() =>
  import('@/pages/admin/AdminBulletinsPage').then((m) => ({ default: m.AdminBulletinsPage })),
);
const AdminYearsPage = lazy(() =>
  import('@/pages/admin/AdminYearsPage').then((m) => ({ default: m.AdminYearsPage })),
);
const AdminStructurePage = lazy(() =>
  import('@/pages/admin/AdminStructurePage').then((m) => ({ default: m.AdminStructurePage })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage })),
);
const AdminSchoolPage = lazy(() =>
  import('@/pages/admin/AdminSchoolPage').then((m) => ({ default: m.AdminSchoolPage })),
);
const AdminActivityLogPage = lazy(() =>
  import('@/pages/admin/AdminActivityLogPage').then((m) => ({ default: m.AdminActivityLogPage })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <LoadingCards count={3} />
    </div>
  );
}

function ProtectedRoute({
  children,
  roles,
  allowMustChange = false,
}: {
  children: ReactNode;
  roles?: Role[];
  allowMustChange?: boolean;
}) {
  const { user, isLoading, mustChangePasswordPending } = useAuth();
  const requiresPasswordChange = Boolean(user?.must_change_password || mustChangePasswordPending);

  if (isLoading) {
    return <RouteFallback />;
  }

  if (!user && !mustChangePasswordPending) {
    return <Navigate to="/connexion" replace />;
  }

  if (requiresPasswordChange && !allowMustChange) {
    return <Navigate to="/changer-mot-de-passe" replace />;
  }

  if (!requiresPasswordChange && allowMustChange) {
    return <Navigate to={user ? getHomeRouteForRole(user.role) : '/connexion'} replace />;
  }

  if (roles && (!user || !roles.includes(user.role))) {
    return <Navigate to={user ? getHomeRouteForRole(user.role) : '/connexion'} replace />;
  }

  const content = <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
  return allowMustChange ? content : <AppShell>{content}</AppShell>;
}

const ROUTE_TITLES: Array<{ match: (path: string) => boolean; title: string }> = [
  { match: (p) => p === '/', title: 'Complexe Scolaire Protestant — Portail des notes' },
  { match: (p) => p === '/connexion', title: 'Connexion — Complexe Scolaire Protestant' },
  { match: (p) => p === '/mot-de-passe-oublie', title: 'Mot de passe oublié — CSP' },
  { match: (p) => p === '/changer-mot-de-passe', title: 'Changement de mot de passe — CSP' },
  { match: (p) => p === '/profil', title: 'Mon profil — CSP' },
  { match: (p) => p === '/notifications', title: 'Notifications — CSP' },
  { match: (p) => p === '/bientot-disponible', title: 'Bientôt disponible — CSP' },
  { match: (p) => p === '/parent', title: 'Espace Parent — CSP' },
  { match: (p) => p.startsWith('/parent/notes'), title: 'Notes par matière — Espace Parent · CSP' },
  { match: (p) => p.startsWith('/parent/bulletins'), title: 'Bulletins scolaires A4 — Espace Parent · CSP' },
  { match: (p) => p.startsWith('/parent/absences'), title: 'Absences et retards — Espace Parent · CSP' },
  { match: (p) => p.startsWith('/parent/annonces'), title: 'Annonces — Espace Parent · CSP' },
  { match: (p) => p === '/enseignant', title: 'Tableau de bord Enseignant — CSP' },
  { match: (p) => p.startsWith('/enseignant/saisie'), title: 'Saisie des notes — Enseignant · CSP' },
  { match: (p) => p.startsWith('/enseignant/suivi'), title: 'Suivi des lots — Enseignant · CSP' },
  { match: (p) => p.startsWith('/enseignant/absences'), title: 'Absences — Enseignant · CSP' },
  { match: (p) => p === '/admin', title: 'Tableau de bord Administration — CSP' },
  { match: (p) => p.startsWith('/admin/controle-notes'), title: 'Contrôle des notes — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/bulletins'), title: 'Bulletins A4 — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/annees'), title: 'Années et trimestres — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/classes'), title: 'Classes et matières — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/utilisateurs'), title: 'Utilisateurs — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/eleves'), title: 'Élèves et inscriptions — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/absences'), title: 'Absences à valider — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/annonces'), title: 'Annonces — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/ecole'), title: 'Page école — Administration · CSP' },
  { match: (p) => p.startsWith('/admin/journal'), title: 'Journal d’activité — Administration · CSP' },
];

function RouteTitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const matched = ROUTE_TITLES.find((r) => r.match(pathname));
    document.title = matched?.title ?? 'Complexe Scolaire Protestant — Portail des notes';
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <RouteTitleSync />
      <Routes>
        {/* Routes publiques */}
        <Route path="/" element={<SchoolHomePage />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route
          path="/changer-mot-de-passe"
          element={
            <ProtectedRoute allowMustChange>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
        />

        {/* Routes communes authentifiées */}
        <Route
          path="/profil"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bientot-disponible"
          element={
            <ProtectedRoute roles={['parent', 'teacher', 'admin']}>
              <ComingSoonPage />
            </ProtectedRoute>
          }
        />

        {/* Espace Parent */}
        <Route
          path="/parent"
          element={
            <ProtectedRoute roles={['parent']}>
              <ParentHomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/parent/notes"
          element={
            <ProtectedRoute roles={['parent']}>
              <ParentGradesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/parent/bulletins"
          element={
            <ProtectedRoute roles={['parent']}>
              <ParentBulletinsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/parent/absences"
          element={
            <ProtectedRoute roles={['parent']}>
              <AttendancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/parent/annonces"
          element={
            <ProtectedRoute roles={['parent']}>
              <AnnouncementsPage />
            </ProtectedRoute>
          }
        />

        {/* Espace Enseignant */}
        <Route
          path="/enseignant"
          element={
            <ProtectedRoute roles={['teacher']}>
              <TeacherDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/enseignant/saisie"
          element={
            <ProtectedRoute roles={['teacher']}>
              <TeacherGradingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/enseignant/saisie/:id"
          element={
            <ProtectedRoute roles={['teacher']}>
              <TeacherGradingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/enseignant/suivi"
          element={
            <ProtectedRoute roles={['teacher']}>
              <TeacherTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/enseignant/absences"
          element={
            <ProtectedRoute roles={['teacher']}>
              <AttendancePage />
            </ProtectedRoute>
          }
        />

        {/* Espace Administration */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/controle-notes"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminGradesReviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/controle-notes/:id"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminGradesReviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bulletins"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminBulletinsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/annees"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminYearsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/classes"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminStructurePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/utilisateurs"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/eleves"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminStudentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/absences"
          element={
            <ProtectedRoute roles={['admin']}>
              <AttendancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/annonces"
          element={
            <ProtectedRoute roles={['admin']}>
              <AnnouncementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ecole"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminSchoolPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/journal"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminActivityLogPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
