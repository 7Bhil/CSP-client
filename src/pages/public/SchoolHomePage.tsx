import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Smartphone,
} from 'lucide-react';
import { api } from '@/api/services';
import { getHomeRouteForRole, useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/primitives';
import { ErrorState, LoadingCards } from '@/components/ui/states';

const HIGHLIGHT_ICONS = [CheckCircle2, FileText, Smartphone];

const PORTAL_STEPS = [
  {
    step: '01',
    title: 'Recevez votre identifiant',
    text: 'Le secrétariat remet à chaque parent son identifiant (téléphone ou email) et un mot de passe temporaire.',
  },
  {
    step: '02',
    title: 'Connectez-vous sur téléphone',
    text: 'À la première connexion, choisissez votre mot de passe personnel. L’application peut être ajoutée à l’écran d’accueil.',
  },
  {
    step: '03',
    title: 'Suivez notes et bulletins',
    text: 'Chaque note confirmée par la direction apparaît avec un repère « Nouveau » et alimente le bulletin trimestriel A4.',
  },
];

export function SchoolHomePage() {
  const { user } = useAuth();
  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-school'],
    queryFn: api.getPublicSchool,
    staleTime: 10 * 60 * 1000,
  });

  const ctaTarget = user ? getHomeRouteForRole(user.role) : '/connexion';
  const ctaLabel = user ? 'Ouvrir mon espace' : 'Se connecter';

  const heroImage = school?.hero_image_url ?? '/hero-csp.webp';
  const logoImage = school?.logo_url ?? '/logo-college.jpg';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Filet institutionnel signature */}
      <div className="h-1 w-full bg-primary" aria-hidden="true" />

      {/* Navigation publique sobre */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img
              src={logoImage}
              alt="Logo Complexe Scolaire Protestant"
              className="h-10 w-10 rounded-lg border border-border/70 bg-card object-contain p-0.5"
            />
            <span className="truncate font-display text-base font-semibold tracking-tight text-foreground sm:text-lg">
              {school?.name ?? 'Complexe Scolaire Protestant'}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#portail" className="hover:text-foreground transition-colors">
              Le portail
            </a>
            <a href="#etablissement" className="hover:text-foreground transition-colors">
              L’établissement
            </a>
            <a href="#contact" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </nav>

          <Link to={ctaTarget}>
            <Button variant="primary" size="md">
              {ctaLabel}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {isLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <LoadingCards count={3} />
          </div>
        ) : isError || !school ? (
          <div className="mx-auto max-w-3xl px-4 py-16">
            <ErrorState
              title="Impossible de charger la présentation de l’établissement"
              onRetry={() => void refetch()}
            />
          </div>
        ) : (
          <>
            {/* Héro éditorial plein écran avec vraie photo du collège */}
            <section className="min-h-[calc(100svh-4.25rem)] flex items-center">
              <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex items-center gap-3 text-sm font-medium text-primary">
                    <span className="h-px w-8 bg-primary" aria-hidden="true" />
                    <span>
                      Enseignement secondaire
                      {school.levels?.length ? ` · ${school.levels.join(', ')}` : ''}
                    </span>
                  </div>

                  <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
                    {school.name}
                  </h1>

                  {school.slogan ? (
                    <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                      {school.slogan}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <Link to={ctaTarget}>
                      <Button variant="primary" size="lg">
                        {user ? 'Accéder à mon espace' : 'Accéder au portail des notes'}
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </Link>
                    <a
                      href="#contact"
                      className="text-sm font-medium text-accent hover:text-accent/80 underline underline-offset-4 transition-colors"
                    >
                      Contacter le secrétariat
                    </a>
                  </div>

                  {/* Chiffres clés sobres, en ligne, tabular-nums */}
                  {school.key_figures.length > 0 ? (
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-6 sm:grid-cols-4 lg:grid-cols-2">
                      {school.key_figures.map((fig, idx) => (
                        <div key={idx}>
                          <dt className="text-xs text-muted-foreground">{fig.label}</dt>
                          <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-foreground">
                            {fig.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>

                {/* Visuel principal : vraie photo des élèves devant le Bâtiment D */}
                <div className="lg:col-span-7">
                  <figure className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <img
                      src={heroImage}
                      alt="Élèves du Complexe Scolaire Protestant devant le Bâtiment D"
                      fetchPriority="high"
                      className="aspect-[16/10] w-full object-cover object-center"
                    />
                    <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                      <span>Vie scolaire au Complexe Scolaire Protestant — Bâtiment D</span>
                      <span className="font-mono text-primary">Année 2026-2027</span>
                    </figcaption>
                  </figure>
                </div>
              </div>
              </div>
            </section>

            {/* Section Produit plein écran : aperçu réel de l'écran parent + engagements */}
            <section
              id="portail"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-y border-border bg-card py-16 lg:py-20"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
                  {/* Colonne gauche : engagements concrets */}
                  <div className="lg:col-span-6 space-y-8">
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-accent">Suivi scolaire transparent</p>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                        Les notes confirmées et bulletins, accessibles depuis votre téléphone
                      </h2>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Chaque évaluation suit un circuit de validation rigoureux : saisie par l’enseignant, vérification par la direction, puis mise à disposition immédiate des familles.
                      </p>
                    </div>

                    <div className="space-y-6">
                      {school.highlights.map((item, idx) => {
                        const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length]!;
                        return (
                          <div key={idx} className="flex gap-4">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                              <Icon className="h-5 w-5" strokeWidth={1.6} />
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-base font-semibold text-foreground">
                                {item.title}
                              </h3>
                              <p className="text-sm leading-relaxed text-muted-foreground">
                                {item.text}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Colonne droite : Aperçu réel codé de l'espace parent */}
                  <div className="lg:col-span-6 flex justify-center lg:justify-end">
                    <div className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-sm">
                      <div className="flex items-center justify-between border-b border-border pb-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={logoImage}
                            alt=""
                            aria-hidden="true"
                            className="h-9 w-9 rounded-md border border-border bg-card object-contain p-0.5"
                          />
                          <div>
                            <p className="text-sm font-semibold text-foreground">Aïcha SOSSOU</p>
                            <p className="text-xs text-muted-foreground">
                              3ème A · Trimestre 1 · 2026-2027
                            </p>
                          </div>
                        </div>
                        <span className="rounded-md bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                          Nouveau
                        </span>
                      </div>

                      <div className="mt-4 flex items-baseline justify-between rounded-xl border border-primary/20 bg-primary-soft/50 px-4 py-3.5">
                        <div>
                          <p className="text-xs text-muted-foreground">Moyenne trimestrielle</p>
                          <p className="mt-0.5 text-sm font-medium text-foreground">
                            Bien · Notes confirmées
                          </p>
                        </div>
                        <p className="font-mono text-2xl font-semibold tabular-nums text-primary">
                          15,21<span className="text-xs font-normal text-muted-foreground">/20</span>
                        </p>
                      </div>

                      <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
                        <div className="flex items-center justify-between px-4 py-3 text-sm">
                          <div>
                            <p className="font-medium text-foreground">Mathématiques</p>
                            <p className="text-xs text-muted-foreground">
                              Devoir surveillé n°1 · Coeff. 4
                            </p>
                          </div>
                          <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                            15,75
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-4 py-3 text-sm">
                          <div>
                            <p className="font-medium text-foreground">Français</p>
                            <p className="text-xs text-muted-foreground">
                              Interrogation écrite · Coeff. 3
                            </p>
                          </div>
                          <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                            14,50
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-4 py-3 text-sm">
                          <div>
                            <p className="font-medium text-foreground">Physique-Chimie</p>
                            <p className="text-xs text-muted-foreground">
                              Composition · Coeff. 3
                            </p>
                          </div>
                          <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                            15,25
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Aperçu de l’espace parent mobile</span>
                        <span className="font-medium text-primary">Bulletin A4 prêt</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Comment démarrer plein écran (3 étapes sobres) */}
            <section className="min-h-[calc(100svh-4rem)] flex items-center bg-background py-16">
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl space-y-2 mb-12">
                  <p className="text-sm font-medium text-primary">Première connexion</p>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    Comment accéder au suivi de votre enfant
                  </h2>
                </div>

                <div className="grid gap-8 md:grid-cols-3">
                  {PORTAL_STEPS.map((item) => (
                    <div key={item.step} className="border-t-2 border-border pt-6 space-y-3">
                      <span className="font-mono text-xs font-semibold text-accent">{item.step}</span>
                      <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Présentation de l'établissement plein écran */}
            <section
              id="etablissement"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-card py-16"
            >
              <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
                <div className="lg:col-span-4 space-y-4">
                  <p className="text-sm font-medium text-accent">À propos du collège</p>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                    Un cadre structuré de la 6ème à la 3ème
                  </h2>
                  {school.levels?.length ? (
                    <ul className="flex flex-wrap gap-3 pt-2">
                      {school.levels.map((lvl) => (
                        <li
                          key={lvl}
                          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground"
                        >
                          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                          {lvl}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="lg:col-span-8 space-y-4 text-base leading-relaxed text-muted-foreground max-w-2xl">
                  {school.about.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </section>

            {/* Contact actionnable plein écran (tel: et mailto:) */}
            <section
              id="contact"
              className="scroll-mt-16 min-h-[calc(100svh-8rem)] flex items-center border-t border-border bg-background py-16"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-4 space-y-3">
                    <p className="text-sm font-medium text-primary">Secrétariat et direction</p>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                      Nous contacter
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Besoin d’un accès parent, d’une réinitialisation de mot de passe ou d’un renseignement d’inscription ?
                    </p>
                  </div>

                  <div className="lg:col-span-8 grid gap-6 sm:grid-cols-2">
                    {school.contact.phones.length > 0 ? (
                      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                        <div className="flex items-center gap-2 text-primary">
                          <Phone className="h-4 w-4" strokeWidth={1.75} />
                          <span className="text-sm font-semibold text-foreground">Téléphones</span>
                        </div>
                        <div className="space-y-1">
                          {school.contact.phones.map((phone, idx) => (
                            <a
                              key={idx}
                              href={`tel:${phone.replace(/\s+/g, '')}`}
                              className="block font-mono text-sm text-accent hover:underline"
                            >
                              {phone}
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {school.contact.email ? (
                      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                        <div className="flex items-center gap-2 text-accent">
                          <Mail className="h-4 w-4" strokeWidth={1.75} />
                          <span className="text-sm font-semibold text-foreground">Email</span>
                        </div>
                        <a
                          href={`mailto:${school.contact.email}`}
                          className="block text-sm text-accent hover:underline break-all"
                        >
                          {school.contact.email}
                        </a>
                      </div>
                    ) : null}

                    {school.contact.address ? (
                      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                        <div className="flex items-center gap-2 text-primary">
                          <MapPin className="h-4 w-4" strokeWidth={1.75} />
                          <span className="text-sm font-semibold text-foreground">Adresse</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{school.contact.address}</p>
                      </div>
                    ) : null}

                    {school.contact.opening_hours ? (
                      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                        <div className="flex items-center gap-2 text-accent">
                          <Clock className="h-4 w-4" strokeWidth={1.75} />
                          <span className="text-sm font-semibold text-foreground">
                            Horaires du secrétariat
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {school.contact.opening_hours}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <img
              src={logoImage}
              alt=""
              aria-hidden="true"
              className="h-6 w-6 rounded object-contain"
            />
            <span>{school?.name ?? 'Complexe Scolaire Protestant'} — Portail officiel</span>
          </div>
          <Link to={ctaTarget} className="font-medium text-primary hover:underline">
            {ctaLabel}
          </Link>
        </div>
      </footer>
    </div>
  );
}
