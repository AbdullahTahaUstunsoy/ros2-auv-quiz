import { describe, expect, it } from 'vitest';
import {
  PER_QUESTION_SECONDS,
  createSession,
  currentId,
  remainingSeconds,
  sessionReducer,
  type QuizSettings,
  type Session,
} from '../../src/ui/session';
import { makePool, makeQuestion } from '../engine/fixtures';

const pool = [
  ...makePool(['a', 'b', 'c'], 4),
  makeQuestion({ id: 'm-001', category: 'm', type: 'multiple', answer: [0, 2] }),
];

const settings = (over: Partial<QuizSettings> = {}): QuizSettings => ({
  config: { mode: 'category', categories: [], count: 5, difficulty: 'mixed' },
  feedback: 'exam',
  timer: 'off',
  ...over,
});

const start = (over: Partial<QuizSettings> = {}) => createSession(pool, settings(over), 42, 0);

describe('sessionReducer', () => {
  it('single soruda yeni seçim öncekinin yerini alır; temizle cevabı siler', () => {
    let s = start();
    s = sessionReducer(s, { type: 'toggle', optionIndex: 1, multiple: false });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 3, multiple: false });
    expect(s.responses[currentId(s)]).toEqual([3]);
    s = sessionReducer(s, { type: 'clear' });
    expect(s.responses[currentId(s)]).toBeUndefined();
  });

  it('multiple soruda seçenekler aç/kapa yapılır', () => {
    let s: Session = createSession(
      pool,
      settings({
        config: {
          mode: 'review',
          categories: [],
          count: 'all',
          difficulty: 'mixed',
          questionIds: ['m-001'],
        },
      }),
      1,
      0,
    );
    s = sessionReducer(s, { type: 'toggle', optionIndex: 2, multiple: true });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 0, multiple: true });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 4, multiple: true });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 4, multiple: true });
    expect(s.responses['m-001']).toEqual([0, 2]);
  });

  it('kilitli soruda cevap değiştirilemez', () => {
    let s = start({ feedback: 'learn' });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 1, multiple: false });
    s = sessionReducer(s, { type: 'lock' });
    s = sessionReducer(s, { type: 'toggle', optionIndex: 2, multiple: false });
    s = sessionReducer(s, { type: 'clear' });
    expect(s.responses[currentId(s)]).toEqual([1]);
  });

  it('işaretleme aç/kapa yapılır', () => {
    let s = sessionReducer(start(), { type: 'flag' });
    expect(s.flagged[currentId(s)]).toBe(true);
    s = sessionReducer(s, { type: 'flag' });
    expect(s.flagged[currentId(s)]).toBeUndefined();
  });

  it('sınav modunda soru başı süre dolunca soru kilitlenir ve sonrakine geçilir', () => {
    let s = start({ timer: 'per-question' });
    const first = currentId(s);
    s = sessionReducer(s, { type: 'tick', now: (PER_QUESTION_SECONDS - 1) * 1000 });
    expect(s.index).toBe(0);
    s = sessionReducer(s, { type: 'tick', now: PER_QUESTION_SECONDS * 1000 });
    expect(s.locked[first]).toBe(true);
    expect(s.index).toBe(1);
    expect(remainingSeconds(s)).toBe(PER_QUESTION_SECONDS);
  });

  it('öğrenme modunda süre dolunca soru kilitlenir ama yerinde kalınır (açıklama gösterilir)', () => {
    let s = start({ timer: 'per-question', feedback: 'learn' });
    s = sessionReducer(s, { type: 'tick', now: PER_QUESTION_SECONDS * 1000 });
    expect(s.index).toBe(0);
    expect(s.locked[currentId(s)]).toBe(true);
  });

  it('gözden geçirme ekranında soru başı süre işlemez; dönünce süre yeniden başlar', () => {
    let s = start({ timer: 'per-question' });
    s = sessionReducer(s, { type: 'review', open: true });
    expect(remainingSeconds(s)).toBeNull();
    s = sessionReducer(s, { type: 'tick', now: 10 * PER_QUESTION_SECONDS * 1000 });
    expect(Object.keys(s.locked)).toEqual([]);
    s = sessionReducer(s, { type: 'review', open: false });
    expect(remainingSeconds(s)).toBe(PER_QUESTION_SECONDS);
  });

  it('toplam süre dolunca test sona erer', () => {
    let s = start({ timer: 'total' });
    s = sessionReducer(s, { type: 'tick', now: s.items.length * 60 * 1000 });
    expect(s.expired).toBe(true);
    s = sessionReducer(s, { type: 'toggle', optionIndex: 0, multiple: false });
    expect(s.responses[currentId(s)]).toBeUndefined();
  });
});
