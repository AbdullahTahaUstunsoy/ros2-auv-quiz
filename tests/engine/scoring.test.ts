import { describe, expect, it } from 'vitest';
import { STRATEGIES, answerStatus, scoreQuiz, weakestCategories } from '../../src/engine/scoring';
import { makeQuestion } from './fixtures';

describe('puanlama stratejileri', () => {
  const single = makeQuestion({ answer: [2] });
  const multiple = makeQuestion({ type: 'multiple', answer: [0, 3] });
  const tf = makeQuestion({ type: 'true_false', options: ['Doğru', 'Yanlış'], answer: [1] });
  const ordering = makeQuestion({
    type: 'ordering',
    options: ['a', 'b', 'c', 'd'],
    answer: [0, 1, 2, 3],
  });

  it('single: yalnızca doğru tek seçenek', () => {
    expect(STRATEGIES.single.isCorrect(single, [2])).toBe(true);
    expect(STRATEGIES.single.isCorrect(single, [1])).toBe(false);
    expect(STRATEGIES.single.isCorrect(single, [2, 1])).toBe(false);
  });

  it('true_false', () => {
    expect(STRATEGIES.true_false.isCorrect(tf, [1])).toBe(true);
    expect(STRATEGIES.true_false.isCorrect(tf, [0])).toBe(false);
  });

  it('multiple: ya hep ya hiç', () => {
    expect(STRATEGIES.multiple.isCorrect(multiple, [3, 0])).toBe(true);
    expect(STRATEGIES.multiple.isCorrect(multiple, [0])).toBe(false); // eksik
    expect(STRATEGIES.multiple.isCorrect(multiple, [0, 3, 4])).toBe(false); // fazladan yanlış
    expect(STRATEGIES.multiple.isCorrect(multiple, [0, 0])).toBe(false);
  });

  it('ordering: tam doğru sıra', () => {
    expect(STRATEGIES.ordering.isCorrect(ordering, [0, 1, 2, 3])).toBe(true);
    expect(STRATEGIES.ordering.isCorrect(ordering, [1, 0, 2, 3])).toBe(false);
    expect(STRATEGIES.ordering.isCorrect(ordering, [0, 1, 2])).toBe(false);
  });

  it('boş cevap "blank" sayılır', () => {
    expect(answerStatus(single, undefined)).toBe('blank');
    expect(answerStatus(single, [])).toBe('blank');
    expect(answerStatus(single, [2])).toBe('correct');
    expect(answerStatus(single, [0])).toBe('wrong');
  });
});

describe('scoreQuiz', () => {
  const qs = [
    makeQuestion({ id: 'a-001', category: 'a', difficulty: 'easy', answer: [0] }), // 1 puan
    makeQuestion({ id: 'a-002', category: 'a', difficulty: 'medium', answer: [1] }), // 2 puan
    makeQuestion({
      id: 'b-001',
      category: 'b',
      difficulty: 'hard',
      type: 'multiple',
      answer: [0, 1],
    }), // 3 puan
    makeQuestion({ id: 'c-001', category: 'c', difficulty: 'medium', answer: [4] }), // 2 puan
  ];

  it('zorluğa göre puan, boş = 0, yanlış eksi puan getirmez', () => {
    const r = scoreQuiz(qs, { 'a-001': [0], 'a-002': [3], 'b-001': [0, 1] });
    expect(r.maxPoints).toBe(8);
    expect(r.points).toBe(4);
    expect(r.percent).toBe(50);
    expect([r.correct, r.wrong, r.blank]).toEqual([2, 1, 1]);
    expect(r.passed).toBe(false);
    expect(r.missedIds).toEqual(['a-002', 'c-001']);
  });

  it('kategori kırılımı doğru hesaplanır', () => {
    const r = scoreQuiz(qs, { 'a-001': [0], 'a-002': [3], 'b-001': [0, 1] });
    const a = r.byCategory.find((c) => c.category === 'a')!;
    expect(a).toMatchObject({ correct: 1, wrong: 1, blank: 0, total: 2, points: 1, maxPoints: 3 });
    expect(a.percent).toBeCloseTo(33.3);
    expect(r.byCategory.find((c) => c.category === 'b')!.percent).toBe(100);
    expect(r.byCategory.find((c) => c.category === 'c')!.blank).toBe(1);
  });

  it('%70 ve üzeri başarılıdır', () => {
    const r = scoreQuiz(qs, { 'a-001': [0], 'a-002': [1], 'b-001': [0, 1] });
    expect(r.percent).toBe(75);
    expect(r.passed).toBe(true);
  });

  it('boş test sıfıra bölme hatası vermez', () => {
    const r = scoreQuiz([], {});
    expect(r.percent).toBe(0);
    expect(r.maxPoints).toBe(0);
  });

  it('en zayıf 2 kategori bulunur; %100 olanlar hariç', () => {
    const r = scoreQuiz(qs, { 'a-001': [0], 'a-002': [3], 'b-001': [0, 1] });
    expect(weakestCategories(r.byCategory)).toEqual(['c', 'a']);
    expect(weakestCategories(r.byCategory.slice(0, 2))).toEqual([]);
  });
});
