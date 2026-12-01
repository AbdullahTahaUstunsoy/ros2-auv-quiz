import type { QuizMode } from '../engine/selection';

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} sa ${m} dk`;
  if (m > 0) return `${m} dk ${String(sec).padStart(2, '0')} sn`;
  return `${sec} sn`;
}

/** Geri sayım göstergesi: 01:05 */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export const formatPercent = (p: number) =>
  `%${p.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;

export const MODE_LABELS: Record<QuizMode, string> = {
  quick: 'Hızlı test',
  category: 'Kategori testi',
  exam: 'Tam sınav',
  review: 'Yanlışları tekrar',
};

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
