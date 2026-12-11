import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpenCheck, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { api } from '@/api/services';
import { getHomeRouteForRole, useAuth } from '@/contexts/AuthContext';
import { Badge, Button, Card, CardContent } from '@/components/ui/primitives';
import { ErrorState, LoadingCards } from '@/components/ui/states';

export function SchoolHomePage() {
  const { user } = useAuth();
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-school'],
    queryFn: api.getPublicSchool,
    staleTime: 10 * 60 * 1000,
  });

  const ctaTarget = user ? getHomeRouteForRole(user.role) : '/connexion';
  const ctaLabel = user ? 'Accéder à mon espace' : 'Se connecter au portail';

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Navigation publique */}
      <header className="sticky top-0 z-20 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={school?.logo_url ?? '/logo-college.jpg'}
              alt="Logo Complexe Scolaire Protestant"
              className="h-11 w-11 rounded-lg border border-border bg-card object-contain p-0.5"
            />
            <div>
              <p className="text-sm font-bold text-foreground sm:text-base">
                {school?.name ?? 'Complexe Scolaire Protestant'}
              </p>
              <p className="text-xs text-muted-foreground">Portail de suivi scolaire</p>
            </div>
          </div>

          <Link to={ctaTarget}>
            <Button variant="primary" size="md">
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {isLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <LoadingCards count={3} />
          </div>
        ) : isError || !school ? (
          <div className="mx-auto max-w-3xl px-4 py-12">
            <ErrorState
              title="Impossible de charger la présentation de l’établissement"
              onRetry={() => void refetch()}
            />
          </div>
        ) : (
          <>
            {/* Section Héro sobre vert et bleu */}
            <section className="border-b border-border bg-card">
              <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-16">
                <div className="lg:col-span-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">Établissement d’enseignement secondaire</Badge>
                    {school.levels?.length ? (
                      <Badge variant="accent">{school.levels.join(' · ')}</Badge>
                    ) : null}
                  </div>
                  <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    {school.name}
                  </h1>
                  {school.slogan ? (
                    <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
                      {school.slogan}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link to={ctaTarget}>
                      <Button variant="primary" size="lg">
                        {ctaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <a href="#contact">
                      <Button variant="outline" size="lg">
                        Contacter le secrétariat
                      </Button>
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-4 flex justify-center">
                  <div className="w-full max-w-xs rounded-2xl border border-border bg-background p-6 text-center shadow-sm">
                    <img
                      src={school.hero_image_url ?? school.logo_url ?? '/logo-college.jpg'}
                      alt={school.name}
                      className="mx-auto h-40 w-40 rounded-xl border border-border bg-card object-contain p-2"
                    />
                    <p className="mt-4 text-xs font-medium text-muted-foreground">
                      Accès réservé aux parents, enseignants et à l’administration.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Chiffres clés */}
            {school.key_figures.length > 0 ? (
              <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {school.key_figures.map((fig, idx) => (
                    <Card key={idx}>
                      <CardContent className="p-5">
                        <p className="text-2xl font-bold text-primary">{fig.value}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{fig.label}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            ) : null}

            {/* À propos & Points forts */}
            <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-10">
              {school.about.length > 0 ? (
                <Card>
                  <CardContent className="p-6 sm:p-8 space-y-4">
                    <div className="flex items-center gap-2 text-accent">
                      <BookOpenCheck className="h-5 w-5" />
                      <h2 className="text-xl font-semibold text-foreground">
                        À propos de l’établissement
                      </h2>
                    </div>
                    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {school.about.map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              {school.highlights.length > 0 ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    Les engagements de la plateforme
                  </h2>
                  <div className="grid gap-4 md:grid-cols-3">
                    {school.highlights.map((item, idx) => (
                      <Card key={idx}>
                        <CardContent className="p-5 space-y-2">
                          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                            <ShieldCheck className="h-5 w-5" />
                          </div>
                          <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                          <p className="text-sm text-muted-foreground">{item.text}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            {/* Contact */}
            <section id="contact" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
              <Card>
                <CardContent className="p-6 sm:p-8">
                  <h2 className="text-xl font-semibold text-foreground mb-5">
                    Informations pratiques et contact
                  </h2>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 text-sm">
                    {school.contact.address ? (
                      <div className="flex gap-3">
                        <MapPin className="h-5 w-5 shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold text-foreground">Adresse</p>
                          <p className="text-muted-foreground">{school.contact.address}</p>
                        </div>
                      </div>
                    ) : null}
                    {school.contact.phones.length > 0 ? (
                      <div className="flex gap-3">
                        <Phone className="h-5 w-5 shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold text-foreground">Téléphones</p>
                          <div className="space-y-0.5 text-muted-foreground">
                            {school.contact.phones.map((phone, idx) => (
                              <p key={idx}>{phone}</p>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : null}
                    {school.contact.email ? (
                      <div className="flex gap-3">
                        <Mail className="h-5 w-5 shrink-0 text-accent" />
                        <div>
                          <p className="font-semibold text-foreground">Email</p>
                          <p className="text-muted-foreground">{school.contact.email}</p>
                        </div>
                      </div>
                    ) : null}
                    {school.contact.opening_hours ? (
                      <div className="flex gap-3">
                        <Clock className="h-5 w-5 shrink-0 text-accent" />
                        <div>
                          <p className="font-semibold text-foreground">Horaires</p>
                          <p className="text-muted-foreground">{school.contact.opening_hours}</p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>{school?.name ?? 'Complexe Scolaire Protestant'} — Tous droits réservés.</p>
          <Link to="/connexion" className="font-medium text-primary hover:underline">
            Accès portail
          </Link>
        </div>
      </footer>
    </div>
  );
}
