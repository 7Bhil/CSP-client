import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { api } from '@/api/services';
import { CSP_DATA } from '@/data/cspData';
import { getHomeRouteForRole, useAuth } from '@/contexts/useAuth';
import { cn } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';
import {
  CountUpValue,
  FadeInUp,
  MaskReveal,
  RevealFrame,
  ScrollProgressBar,
  StaggerContainer,
  StaggerItem,
} from '@/components/ui/motion';
import { CSP_EASE } from '@/components/ui/motionConstants';
import { ErrorState } from '@/components/ui/states';

const HIGHLIGHT_ICONS = [CheckCircle2, FileText, Smartphone];

function getCycleInfo(levelName: string): { cycle: string; exam: string } {
  if (['6ème', '5ème', '4ème', '3ème'].includes(levelName)) {
    return {
      cycle: 'Premier cycle · Collège',
      exam: levelName === '3ème' ? 'Classe d’examen · Préparation BEPC' : 'Socle fondamental et méthodologie',
    };
  }
  return {
    cycle: 'Second cycle · Lycée',
    exam:
      levelName === 'Terminale'
        ? 'Classe d’examen · Préparation Baccalauréat (séries A, B, C, D)'
        : 'Approfondissement et orientation par série',
  };
}

export function SchoolHomePage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [previewIdx, setPreviewIdx] = useState(0);
  const [activeLevelIdx, setActiveLevelIdx] = useState(6);
  const heroSectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroImageScale = useTransform(heroScroll, [0, 1], [1, 1.08]);
  const heroImageY = useTransform(heroScroll, [0, 1], [0, -28]);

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
  const levels = school?.levels ?? CSP_DATA.school.levels ?? [];
  const selectedLevel = levels[activeLevelIdx] ?? levels[0] ?? '6ème';
  const cycleInfo = getCycleInfo(selectedLevel);

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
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

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#pourquoi" className="hover:text-foreground transition-colors">
              Pourquoi le CSP
            </a>
            <a href="#scolarite" className="hover:text-foreground transition-colors">
              Scolarité
            </a>
            <a href="#portail" className="hover:text-foreground transition-colors">
              Le portail
            </a>
            <a href="#etablissement" className="hover:text-foreground transition-colors">
              6ème – Terminale
            </a>
            <a href="#contact" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </nav>

          <Link
            to={ctaTarget}
            className={buttonClasses({ variant: 'primary', size: 'md' })}
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {isLoading ? (
          <div aria-busy="true" aria-label="Chargement de la page d’accueil">
            {/* Squelette Section 1 — Héro plein écran */}
            <section className="lg:min-h-[calc(100svh-4rem)] flex items-center">
              <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
                <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
                  <div className="order-2 lg:order-1 lg:col-span-5 space-y-5 sm:space-y-6">
                    <div className="h-4 w-52 animate-pulse rounded bg-secondary" />
                    <div className="space-y-2.5">
                      <div className="h-9 sm:h-11 w-full animate-pulse rounded-lg bg-secondary" />
                      <div className="h-9 sm:h-11 w-4/5 animate-pulse rounded-lg bg-secondary" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-4 w-full animate-pulse rounded bg-secondary/70" />
                      <div className="h-4 w-5/6 animate-pulse rounded bg-secondary/70" />
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row pt-1">
                      <div className="h-12 w-full sm:w-48 animate-pulse rounded-lg bg-primary/20" />
                      <div className="h-11 w-full sm:w-36 animate-pulse rounded-lg bg-secondary" />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-5">
                      {[0, 1].map((i) => (
                        <div key={i} className="space-y-2 rounded-xl border border-border bg-card p-3 lg:border-0 lg:bg-transparent lg:p-0">
                          <div className="h-3 w-20 animate-pulse rounded bg-secondary/70" />
                          <div className="h-6 w-16 animate-pulse rounded bg-secondary" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="order-1 lg:order-2 lg:col-span-7">
                    <div className="aspect-[4/3] sm:aspect-[16/10] w-full animate-pulse rounded-2xl border border-border bg-secondary" />
                  </div>
                </div>
              </div>
            </section>

            {/* Squelette Section 2 — Piliers & Scolarité */}
            <section className="border-t border-border bg-card py-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="space-y-2 max-w-xl">
                  <div className="h-4 w-32 animate-pulse rounded bg-secondary" />
                  <div className="h-8 w-3/4 animate-pulse rounded-lg bg-secondary" />
                </div>
                <div className="grid gap-6 md:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-border bg-background p-6 space-y-3"
                    >
                      <div className="h-9 w-9 animate-pulse rounded-lg bg-secondary" />
                      <div className="h-5 w-2/3 animate-pulse rounded bg-secondary" />
                      <div className="h-4 w-full animate-pulse rounded bg-secondary/70" />
                      <div className="h-4 w-4/5 animate-pulse rounded bg-secondary/70" />
                    </div>
                  ))}
                </div>
              </div>
            </section>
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
            {/* SECTION 1 — Héro éditorial plein écran (mobile-first : photo en tête, CTA plein écran) */}
            <section
              ref={heroSectionRef}
              className="lg:min-h-[calc(100svh-4rem)] flex items-center overflow-x-clip"
            >
              <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
                <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
                  {/* Colonne texte (2e sur mobile, 1re sur desktop) */}
                  <div className="order-2 lg:order-1 lg:col-span-5 space-y-5 sm:space-y-6">
                    <motion.div
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.55, ease: CSP_EASE }}
                      className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-primary"
                    >
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.65, ease: CSP_EASE }}
                        className="h-px w-6 sm:w-8 origin-left bg-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span>Enseignement secondaire · de la 6ème en Terminale</span>
                    </motion.div>

                    <MaskReveal delay={0.08}>
                      <h1 className="font-display text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                        {school.name}
                      </h1>
                    </MaskReveal>

                    {school.slogan ? (
                      <motion.p
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.18, ease: CSP_EASE }}
                        className="text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg"
                      >
                        {school.slogan}
                      </motion.p>
                    ) : null}

                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.28, ease: CSP_EASE }}
                      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 pt-1"
                    >
                      <Link
                        to={ctaTarget}
                        className={buttonClasses({
                          variant: 'primary',
                          size: 'lg',
                          className: 'w-full sm:w-auto justify-center',
                        })}
                      >
                        {user ? 'Accéder à mon espace' : 'Accéder au portail des notes'}
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </Link>
                      <a
                        href="#localisation"
                        className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-accent hover:bg-secondary/60 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:underline sm:underline-offset-4 transition-colors"
                      >
                        <MapPin className="h-4 w-4" strokeWidth={1.75} />
                        Nous localiser
                      </a>
                    </motion.div>

                    {/* Chiffres clés avec compteur animé */}
                    {school.key_figures.length > 0 ? (
                      <motion.dl
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.65, delay: 0.38, ease: CSP_EASE }}
                        className="grid grid-cols-2 gap-2.5 border-t border-border pt-5 sm:grid-cols-4 sm:gap-x-6 sm:gap-y-4 lg:grid-cols-2"
                      >
                        {school.key_figures.map((fig, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-border bg-card p-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
                          >
                            <dt className="text-[11px] sm:text-xs text-muted-foreground">
                              {fig.label}
                            </dt>
                            <dd className="mt-0.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-foreground">
                              <CountUpValue value={fig.value} />
                            </dd>
                          </div>
                        ))}
                      </motion.dl>
                    ) : null}
                  </div>

                  {/* Photo des élèves (en tête sur mobile, à droite sur desktop) */}
                  <div className="order-1 lg:order-2 lg:col-span-7 relative">
                    <motion.figure
                      initial={{ opacity: 0, scale: 0.96, y: 16 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.85, delay: 0.1, ease: CSP_EASE }}
                      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
                    >
                      <div className="relative overflow-hidden">
                        <motion.img
                          src={heroImage}
                          alt={CSP_DATA.heroCaption}
                          fetchPriority="high"
                          style={prefersReducedMotion ? undefined : { scale: heroImageScale, y: heroImageY }}
                          className="aspect-[4/3] sm:aspect-[16/10] w-full object-cover object-center"
                        />
                        {/* Badge mobile discret sur la photo */}
                        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-border/80 bg-card/95 px-3 py-1 text-[11px] font-semibold text-primary shadow-sm backdrop-blur-sm lg:hidden">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                          <span>6ème – Terminale · Année {CSP_DATA.activeYearLabel}</span>
                        </div>
                      </div>
                      <figcaption className="hidden sm:flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                        <span>{CSP_DATA.heroCaption}</span>
                        <span className="font-mono font-medium text-primary">
                          Année {CSP_DATA.activeYearLabel}
                        </span>
                      </figcaption>
                    </motion.figure>

                    {/* Repère flottant discret ancré sur le bord */}
                    <motion.div
                      initial={{ opacity: 0, y: 18, x: -10 }}
                      animate={{ opacity: 1, y: 0, x: 0 }}
                      transition={{ duration: 0.65, delay: 0.5, ease: CSP_EASE }}
                      className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur-sm sm:absolute sm:-bottom-5 sm:left-5 sm:mt-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Award className="h-5 w-5" strokeWidth={1.7} />
                      </span>
                      <div className="text-xs">
                        <p className="font-semibold text-foreground">Notes vérifiées & bulletins A4</p>
                        <p className="text-muted-foreground">
                          Accès sécurisé Parents · Enseignants · Direction
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 2 — Pourquoi choisir le CSP (arguments de confiance + témoignages) */}
            <section
              id="pourquoi"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-card py-16 lg:py-20"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                <div className="max-w-2xl space-y-3">
                  <FadeInUp>
                    <p className="text-sm font-medium text-primary">
                      Confiance des familles
                    </p>
                  </FadeInUp>
                  <MaskReveal delay={0.05}>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      Pourquoi inscrire votre enfant au Complexe Scolaire Protestant
                    </h2>
                  </MaskReveal>
                  <FadeInUp delay={0.1}>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                      Un environnement d’exigence et de bienveillance où chaque élève est suivi de près, et où chaque parent reste informé sans attendre la fin du trimestre.
                    </p>
                  </FadeInUp>
                </div>

                <StaggerContainer className="grid gap-5 md:grid-cols-2" stagger={0.09}>
                  {CSP_DATA.whyChooseCsp.map((item) => (
                    <StaggerItem key={item.title}>
                      <motion.div
                        whileHover={{ y: -3 }}
                        transition={{ duration: 0.22, ease: CSP_EASE }}
                        className="h-full rounded-2xl border border-border bg-background p-6 space-y-3 transition-colors hover:border-primary/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-primary-soft px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                            {item.metric}
                          </span>
                          <CheckCircle2 className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                        </div>
                        <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                        <p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                      </motion.div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </section>

            {/* SECTION 3 — Scolarité par classe & dossier d'inscription */}
            <section
              id="scolarite"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-background py-16 lg:py-20"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-2xl space-y-2">
                    <FadeInUp>
                      <p className="text-sm font-medium text-accent">
                        Transparence des frais · Année {CSP_DATA.activeYearLabel}
                      </p>
                    </FadeInUp>
                    <MaskReveal delay={0.05}>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Frais de scolarité de la 6ème en Terminale
                      </h2>
                    </MaskReveal>
                    <FadeInUp delay={0.1}>
                      <p className="text-sm text-muted-foreground">{CSP_DATA.tuitionNote}</p>
                    </FadeInUp>
                  </div>

                  {school.contact.phones[0] ? (
                    <FadeInUp delay={0.12}>
                      <a
                        href={`tel:${school.contact.phones[0].replace(/\s+/g, '')}`}
                        className={buttonClasses({ variant: 'primary', size: 'md' })}
                      >
                        <Phone className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        Inscrire mon enfant
                      </a>
                    </FadeInUp>
                  ) : null}
                </div>

                {/* Vue mobile cartes scolarité */}
                <div className="grid gap-4 sm:hidden">
                  {CSP_DATA.tuition.map((row) => (
                    <div
                      key={row.levels}
                      className={cn(
                        'rounded-2xl border bg-card p-5 space-y-3 shadow-sm',
                        row.highlight ? 'border-primary/40' : 'border-border',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-accent">{row.cycle}</p>
                          <p className="text-base font-semibold text-foreground">{row.levels}</p>
                        </div>
                        <p className="font-mono text-lg font-semibold tabular-nums text-primary shrink-0">
                          {row.annualTuition}
                        </p>
                      </div>
                      <div className="border-t border-border pt-3 text-xs text-muted-foreground space-y-1">
                        <p>
                          Inscription : <span className="font-mono font-medium text-foreground">{row.registrationFee}</span>
                        </p>
                        <p>Échéancier : {row.installments}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Vue desktop tableau scolarité */}
                <FadeInUp className="hidden sm:block overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border bg-secondary/70 text-left text-xs text-muted-foreground">
                        <th className="py-3.5 px-5 font-semibold">Cycle</th>
                        <th className="py-3.5 px-5 font-semibold">Classes concernées</th>
                        <th className="py-3.5 px-5 font-semibold text-right">Inscription</th>
                        <th className="py-3.5 px-5 font-semibold text-right">Scolarité annuelle</th>
                        <th className="py-3.5 px-5 font-semibold">Modalités de règlement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {CSP_DATA.tuition.map((row) => (
                        <tr
                          key={row.levels}
                          className={cn(
                            'transition-colors hover:bg-background/70',
                            row.highlight && 'bg-primary-soft/20',
                          )}
                        >
                          <td className="py-4 px-5 text-xs font-semibold text-accent">
                            {row.cycle}
                          </td>
                          <td className="py-4 px-5 font-semibold text-foreground">{row.levels}</td>
                          <td className="py-4 px-5 text-right font-mono tabular-nums text-muted-foreground">
                            {row.registrationFee}
                          </td>
                          <td className="py-4 px-5 text-right font-mono text-base font-semibold tabular-nums text-primary">
                            {row.annualTuition}
                          </td>
                          <td className="py-4 px-5 text-xs text-muted-foreground">
                            {row.installments}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </FadeInUp>

                {/* Pièces à fournir pour l'inscription */}
                <FadeInUp delay={0.1}>
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                    <h3 className="text-base font-semibold text-foreground mb-4">
                      Pièces à fournir pour toute nouvelle inscription
                    </h3>
                    <ul className="grid gap-3 sm:grid-cols-2 text-sm text-muted-foreground">
                      {CSP_DATA.enrollmentDocuments.map((doc) => (
                        <li key={doc} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                            strokeWidth={1.75}
                          />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </FadeInUp>
              </div>
            </section>

            {/* SECTION 4 — Portail & aperçu mobile interactif animé */}
            <section
              id="portail"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-y border-border bg-card py-16 lg:py-20"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-6 space-y-8">
                    <div className="space-y-3">
                      <FadeInUp>
                        <p className="text-sm font-medium text-accent">Suivi scolaire transparent</p>
                      </FadeInUp>
                      <MaskReveal delay={0.05}>
                        <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                          Les notes confirmées et bulletins, accessibles depuis votre téléphone
                        </h2>
                      </MaskReveal>
                      <FadeInUp delay={0.12}>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          Chaque évaluation suit un circuit de validation rigoureux : saisie par l’enseignant, vérification par la direction, puis mise à disposition immédiate des familles.
                        </p>
                      </FadeInUp>
                    </div>

                    <StaggerContainer className="space-y-4" stagger={0.1}>
                      {school.highlights.map((item, idx) => {
                        const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length]!;
                        return (
                          <StaggerItem key={idx}>
                            <motion.div
                              whileHover={{ x: 4 }}
                              transition={{ duration: 0.2, ease: CSP_EASE }}
                              className="flex gap-4 rounded-xl border border-transparent p-3 -mx-3 transition-colors hover:border-border hover:bg-background/70"
                            >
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
                            </motion.div>
                          </StaggerItem>
                        );
                      })}
                    </StaggerContainer>
                  </div>

                  {/* Aperçu mobile interactif animé */}
                  <RevealFrame className="lg:col-span-6 flex justify-center lg:justify-end" delay={0.14}>
                    <div className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-sm">
                      {/* Sélecteur fratrie animé */}
                      <div className="mb-4 flex gap-2 rounded-xl border border-border bg-card p-1">
                        {CSP_DATA.landingPreviewStudents.map((st, idx) => {
                          const active = idx === previewIdx;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setPreviewIdx(idx)}
                              className="relative flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                            >
                              {active ? (
                                <motion.span
                                  layoutId="preview-student-pill"
                                  transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                                  className="absolute inset-0 rounded-lg bg-primary shadow-sm"
                                />
                              ) : null}
                              <span
                                className={cn(
                                  'relative z-10',
                                  active
                                    ? 'text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {st.name.split(' ')[0]} · {st.classroom}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={previewStudent.id}
                          initial={{ opacity: 0, y: 12 }}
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
                            {previewStudent.grades.map((g, idx) => (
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
                                    transition={{
                                      duration: 0.6,
                                      delay: idx * 0.08,
                                      ease: CSP_EASE,
                                    }}
                                    className="h-full rounded-full bg-primary"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      </AnimatePresence>

                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Validé par la Direction
                        </span>
                        <span>Bulletin A4 prêt</span>
                      </div>
                    </div>
                  </RevealFrame>
                </div>
              </div>
            </section>

            {/* SECTION 3 — Comment démarrer avec ligne de progression animée */}
            <section
              id="parcours"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center bg-background py-16"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl space-y-2 mb-12">
                  <FadeInUp>
                    <p className="text-sm font-medium text-primary">Première connexion</p>
                  </FadeInUp>
                  <MaskReveal delay={0.06}>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      Comment accéder au suivi de votre enfant
                    </h2>
                  </MaskReveal>
                </div>

                <div className="relative">
                  {/* Ligne horizontale animée au scroll (desktop) */}
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.9, ease: CSP_EASE }}
                    className="hidden md:block absolute top-5 left-0 right-0 h-0.5 origin-left bg-border"
                    aria-hidden="true"
                  />

                  <StaggerContainer className="grid gap-8 md:grid-cols-3" stagger={0.14}>
                    {CSP_DATA.portalSteps.map((item) => (
                      <StaggerItem key={item.step}>
                        <motion.div
                          whileHover={{ y: -4 }}
                          transition={{ duration: 0.22, ease: CSP_EASE }}
                          className="relative space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
                        >
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-mono text-sm font-semibold">
                            {item.step}
                          </div>
                          <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {item.text}
                          </p>
                        </motion.div>
                      </StaggerItem>
                    ))}
                  </StaggerContainer>
                </div>
              </div>
            </section>

            {/* SECTION 4 — Parcours interactif 6ème -> Terminale */}
            <section
              id="etablissement"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-card py-16"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <FadeInUp>
                      <p className="text-sm font-medium text-accent">À propos du collège et lycée</p>
                    </FadeInUp>
                    <MaskReveal delay={0.05}>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Un parcours complet de la 6ème en Terminale
                      </h2>
                    </MaskReveal>
                  </div>

                  <FadeInUp
                    delay={0.12}
                    className="lg:col-span-7 space-y-4 text-base leading-relaxed text-muted-foreground max-w-2xl"
                  >
                    {school.about.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </FadeInUp>
                </div>

                {/* Frise interactive des 7 niveaux */}
                {levels.length > 0 ? (
                  <FadeInUp delay={0.15} className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7 rounded-2xl border border-border bg-background p-2">
                      {levels.map((lvl, idx) => {
                        const isSelected = idx === activeLevelIdx;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setActiveLevelIdx(idx)}
                            onMouseEnter={() => setActiveLevelIdx(idx)}
                            className="relative rounded-xl px-3 py-3 text-center text-sm font-semibold transition-colors"
                          >
                            {isSelected ? (
                              <motion.span
                                layoutId="landing-level-pill"
                                transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                                className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                              />
                            ) : null}
                            <span
                              className={cn(
                                'relative z-10',
                                isSelected
                                  ? 'text-primary-foreground'
                                  : 'text-foreground hover:text-primary',
                              )}
                            >
                              {lvl}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={selectedLevel}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22, ease: CSP_EASE }}
                        className="flex flex-col gap-1 rounded-xl border border-border bg-background px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold text-accent">{cycleInfo.cycle}</p>
                          <p className="text-sm font-medium text-foreground">
                            Classe de {selectedLevel} — {cycleInfo.exam}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">
                          Suivi des notes & bulletins A4 inclus
                        </span>
                      </motion.div>
                    </AnimatePresence>
                  </FadeInUp>
                ) : null}
              </div>
            </section>

            {/* SECTION 5 — Contact actionnable (plein écran) */}
            <section
              id="contact"
              className="scroll-mt-16 min-h-[calc(100svh-4rem)] flex items-center border-t border-border bg-background py-16"
            >
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-4 space-y-3">
                    <FadeInUp>
                      <p className="text-sm font-medium text-primary">Secrétariat et direction</p>
                    </FadeInUp>
                    <MaskReveal delay={0.05}>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Nous contacter
                      </h2>
                    </MaskReveal>
                    <FadeInUp delay={0.12}>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Besoin d’un accès parent, d’une réinitialisation de mot de passe ou d’un renseignement d’inscription ?
                      </p>
                    </FadeInUp>
                  </div>

                  <StaggerContainer className="lg:col-span-8 grid gap-5 sm:grid-cols-2" stagger={0.08}>
                    {school.contact.phones.length > 0 ? (
                      <StaggerItem>
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.2, ease: CSP_EASE }}
                          className="h-full rounded-2xl border border-border bg-card p-5 space-y-2 shadow-sm transition-colors hover:border-primary/50"
                        >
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
                        </motion.div>
                      </StaggerItem>
                    ) : null}

                    {school.contact.email ? (
                      <StaggerItem>
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.2, ease: CSP_EASE }}
                          className="h-full rounded-2xl border border-border bg-card p-5 space-y-2 shadow-sm transition-colors hover:border-accent/50"
                        >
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
                        </motion.div>
                      </StaggerItem>
                    ) : null}

                    {school.contact.address ? (
                      <StaggerItem>
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.2, ease: CSP_EASE }}
                          className="h-full rounded-2xl border border-border bg-card p-5 space-y-2 shadow-sm transition-colors hover:border-primary/50"
                        >
                          <div className="flex items-center gap-2 text-primary">
                            <MapPin className="h-4 w-4" strokeWidth={1.75} />
                            <span className="text-sm font-semibold text-foreground">Adresse</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{school.contact.address}</p>
                        </motion.div>
                      </StaggerItem>
                    ) : null}

                    {school.contact.opening_hours ? (
                      <StaggerItem>
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.2, ease: CSP_EASE }}
                          className="h-full rounded-2xl border border-border bg-card p-5 space-y-2 shadow-sm transition-colors hover:border-accent/50"
                        >
                          <div className="flex items-center gap-2 text-accent">
                            <Clock className="h-4 w-4" strokeWidth={1.75} />
                            <span className="text-sm font-semibold text-foreground">
                              Horaires du secrétariat
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {school.contact.opening_hours}
                          </p>
                        </motion.div>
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
            <FadeInUp className="lg:col-span-5 space-y-4">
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
                  className={buttonClasses({ variant: 'accent', size: 'sm' })}
                >
                  <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Ouvrir dans Google Maps
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </a>
                <Link
                  to={ctaTarget}
                  className={buttonClasses({ variant: 'outline', size: 'sm' })}
                >
                  {ctaLabel}
                </Link>
              </div>
            </FadeInUp>

            <RevealFrame delay={0.1} className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
                <iframe
                  title="Localisation Google Maps du Complexe Scolaire Protestant"
                  src={CSP_DATA.location.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-56 w-full border-0 sm:h-64"
                />
              </div>
            </RevealFrame>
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
