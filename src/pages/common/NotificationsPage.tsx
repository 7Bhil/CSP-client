import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  ClipboardCheck,
  UserMinus,
} from 'lucide-react';
import { api } from '@/api/services';
import type { NotificationItem, NotificationType } from '@/api/types';
import { useAuth } from '@/contexts/useAuth';
import { cn, formatDateTime } from '@/lib/utils';
import { Badge, Button } from '@/components/ui/primitives';
import { FadeInUp } from '@/components/ui/motion';
import { CSP_EASE } from '@/components/ui/motionConstants';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

const notificationMeta: Record<
  NotificationType,
  { icon: typeof Bell; iconBoxClass: string; label: string }
> = {
  grade_confirmed: {
    icon: BookOpen,
    iconBoxClass: 'bg-primary-soft text-primary',
    label: 'Note publiée',
  },
  assessment_submitted: {
    icon: ClipboardCheck,
    iconBoxClass: 'bg-accent-soft text-accent',
    label: 'Validation requise',
  },
  student_deactivated: {
    icon: UserMinus,
    iconBoxClass: 'bg-warning-soft text-warning',
    label: 'Suivi élève',
  },
};

export function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: () => api.getNotifications({ unread: filter === 'unread' ? true : undefined, per_page: 50 }),
  });

  const markReadMutation = useMutation({
    mutationFn: api.markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: api.markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const handleOpen = async (item: NotificationItem) => {
    if (!item.read_at) {
      await markReadMutation.mutateAsync(item.id);
    }
    if (user?.role === 'parent' && item.data.student_id) {
      navigate(`/parent/notes?student=${item.data.student_id}`);
    } else if (user?.role === 'admin' && item.data.assessment_id) {
      navigate(`/admin/controle-notes/${item.data.assessment_id}`);
    } else if (user?.role === 'teacher' && item.data.assessment_id) {
      navigate(`/enseignant/saisie/${item.data.assessment_id}`);
    }
  };

  const unreadCount = data?.meta.unread_count ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* En-tête + filtres segmentés */}
      <FadeInUp className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-primary">Centre d’alertes</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} notification${unreadCount > 1 ? 's' : ''} non lue${unreadCount > 1 ? 's' : ''}`
                : 'Toutes vos notifications sont à jour'}
            </p>
          </div>

          {unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="self-start sm:self-auto"
            >
              <CheckCheck className="h-4 w-4 text-primary" strokeWidth={1.75} />
              Tout marquer comme lu
            </Button>
          ) : null}
        </div>

        {/* Onglets Toutes / Non lues */}
        <div className="inline-grid w-full max-w-xs grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1">
          {[
            { id: 'all' as const, label: 'Toutes' },
            { id: 'unread' as const, label: `Non lues (${unreadCount})` },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="notif-filter-pill"
                    transition={{ duration: 0.25, ease: CSP_EASE }}
                    className="absolute inset-0 rounded-lg bg-primary shadow-sm"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </FadeInUp>

      {/* Liste des notifications */}
      {isLoading ? (
        <LoadingList rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={filter === 'unread' ? 'Aucune notification non lue' : 'Aucune notification'}
          description={
            filter === 'unread'
              ? 'Vous avez consulté toutes vos alertes récentes.'
              : 'Les nouvelles notes confirmées et alertes scolaires apparaîtront ici.'
          }
          action={
            filter === 'unread' ? (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                Voir tout l’historique
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="divide-y divide-border">
            <AnimatePresence initial={false}>
              {data.data.map((item) => {
                const isUnread = !item.read_at;
                const meta = notificationMeta[item.type] ?? {
                  icon: Bell,
                  iconBoxClass: 'bg-secondary text-muted-foreground',
                  label: 'Information',
                };
                const Icon = meta.icon;
                const hasDestination = Boolean(
                  (user?.role === 'parent' && item.data.student_id) ||
                    ((user?.role === 'admin' || user?.role === 'teacher') &&
                      item.data.assessment_id),
                );

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: CSP_EASE }}
                    className={cn(
                      'flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between sm:p-5',
                      isUnread ? 'bg-primary-soft/25' : 'bg-card hover:bg-background/60',
                    )}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={cn(
                          'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          meta.iconBoxClass,
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.7} />
                        {isUnread ? (
                          <span
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-card"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">{item.title}</p>
                          <Badge variant={isUnread ? 'accent' : 'neutral'}>
                            {isUnread ? 'Nouveau' : meta.label}
                          </Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(item.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-14 sm:pl-0 shrink-0">
                      {isUnread ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markReadMutation.mutate(item.id)}
                          disabled={markReadMutation.isPending}
                          aria-label="Marquer comme lu"
                        >
                          <Check className="h-4 w-4 text-primary" strokeWidth={1.75} />
                          <span className="sm:hidden">Lu</span>
                        </Button>
                      ) : null}
                      {hasDestination ? (
                        <Button
                          variant={isUnread ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => void handleOpen(item)}
                        >
                          Consulter
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                      ) : null}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
