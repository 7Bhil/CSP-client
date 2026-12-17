import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { CSP_EASE } from './motionConstants';

export function ScrollProgressBar() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      style={{ scaleX: smoothScaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-1 origin-left bg-primary"
      aria-hidden="true"
    />
  );
}

export function FadeInUp({
  children,
  delay = 0,
  duration = 0.55,
  className,
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration, delay, ease: CSP_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className,
  stagger = 0.09,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.18 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: CSP_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealFrame({
  children,
  delay = 0.12,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 16 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: CSP_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Révélation éditoriale par masque vertical (effet titre de magazine / film).
 */
export function MaskReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div className="overflow-hidden">
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, delay, ease: CSP_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Compteur animé à l'entrée dans le viewport pour les chiffres clés (ex. "850+", "94 %").
 * Si la valeur ne commence pas par un nombre (ex. "6ème – Tle"), elle s'affiche directement.
 */
export function CountUpValue({ value, className }: { value: string; className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const match = value.match(/^(\d+)(.*)$/);
  const target = match ? Number(match[1]) : null;
  const suffix = match ? match[2] : '';
  const [display, setDisplay] = useState<string>(
    target !== null && !prefersReducedMotion ? `0${suffix}` : value,
  );

  useEffect(() => {
    if (!inView || target === null || prefersReducedMotion) return;
    const controls = animate(0, target, {
      duration: 1.1,
      ease: CSP_EASE,
      onUpdate: (latest) => {
        setDisplay(`${Math.round(latest)}${suffix}`);
      },
    });
    return () => controls.stop();
  }, [inView, target, suffix, prefersReducedMotion]);

  return (
    <span ref={ref} className={className}>
      {target !== null && !prefersReducedMotion ? display : value}
    </span>
  );
}
