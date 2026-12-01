import { describe, expect, it } from 'vitest';
import {
  MAX_HISTORY,
  STORAGE_KEYS,
  aggregateByCategory,
  collectWrongIds,
  createHistoryStore,
  readPreference,
  writePreference,
  type HistoryEntry,
  type KeyValueStorage,
} from '../../src/engine/history';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

/** Her işlemde hata fırlatan depolama (gizli mod / kota dolu / devre dışı). */
const throwingStorage: KeyValueStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};

const entry = (id: string, over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id,
  date: '2026-01-01T00:00:00.000Z',
  mode: 'quick',
  categories: [],
  points: 5,
  maxPoints: 10,
  percent: 50,
  correct: 3,
  wrong: 2,
  blank: 0,
  durationSec: 60,
  byCategory: [{ category: 'tf', correct: 1, total: 2, points: 2, maxPoints: 4, percent: 50 }],
  questionIds: ['q1', 'q2'],
  wrongIds: ['q2'],
  ...over,
});

describe('createHistoryStore', () => {
  it('kaydeder, en yeniyi başa koyar ve temizler', () => {
    const store = createHistoryStore(new MemoryStorage());
    expect(store.available).toBe(true);
    store.add(entry('1'));
    store.add(entry('2'));
    expect(store.load().map((e) => e.id)).toEqual(['2', '1']);
    store.clear();
    expect(store.load()).toEqual([]);
  });

  it(`en fazla ${MAX_HISTORY} kayıt tutar`, () => {
    const store = createHistoryStore(new MemoryStorage());
    for (let i = 0; i < MAX_HISTORY + 5; i++) store.add(entry(String(i)));
    expect(store.load()).toHaveLength(MAX_HISTORY);
  });

  it('localStorage hata fırlatırsa çökmez', () => {
    const store = createHistoryStore(throwingStorage);
    expect(() => store.add(entry('1'))).not.toThrow();
    expect(store.load()).toEqual([]);
    expect(() => store.clear()).not.toThrow();
  });

  it('depolama yoksa (null) çalışmaya devam eder', () => {
    const store = createHistoryStore(null);
    expect(store.available).toBe(false);
    expect(store.add(entry('1'))).toHaveLength(1);
    expect(store.load()).toEqual([]);
  });

  it('bozuk JSON veya geçersiz kayıtlar yok sayılır', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEYS.history, '{bozuk');
    expect(createHistoryStore(s).load()).toEqual([]);
    s.setItem(STORAGE_KEYS.history, JSON.stringify([entry('ok'), { foo: 1 }, null]));
    expect(
      createHistoryStore(s)
        .load()
        .map((e) => e.id),
    ).toEqual(['ok']);
  });
});

describe('tercihler', () => {
  it('okur/yazar; hata durumunda güvenli döner', () => {
    const s = new MemoryStorage();
    expect(writePreference(STORAGE_KEYS.theme, 'dark', s)).toBe(true);
    expect(readPreference(STORAGE_KEYS.theme, s)).toBe('dark');
    expect(writePreference(STORAGE_KEYS.theme, 'dark', throwingStorage)).toBe(false);
    expect(readPreference(STORAGE_KEYS.theme, throwingStorage)).toBeNull();
  });
});

describe('collectWrongIds / aggregateByCategory', () => {
  it('sonradan doğru çözülen soru listeden çıkar', () => {
    const newest = entry('2', { questionIds: ['q2', 'q3'], wrongIds: ['q3'] });
    const older = entry('1', { questionIds: ['q1', 'q2'], wrongIds: ['q1', 'q2'] });
    expect(collectWrongIds([newest, older]).sort()).toEqual(['q1', 'q3']);
  });

  it('kategori bazında toplam ilerlemeyi hesaplar', () => {
    const agg = aggregateByCategory([entry('1'), entry('2')]);
    expect(agg).toEqual([{ category: 'tf', correct: 2, total: 4, attempts: 2, percent: 50 }]);
  });
});
