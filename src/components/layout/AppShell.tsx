import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  School,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { api } from '@/api/services';
import type { Role } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Badge, Button } from '@/components/ui/primitives';
import { CSP_EASE } from '@/components/ui/motion';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

const navByRole: Record<Role, NavItem[]> = {
  parent: [
    { to: '/parent', label: 'Accueil', icon: Home, end: true },
    { to: '/parent/notes', label: 'Notes', icon: BookOpen },
    { to: '/parent/bulletins', label: 'Bulletins', icon: FileText },
    { to: '/parent/absences', label: 'Absences & retards', icon: Clock },
    { to: '/parent/annonces', label: 'Annonces', icon: Megaphone },
    { to: '/bientot-disponible', label: 'Bientôt disponible', icon: Sparkles },
  ],
  teacher: [
    { to: '/enseignant', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    { to: '/enseignant/saisie', label: 'Saisie des notes', icon: ClipboardList },
    { to: '/enseignant/suivi', label: 'Suivi des lots', icon: CheckSquare },
    { to: '/enseignant/absences', label: 'Absences', icon: Clock },
  ],
  admin: [
    { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    { to: '/admin/controle-notes', label: 'Contrôle des notes', icon: CheckSquare },
    { to: '/admin/bulletins', label: 'Bulletins', icon: FileText },
    { to: '/admin/annees', label: 'Années & passage', icon: Calendar },
    { to: '/admin/classes', label: 'Classes & matières', icon: BookOpen },
    { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users },
    { to: '/admin/eleves', label: 'Élèves & inscriptions', icon: GraduationCap },
    { to: '/admin/absences', label: 'Absences à valider', icon: Clock },
    { to: '/admin/annonces', label: 'Annonces', icon: Megaphone },
    { to: '/admin/ecole', label: 'Page école', icon: School },
    { to: '/admin/journal', label: 'Journal d’activité', icon: History },
    { to: '/bientot-disponible', label: 'Bientôt disponible', icon: Sparkles },
  ],
};

const roleLabels: Record<Role, string> = {
  admin: 'Administration',
  teacher: 'Enseignant',
  parent: 'Espace Parent',
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: unread } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: api.getUnreadCount,
    enabled: Boolean(user && !user.must_change_password),
    refetchInterval: 30000,
  });

  if (!user) return <>{children}</>;

  const navItems = navByRole[user.role];
  const isParent = user.role === 'parent';
  const currentNavItem = navItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );

  const handleLogout = async () => {
    await logout();
    navigate('/connexion');
  };

  const userInitials = `${user.first_name[0] ?? ''}${user.last_name[0] ?? ''}`;

  return (
    <div className="min-h-screen w-full flex bg-background">
      {/* Sidebar Desktop collée au bord gauche, pleine hauteur */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col sticky top-0 h-screen border-r border-border bg-card">
        {/* Identité établissement en haut de sidebar */}
        <div className="flex h-16 items-center gap-3 border-b border-border px-4">
          <Link to={navItems[0]?.to ?? '/'} className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-college.jpg"
              alt="Logo Complexe Scolaire Protestant"
              className="h-9 w-9 shrink-0 rounded-lg border border-border bg-card object-contain p-0.5"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-foreground leading-tight">
                Complexe Scolaire Protestant
              </p>
              <p className="text-[11px] font-medium text-primary">{roleLabels[user.role]}</p>
            </div>
          </Link>
        </div>

        {/* Liens de navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={cn(
                  'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="desktop-sidebar-indicator"
                    transition={{ duration: 0.22, ease: CSP_EASE }}
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
                  />
                ) : null}
                <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.6} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Pied de sidebar : utilisateur, page publique, déconnexion */}
        <div className="border-t border-border p-3 space-y-2">
          <Link
            to="/profil"
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-secondary/70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft font-mono text-xs font-semibold text-primary">
              {userInitials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.first_name} {user.last_name}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">{user.login}</p>
            </div>
          </Link>

          <div className="flex items-center justify-between gap-1 pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
            >
              <School className="h-3.5 w-3.5" strokeWidth={1.75} />
              Site public
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-destructive-soft hover:text-destructive transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Quitter
            </button>
          </div>
        </div>
      </aside>

      {/* Colonne principale fluide à droite */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar plein bord */}
        <header className="no-print sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            {!isParent ? (
              <button
                type="button"
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-secondary"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Ouvrir le menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            ) : null}

            {/* Logo visible sur mobile uniquement (sur desktop il est dans la sidebar) */}
            <Link to={navItems[0]?.to ?? '/'} className="flex items-center gap-2.5 min-w-0 lg:hidden">
              <img
                src="/logo-college.jpg"
                alt="Logo Complexe Scolaire Protestant"
                className="h-9 w-9 rounded-lg border border-border bg-card object-contain p-0.5"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-foreground">
                  Complexe Scolaire Protestant
                </p>
                <p className="text-[11px] font-medium text-primary">{roleLabels[user.role]}</p>
              </div>
            </Link>

            {/* Contexte de page sur desktop */}
            <div className="hidden lg:flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">{roleLabels[user.role]}</span>
              <span className="text-border">/</span>
              <span className="font-semibold text-foreground">
                {currentNavItem?.label ?? 'Mon espace'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-secondary transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} />
              {unread && unread.count > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[11px] font-bold text-accent-foreground">
                  {unread.count > 9 ? '9+' : unread.count}
                </span>
              ) : null}
            </Link>
            <Link
              to="/profil"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              <UserIcon className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <span className="hidden sm:inline max-w-[140px] truncate">{user.first_name}</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="lg:hidden"
              aria-label="Déconnexion"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Tiroir mobile pour Admin & Enseignant */}
        {!isParent && mobileMenuOpen ? (
          <div className="no-print fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-foreground/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-card p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <Badge variant="accent">{roleLabels[user.role]}</Badge>
                <Button variant="ghost" size="sm" onClick={() => setMobileMenuOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <nav className="space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-primary-soft text-primary font-semibold'
                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>
        ) : null}

        {/* Contenu principal */}
        <main className={cn('flex-1 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8', isParent && 'pb-24 lg:pb-10')}>
          {children}
        </main>
      </div>

      {/* Barre de navigation basse mobile-first pour les parents */}
      {isParent ? (
        <nav
          className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/95 backdrop-blur-sm lg:hidden"
          aria-label="Navigation mobile parent"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                    isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="parent-bottom-nav-indicator"
                      transition={{ duration: 0.25, ease: CSP_EASE }}
                      className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary"
                    />
                  ) : null}
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.6} />
                  <span className="truncate max-w-[68px]">{item.label.split(' ')[0]}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
