import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonClasses } from './buttonStyles';
import { Button, Card, CardContent } from './primitives';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} aria-hidden="true" />;
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx}>
          <CardContent className="p-5 space-y-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function LoadingList({ rows = 4 }: { rows?: number }) {
  return (
    <Card aria-busy="true" aria-label="Chargement">
      <CardContent className="p-5 space-y-4">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          {icon ?? <Inbox className="h-6 w-6" />}
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = 'Impossible de charger les données',
  message = 'Vérifiez votre connexion internet puis réessayez.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-destructive/30">
      <CardContent className="flex flex-col items-center justify-center py-10 px-6 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive-soft text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
        {onRetry ? (
          <Button variant="outline" className="mt-4" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function InlineAlert({
  variant = 'error',
  title,
  message,
}: {
  variant?: 'error' | 'warning' | 'success' | 'info';
  title?: string;
  message: string;
}) {
  const styles = {
    error: 'border-destructive/30 bg-destructive-soft text-destructive',
    warning: 'border-warning/30 bg-warning-soft text-warning',
    success: 'border-success/30 bg-success-soft text-success',
    info: 'border-accent/30 bg-accent-soft text-accent',
  }[variant];

  const liveRole = variant === 'error' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div className={cn('rounded-lg border px-4 py-3 text-sm', styles)} role={liveRole}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <p className={title ? 'mt-0.5' : undefined}>{message}</p>
    </div>
  );
}

export function ModuleUnavailableState({
  moduleName,
}: {
  moduleName: string;
}) {
  return (
    <Card className="border-accent/30">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Clock className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {moduleName} — bientôt disponible sur ce serveur
        </h3>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Ce module secondaire n’est pas encore activé sur l’API connectée. Il sera automatiquement
          disponible dès son déploiement côté serveur.
        </p>
        <Link
          to="/bientot-disponible"
          className={buttonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
        >
          Voir la feuille de route
        </Link>
      </CardContent>
    </Card>
  );
}
