import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Smartphone,
} from 'lucide-react';
import { api } from '@/api/services';
import { CSP_DATA } from '@/data/cspData';
import { getHomeRouteForRole, useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/primitives';
import {
  CSP_EASE,
  FadeInUp,
  RevealFrame,
  ScrollProgressBar,
  StaggerContainer,
  StaggerItem,
} from '@/components/ui/motion';
import { ErrorState, LoadingCards } from '@/components/ui/states';

const HIGHLIGHT_ICONS = [CheckCircle2, FileText, Smartphone];

export function SchoolHomePage() {
  const { user } = useAuth();
  const [previewIdx, setPreviewIdx] = useState(0);

  const { data: school, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-school'],
    queryFn: api.getPublicSchool,
    staleTime: 10 * 60 * 1000,
  });

  const ctaTarget = user ? getHomeRouteForRole(user.role) : '/connexion';
  const ctaLabel = user ? 'Ouvrir mon espace' : 'Se connecter';

  const heroImage = school?.hero_image_url ?? CSP_DATA.school.hero_image_url ?? '/hero-csp.webp';
  const logoImage = school?.logo_url ?? CSP_DATA.school.logo_url ?? '/logo-college.jpg';
  const previewStudent =
    CSP_DATA.landingPreviewStudents[previewIdx] ?? CSP_DATA.landingPreviewStudents[0]!;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Barre de progression de lecture au scroll */}
      <ScrollProgressBar />

      {/* Navigation publique sobre */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoImage}
              alt="Logo Complexe Scolaire Protestant"
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-lg border border-border/70 bg-card object-contain p-0.5"
            />
            <span className="truncate font-display text-sm font-semibold tracking-tight text-foreground sm:text-lg">
              {school?.name ?? CSP_DATA.school.name}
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
            <a href="#localisation" className="hover:text-foreground transition-colors">
              Localisation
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
            {/* SECTION 1 — Héro éditorial plein écran avec photo des élèves */}
            <section className="min-h-[calc(100svh-4rem)] flex items-center">
              <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
                  <StaggerContainer className="lg:col-span-5 space-y-6" stagger={0.08}>
                    <StaggerItem>
                      <div className="flex items-center gap-3 text-sm font-medium text-primary">
                        <motion.span
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.6, ease: CSP_EASE }}
                          className="h-px w-8 origin-left bg-primary"
                          aria-hidden="true"
                        />
                        <span>Enseignement secondaire · de la 6ème en Terminale</span>
                      </div>
                    </StaggerItem>

                    <StaggerItem>
                      <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
                        {school.name}
                      </h1>
                    </StaggerItem>

                    {school.slogan ? (
                      <StaggerItem>
                        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                          {school.slogan}
                        </p>
                      </StaggerItem>
                    ) : null}

                    <StaggerItem>
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <Link to={ctaTarget}>
                          <Button variant="primary" size="lg">
                            {user ? 'Accéder à mon espace' : 'Accéder au portail des notes'}
                            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </Link>
                        <a
                          href="#localisation"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent/80 underline underline-offset-4 transition-colors"
                        >
                          <MapPin className="h-4 w-4" strokeWidth={1.75} />
                          Nous localiser
                        </a>
                      </div>
                    </StaggerItem>

                    {school.key_figures.length > 0 ? (
                      <StaggerItem>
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
                      </StaggerItem>
                    ) : null}
                  </StaggerContainer>

                  <RevealFrame className="lg:col-span-7" delay={0.14}>
                    <figure className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                      <div className="overflow-hidden">
                        <motion.img
                          src={heroImage}
                          alt={CSP_DATA.heroCaption}
                          fetchPriority="high"
                          initial={{ scale: 1.04 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.9, ease: CSP_EASE }}
                          className="aspect-[16/10] w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.015]"
                        />
                      </div>
                      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                        <span>{CSP_DATA.heroCaption}</span>
                        <span className="font-mono text-primary">
                          Année {CSP_DATA.activeYearLabel}
                        </span>
                      </figcaption>
                    </figure>
                  </RevealFrame>
                </div>
              </div>
            </section>

            {/* SECTION 2 — Portail & aperçu interactif animé */}
            <section
              id="portail"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-y border-border bg-card py-16 lg:py-20"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-6 space-y-8">
                    <FadeInUp className="space-y-3">
                      <p className="text-sm font-medium text-accent">Suivi scolaire transparent</p>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Les notes confirmées et bulletins, accessibles depuis votre téléphone
                      </h2>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Chaque évaluation suit un circuit de validation rigoureux : saisie par l’enseignant, vérification par la direction, puis mise à disposition immédiate des familles.
                      </p>
                    </FadeInUp>

                    <StaggerContainer className="space-y-6" stagger={0.1}>
                      {school.highlights.map((item, idx) => {
                        const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length]!;
                        return (
                          <StaggerItem key={idx}>
                            <div className="flex gap-4">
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
                          </StaggerItem>
                        );
                      })}
                    </StaggerContainer>
                  </div>

                  {/* Aperçu mobile interactif animé (données issues de CSP_DATA) */}
                  <RevealFrame className="lg:col-span-6 flex justify-center lg:justify-end" delay={0.15}>
                    <div className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-sm">
                      {/* Sélecteur fratrie animé */}
                      <div className="mb-4 flex gap-2 rounded-xl border border-border bg-card p-1">
                        {CSP_DATA.landingPreviewStudents.map((st, idx) => {
                          const active = idx === previewIdx;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setPreviewIdx(idx)}
                              className="relative flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                            >
                              {active ? (
                                <motion.span
                                  layoutId="preview-student-pill"
                                  transition={{ duration: 0.3, ease: CSP_EASE }}
                                  className="absolute inset-0 rounded-lg bg-primary"
                                />
                              ) : null}
                              <span
                                className={`relative z-10 ${active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                              >
                                {st.name.split(' ')[0]} · {st.classroom}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence mode="wait">
                        <motion.div
                          key={previewStudent.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.28, ease: CSP_EASE }}
                        >
                          <div className="flex items-center justify-between border-b border-border pb-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={logoImage}
                                alt=""
                                aria-hidden="true"
                                className="h-9 w-9 rounded-md border border-border bg-card object-contain p-0.5"
                              />
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {previewStudent.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {previewStudent.classroom} · {previewStudent.termLabel}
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
                                {previewStudent.appreciation}
                              </p>
                            </div>
                            <p className="font-mono text-2xl font-semibold tabular-nums text-primary">
                              {previewStudent.average}
                              <span className="text-xs font-normal text-muted-foreground">/20</span>
                            </p>
                          </div>

                          <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
                            {previewStudent.grades.map((g) => (
                              <div key={g.subject} className="px-4 py-3 space-y-1.5">
                                <div className="flex items-center justify-between text-sm">
                                  <div>
                                    <p className="font-medium text-foreground">{g.subject}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {g.assessment} · Coeff. {g.coefficient}
                                    </p>
                                  </div>
                                  <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                                    {g.value}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(g.numeric / 20) * 100}%` }}
                                    transition={{ duration: 0.55, ease: CSP_EASE }}
                                    className="h-full rounded-full bg-primary"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      </AnimatePresence>

                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Aperçu de l’espace parent (fratries incluses)</span>
                        <span className="font-medium text-primary">Bulletin A4 prêt</span>
                      </div>
                    </div>
                  </RevealFrame>
                </div>
              </div>
            </section>

            {/* SECTION 3 — Comment démarrer (plein écran) */}
            <section className="min-h-[calc(100svh-4rem)] flex items-center bg-background py-16">
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <FadeInUp className="max-w-2xl space-y-2 mb-12">
                  <p className="text-sm font-medium text-primary">Première connexion</p>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    Comment accéder au suivi de votre enfant
                  </h2>
                </FadeInUp>

                <StaggerContainer className="grid gap-8 md:grid-cols-3" stagger={0.12}>
                  {CSP_DATA.portalSteps.map((item) => (
                    <StaggerItem key={item.step}>
                      <div className="border-t-2 border-border pt-6 space-y-3 transition-colors hover:border-primary">
                        <span className="font-mono text-xs font-semibold text-accent">
                          {item.step}
                        </span>
                        <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {item.text}
                        </p>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </section>

            {/* SECTION 4 — Présentation de l'établissement (6ème en Terminale, plein écran) */}
            <section
              id="etablissement"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-card py-16"
            >
              <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
                <FadeInUp className="lg:col-span-5 space-y-4">
                  <p className="text-sm font-medium text-accent">À propos du collège et lycée</p>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    Un parcours complet de la 6ème en Terminale
                  </h2>
                  {school.levels?.length ? (
                    <StaggerContainer className="flex flex-wrap gap-2.5 pt-2" stagger={0.05}>
                      {school.levels.map((lvl) => (
                        <StaggerItem key={lvl}>
                          <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground">
                            <span
                              className="h-2 w-2 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                            {lvl}
                          </span>
                        </StaggerItem>
                      ))}
                    </StaggerContainer>
                  ) : null}
                </FadeInUp>

                <FadeInUp
                  delay={0.12}
                  className="lg:col-span-7 space-y-4 text-base leading-relaxed text-muted-foreground max-w-2xl"
                >
                  {school.about.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </FadeInUp>
              </div>
            </section>

            {/* SECTION 5 — Contact actionnable (plein écran) */}
            <section
              id="contact"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-background py-16"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                  <FadeInUp className="lg:col-span-4 space-y-3">
                    <p className="text-sm font-medium text-primary">Secrétariat et direction</p>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      Nous contacter
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                      Besoin d’un accès parent, d’une réinitialisation de mot de passe ou d’un renseignement d’inscription ?
                    </p>
                  </FadeInUp>

                  <StaggerContainer className="lg:col-span-8 grid gap-6 sm:grid-cols-2" stagger={0.08}>
                    {school.contact.phones.length > 0 ? (
                      <StaggerItem>
                        <div className="h-full rounded-xl border border-border bg-card p-5 space-y-2 transition-colors hover:border-primary/50">
                          <div className="flex items-center gap-2 text-primary">
                            <Phone className="h-4 w-4" strokeWidth={1.75} />
                            <span className="text-sm font-semibold text-foreground">
                              Téléphones
                            </span>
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
                      </StaggerItem>
                    ) : null}

                    {school.contact.email ? (
                      <StaggerItem>
                        <div className="h-full rounded-xl border border-border bg-card p-5 space-y-2 transition-colors hover:border-accent/50">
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
                      </StaggerItem>
                    ) : null}

                    {school.contact.address ? (
                      <StaggerItem>
                        <div className="h-full rounded-xl border border-border bg-card p-5 space-y-2 transition-colors hover:border-primary/50">
                          <div className="flex items-center gap-2 text-primary">
                            <MapPin className="h-4 w-4" strokeWidth={1.75} />
                            <span className="text-sm font-semibold text-foreground">Adresse</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{school.contact.address}</p>
                        </div>
                      </StaggerItem>
                    ) : null}

                    {school.contact.opening_hours ? (
                      <StaggerItem>
                        <div className="h-full rounded-xl border border-border bg-card p-5 space-y-2 transition-colors hover:border-accent/50">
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
                      </StaggerItem>
                    ) : null}
                  </StaggerContainer>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer avec localisation et carte Google Maps */}
      <footer id="localisation" className="scroll-mt-16 border-t border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={logoImage}
                  alt="Logo Complexe Scolaire Protestant"
                  className="h-11 w-11 rounded-lg border border-border bg-card object-contain p-0.5"
                />
                <div>
                  <p className="font-display text-base font-semibold text-foreground">
                    {school?.name ?? CSP_DATA.school.name}
                  </p>
                  <p className="text-xs text-muted-foreground">De la 6ème en Terminale</p>
                </div>
              </div>

              <div className="space-y-1 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{CSP_DATA.location.label}</p>
                <p>{CSP_DATA.location.address}</p>
                <p>{CSP_DATA.location.postalBox}</p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={CSP_DATA.location.mapsQueryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="accent" size="sm">
                    <MapPin className="h-4 w-4" strokeWidth={1.75} />
                    Ouvrir dans Google Maps
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Button>
                </a>
                <Link to={ctaTarget}>
                  <Button variant="outline" size="sm">
                    {ctaLabel}
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
                <iframe
                  title="Localisation Google Maps du Complexe Scolaire Protestant"
                  src={CSP_DATA.location.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-56 w-full border-0 sm:h-64"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
            <p>{school?.name ?? CSP_DATA.school.name} — Portail officiel des notes et bulletins</p>
            <a
              href={CSP_DATA.location.mapsQueryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent hover:underline"
            >
              Itinéraire Google Maps
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
