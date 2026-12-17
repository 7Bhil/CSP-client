import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CalendarClock,
  Check,
  GraduationCap,
  MessageSquare,
  QrCode,
  UserCog,
  Wallet,
} from 'lucide-react';
import { CSP_DATA } from '@/data/cspData';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/primitives';

const STORAGE_KEY = 'csp_upcoming_votes';

function loadVotes(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

const MODULE_ICONS: Record<string, typeof MessageSquare> = {
  messaging: MessageSquare,
  'student-space': GraduationCap,
  badges: Award,
  'early-detection': AlertTriangle,
  accounting: Wallet,
  'qr-bulletin': QrCode,
  'stats-dashboard': BarChart3,
  'secretariat-role': UserCog,
  timetable: CalendarClock,
};

const UPCOMING_MODULES = CSP_DATA.upcomingModules.map((mod) => ({
  ...mod,
  icon: MODULE_ICONS[mod.id] ?? GraduationCap,
}));

export function ComingSoonPage() {
  const [interested, setInterested] = useState<Record<string, boolean>>(loadVotes);

  const toggleInterest = (id: string) => {
    setInterested((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Stockage local indisponible
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="accent">Feuille de route</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Bientôt disponible
        </h1>
        <p className="text-sm text-muted-foreground">
          Modules complémentaires prévus pour les prochaines évolutions de la plateforme. Indiquez ceux qui vous intéressent en priorité.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {UPCOMING_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isVoted = Boolean(interested[mod.id]);
          return (
            <Card key={mod.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>{mod.title}</CardTitle>
                <CardDescription>{mod.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant={isVoted ? 'accent' : 'outline'}
                  size="sm"
                  className="w-full"
                  aria-pressed={isVoted}
                  onClick={() => toggleInterest(mod.id)}
                >
                  {isVoted ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Intérêt enregistré
                    </>
                  ) : (
                    'Je suis intéressé'
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
