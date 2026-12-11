import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '@/api/services';
import type { NotificationItem } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { formatDateTime } from '@/lib/utils';
import { Badge, Button, Card, CardContent } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingList } from '@/components/ui/states';

export function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications', onlyUnread],
    queryFn: () => api.getNotifications({ unread: onlyUnread || undefined, per_page: 50 }),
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

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Alertes de publication de notes, soumissions et mises à jour scolaires.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={onlyUnread ? 'accent' : 'outline'}
            size="sm"
            onClick={() => setOnlyUnread((v) => !v)}
          >
            {onlyUnread ? 'Non lues uniquement' : 'Tout afficher'}
          </Button>
          {data && data.meta.unread_count > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
            >
              <CheckCheck className="h-4 w-4" />
              Tout marquer comme lu
            </Button>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <LoadingList rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="Aucune notification"
          description={
            onlyUnread
              ? 'Vous avez consulté toutes vos notifications.'
              : 'Vous n’avez encore reçu aucune notification.'
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((item) => {
            const isUnread = !item.read_at;
            return (
              <Card
                key={item.id}
                className={isUnread ? 'border-accent/40 bg-accent-soft/20' : undefined}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      {isUnread ? <Badge variant="accent">Nouveau</Badge> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{item.body}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(item.created_at)}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void handleOpen(item)}>
                    Ouvrir
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
