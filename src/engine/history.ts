import type { CategoryResult } from './scoring';
import type { QuizMode } from './selection';

/**
 * Tarayıcı depolaması. localStorage'a erişim YALNIZCA bu dosyada yapılır ve her erişim
 * try/catch içindedir: depolama kapalı/dolu/erişilemez ise uygulama çalışmaya devam eder.
 */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const STORAGE_KEYS = {
  history: 'ros2quiz.history.v1',
  theme: 'ros2quiz.theme',
  userName: 'ros2quiz.userName',
} as const;

export const MAX_HISTORY = 100;

export interface HistoryEntry {
  id: string;
  date: string; // ISO
  mode: QuizMode;
  categories: string[];
  points: number;
  maxPoints: number;
  percent: number;
  correct: number;
  wrong: number;
  blank: number;
  durationSec: number;
  byCategory: Pick<
    CategoryResult,
    'category' | 'correct' | 'total' | 'points' | 'maxPoints' | 'percent'
  >[];
  /** Testteki tüm soruların id'leri. */
  questionIds: string[];
  /** Yanlış veya boş bırakılan soruların id'leri. */
  wrongIds: string[];
  userName?: string;
}

/** Varsayılan tarayıcı depolamasını güvenle döndürür; erişilemezse null. */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__ros2quiz_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

function readRaw(storage: KeyValueStorage | null, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(storage: KeyValueStorage | null, key: string, value: string | null): boolean {
  if (!storage) return false;
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function isEntry(x: unknown): x is HistoryEntry {
  if (!x || typeof x !== 'object') return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    typeof e.date === 'string' &&
    typeof e.percent === 'number' &&
    Array.isArray(e.byCategory) &&
    Array.isArray(e.wrongIds)
  );
}

export interface HistoryStore {
  readonly available: boolean;
  load(): HistoryEntry[];
  add(entry: HistoryEntry): HistoryEntry[];
  clear(): void;
}

export function createHistoryStore(
  storage: KeyValueStorage | null = getBrowserStorage(),
): HistoryStore {
  const load = (): HistoryEntry[] => {
    const raw = readRaw(storage, STORAGE_KEYS.history);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
    } catch {
      return [];
    }
  };
  return {
    available: storage !== null,
    load,
    add(entry) {
      const next = [entry, ...load()].slice(0, MAX_HISTORY);
      writeRaw(storage, STORAGE_KEYS.history, JSON.stringify(next));
      return next;
    },
    clear() {
      writeRaw(storage, STORAGE_KEYS.history, null);
    },
  };
}

/**
 * "Yanlışlarımı tekrar et" için soru id'leri: her sorunun EN SON çözüldüğü testteki durumuna bakılır.
 * Sonradan doğru çözülen soru listeden çıkar. `entries` en yeni kayıt başta olacak şekilde sıralıdır.
 */
export function collectWrongIds(entries: readonly HistoryEntry[]): string[] {
  const decided = new Set<string>();
  const wrong: string[] = [];
  for (const e of entries) {
    const wrongSet = new Set(e.wrongIds);
    for (const id of new Set([...(e.questionIds ?? []), ...e.wrongIds])) {
      if (decided.has(id)) continue;
      decided.add(id);
      if (wrongSet.has(id)) wrong.push(id);
    }
  }
  return wrong;
}

/** Tüm geçmiş üzerinden kategori bazında toplam ilerleme. */
export function aggregateByCategory(
  entries: readonly HistoryEntry[],
): { category: string; correct: number; total: number; percent: number; attempts: number }[] {
  const map = new Map<
    string,
    { correct: number; total: number; points: number; maxPoints: number; attempts: number }
  >();
  for (const e of entries) {
    for (const c of e.byCategory) {
      const m = map.get(c.category) ?? {
        correct: 0,
        total: 0,
        points: 0,
        maxPoints: 0,
        attempts: 0,
      };
      m.correct += c.correct;
      m.total += c.total;
      m.points += c.points;
      m.maxPoints += c.maxPoints;
      m.attempts += 1;
      map.set(c.category, m);
    }
  }
  return [...map.entries()].map(([category, m]) => ({
    category,
    correct: m.correct,
    total: m.total,
    attempts: m.attempts,
    percent: m.maxPoints === 0 ? 0 : Math.round((m.points / m.maxPoints) * 1000) / 10,
  }));
}

/** Basit tercih okuma/yazma (tema, kullanıcı adı). */
export function readPreference(
  key: string,
  storage: KeyValueStorage | null = getBrowserStorage(),
): string | null {
  return readRaw(storage, key);
}

export function writePreference(
  key: string,
  value: string | null,
  storage: KeyValueStorage | null = getBrowserStorage(),
): boolean {
  return writeRaw(storage, key, value);
}
