import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const PORTO_NOVO_TZ = 'Africa/Porto-Novo';

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: PORTO_NOVO_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: PORTO_NOVO_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Formate une note décimale (0 à 20) en notation française (ex: 14,50).
 */
export function formatGrade(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString('fr-FR', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export interface ParsedGradeResult {
  valid: boolean;
  value: number | null;
  error?: string;
}

/**
 * Valide une note saisie au clavier (virgule ou point) :
 * - vide => null (non saisie)
 * - nombre entre 0 et 20 par pas de 0,25 (ex: 12, 14.5, 16,75, 18,25)
 */
export function parseGradeInput(raw: string): ParsedGradeResult {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { valid: true, value: null };
  }
  const normalized = trimmed.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return { valid: false, value: null, error: 'Format invalide (ex. 14,5 ou 12,75)' };
  }
  const num = Number(normalized);
  if (Number.isNaN(num) || num < 0 || num > 20) {
    return { valid: false, value: null, error: 'La note doit être comprise entre 0 et 20' };
  }
  const scaled = Math.round(num * 100);
  if (scaled % 25 !== 0) {
    return { valid: false, value: null, error: 'Pas de 0,25 requis (ex. ,00 ,25 ,50 ,75)' };
  }
  return { valid: true, value: scaled / 100 };
}

export function getAppreciation(average: number | null | undefined): string {
  if (average === null || average === undefined) return 'En attente de notes';
  if (average >= 16) return 'Très bien';
  if (average >= 14) return 'Bien';
  if (average >= 12) return 'Assez bien';
  if (average >= 10) return 'Passable';
  return 'Insuffisant — efforts à fournir';
}

export async function purgePwaCache(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'PURGE_AUTH_CACHE' });
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Nettoyage silencieux si non supporté par le navigateur
  }
}
