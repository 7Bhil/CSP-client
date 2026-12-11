import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import type { Role } from '@/api/types';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingCards } from '@/components/ui/states';
import { getHomeRouteForRole, useAuth } from '@/contexts/AuthContext';
import { AdminActivityLogPage } from '@/pages/admin/AdminActivityLogPage';
import { AdminBulletinsPage } from '@/pages/admin/AdminBulletinsPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminGradesReviewPage } from '@/pages/admin/AdminGradesReviewPage';
import { AdminSchoolPage } from '@/pages/admin/AdminSchoolPage';
import { AdminStructurePage } from '@/pages/admin/AdminStructurePage';
import { AdminStudentsPage } from '@/pages/admin/AdminStudentsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminYearsPage } from '@/pages/admin/AdminYearsPage';
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { AnnouncementsPage } from '@/pages/common/AnnouncementsPage';
import { AttendancePage } from '@/pages/common/AttendancePage';
import { ComingSoonPage } from '@/pages/common/ComingSoonPage';
import { NotificationsPage } from '@/pages/common/NotificationsPage';
import { ProfilePage } from '@/pages/common/ProfilePage';
import { ParentBulletinsPage } from '@/pages/parent/ParentBulletinsPage';
import { ParentGradesPage } from '@/pages/parent/ParentGradesPage';
import { ParentHomePage } from '@/pages/parent/ParentHomePage';
import { SchoolHomePage } from '@/pages/public/SchoolHomePage';
import { TeacherDashboardPage } from '@/pages/teacher/TeacherDashboardPage';
import { TeacherGradingPage } from '@/pages/teacher/TeacherGradingPage';
import { TeacherTrackingPage } from '@/pages/teacher/TeacherTrackingPage';

function ProtectedRoute({
  children,
  roles,
  allowMustChange = false,
}: {
  children: ReactNode;
  roles?: Role[];
  allowMustChange?: boolean;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl p-8">
        <LoadingCards count={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  if (user.must_change_password && !allowMustChange) {
    return <Navigate to="/changer-mot-de-passe" replace />;
  }

  if (!user.must_change_password && allowMustChange) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return allowMustChange ? <>{children}</> : <AppShell>{children}</AppShell>;
}

export function App() {
  return (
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
          <ProtectedRoute roles={['parent', 'admin']}>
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
  );
}

export default App;
