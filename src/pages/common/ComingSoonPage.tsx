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
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/primitives';

const UPCOMING_MODULES = [
  {
    id: 'messaging',
    title: 'Messagerie parents ↔ enseignants',
    description: 'Échanges directs et encadrés entre les familles et l’équipe pédagogique.',
    icon: MessageSquare,
  },
  {
    id: 'student-space',
    title: 'Espace élève',
    description: 'Accès dédié permettant aux élèves de suivre leurs propres résultats et objectifs.',
    icon: GraduationCap,
  },
  {
    id: 'badges',
    title: 'Badges et récompenses',
    description: 'Valorisation de l’assiduité, des progrès et du tableau d’honneur.',
    icon: Award,
  },
  {
    id: 'early-detection',
    title: 'Détection précoce des difficultés',
    description: 'Repérage automatique des baisses de moyenne pour accompagner l’élève plus tôt.',
    icon: AlertTriangle,
  },
  {
    id: 'accounting',
    title: 'Espace comptabilité (suivi & rappels)',
    description: 'Suivi clair des échéances de scolarité et rappels aux parents, sans paiement en ligne.',
    icon: Wallet,
  },
  {
    id: 'qr-bulletin',
    title: 'Bulletin vérifiable par QR code',
    description: 'Authentification instantanée de chaque bulletin imprimé grâce à un code unique.',
    icon: QrCode,
  },
  {
    id: 'stats-dashboard',
    title: 'Tableau de bord statistique direction',
    description: 'Indicateurs de réussite par niveau, matière et trimestre pour le pilotage.',
    icon: BarChart3,
  },
  {
    id: 'secretariat-role',
    title: 'Rôle Secrétariat pour les annonces',
    description: 'Délégation dédiée pour la rédaction et la publication des communications scolaires.',
    icon: UserCog,
  },
  {
    id: 'timetable',
    title: 'Emploi du temps',
    description: 'Consultation hebdomadaire des cours par classe sur mobile et ordinateur.',
    icon: CalendarClock,
  },
];

export function ComingSoonPage() {
  const [interested, setInterested] = useState<Record<string, boolean>>({});

  const toggleInterest = (id: string) => {
    setInterested((prev) => ({ ...prev, [id]: !prev[id] }));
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
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{mod.title}</CardTitle>
                <CardDescription>{mod.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant={isVoted ? 'accent' : 'outline'}
                  size="sm"
                  className="w-full"
                  onClick={() => toggleInterest(mod.id)}
                >
                  {isVoted ? (
                    <>
                      <Check className="h-4 w-4" />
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
