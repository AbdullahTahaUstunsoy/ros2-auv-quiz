import { describe, expect, it } from 'vitest';
import {
  EXAM_COUNT,
  QUICK_COUNT,
  buildQuiz,
  createRng,
  filterQuestions,
  pickBalanced,
  pickExam,
  shuffle,
} from '../../src/engine/selection';
import { makePool, makeQuestion } from './fixtures';

const CATS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11'];
const pool = makePool(CATS, 6); // 11 kategori × 18 soru

describe('createRng / shuffle', () => {
  it('aynı seed aynı diziyi üretir', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('farklı seed farklı karıştırma üretir', () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    expect(shuffle(items, createRng(1))).not.toEqual(shuffle(items, createRng(2)));
  });

  it('girdiyi değiştirmez ve aynı elemanları korur', () => {
    const items = [1, 2, 3, 4, 5];
    const out = shuffle(items, createRng(7));
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual(items);
  });

  it('üretilen sayılar [0,1) aralığındadır', () => {
    const r = createRng(123);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('filterQuestions', () => {
  it('kategori ve zorluğa göre süzer', () => {
    const out = filterQuestions(pool, ['c1', 'c2'], 'hard');
    expect(out).toHaveLength(12);
    expect(out.every((q) => ['c1', 'c2'].includes(q.category) && q.difficulty === 'hard')).toBe(
      true,
    );
  });
  it('boş kategori listesi tümü demektir', () => {
    expect(filterQuestions(pool, [], 'mixed')).toHaveLength(pool.length);
  });
});

describe('pickBalanced', () => {
  it('kategorilere dengeli dağıtır', () => {
    const picked = pickBalanced(pool, 22, createRng(5));
    const counts = CATS.map((c) => picked.filter((q) => q.category === c).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    expect(new Set(picked.map((q) => q.id)).size).toBe(22);
  });
  it('havuzdan fazlası istenirse havuz kadar döner', () => {
    expect(pickBalanced(pool.slice(0, 5), 50, createRng(1))).toHaveLength(5);
  });
});

describe('pickExam', () => {
  it('40 soru, %40/%40/%20 zorluk ve dengeli kategori dağılımı', () => {
    const exam = pickExam(pool, EXAM_COUNT, createRng(99));
    expect(exam).toHaveLength(40);
    expect(exam.filter((q) => q.difficulty === 'easy')).toHaveLength(16);
    expect(exam.filter((q) => q.difficulty === 'medium')).toHaveLength(16);
    expect(exam.filter((q) => q.difficulty === 'hard')).toHaveLength(8);
    const counts = CATS.map((c) => exam.filter((q) => q.category === c).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    expect(new Set(exam.map((q) => q.id)).size).toBe(40);
  });
  it('bir zorlukta yeterli soru yoksa diğerlerinden tamamlar', () => {
    const noHard = pool.filter((q) => q.difficulty !== 'hard');
    expect(pickExam(noHard, 40, createRng(3))).toHaveLength(40);
  });
});

describe('buildQuiz', () => {
  it('hızlı test 10 soru ve her soru farklı kategoriden', () => {
    const quiz = buildQuiz(
      pool,
      { mode: 'quick', categories: [], count: 10, difficulty: 'mixed' },
      1,
    );
    expect(quiz).toHaveLength(QUICK_COUNT);
    const cats = quiz.map((i) => pool.find((q) => q.id === i.questionId)!.category);
    expect(new Set(cats).size).toBe(10);
  });

  it('aynı seed ile aynı test (sorular ve seçenek sıraları) üretilir', () => {
    const cfg = {
      mode: 'category' as const,
      categories: ['c1', 'c2'],
      count: 20,
      difficulty: 'mixed' as const,
    };
    expect(buildQuiz(pool, cfg, 77)).toEqual(buildQuiz(pool, cfg, 77));
    expect(buildQuiz(pool, cfg, 77)).not.toEqual(buildQuiz(pool, cfg, 78));
  });

  it('kategori testi yalnızca seçilen kategorilerden ve zorluktan seçer; "tümü" tüm havuzu alır', () => {
    const quiz = buildQuiz(
      pool,
      { mode: 'category', categories: ['c3'], count: 'all', difficulty: 'medium' },
      4,
    );
    expect(quiz).toHaveLength(6);
    for (const item of quiz) {
      const q = pool.find((x) => x.id === item.questionId)!;
      expect(q.category).toBe('c3');
      expect(q.difficulty).toBe('medium');
    }
  });

  it('seçenek sırası geçerli bir permütasyondur', () => {
    const quiz = buildQuiz(
      pool,
      { mode: 'exam', categories: [], count: 40, difficulty: 'mixed' },
      8,
    );
    for (const item of quiz) expect([...item.optionOrder].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('true_false seçenekleri karıştırılmaz', () => {
    const tf = makeQuestion({
      id: 'tf-001',
      category: 'tf',
      type: 'true_false',
      options: ['Doğru', 'Yanlış'],
      optionExplanations: undefined,
    });
    for (let seed = 0; seed < 20; seed++) {
      const [item] = buildQuiz(
        [tf],
        { mode: 'quick', categories: [], count: 10, difficulty: 'mixed' },
        seed,
      );
      expect(item!.optionOrder).toEqual([0, 1]);
    }
  });

  it("review modu yalnızca verilen id'leri içerir", () => {
    const ids = [pool[0]!.id, pool[10]!.id, pool[20]!.id];
    const quiz = buildQuiz(
      pool,
      { mode: 'review', categories: [], count: 'all', difficulty: 'mixed', questionIds: ids },
      2,
    );
    expect(quiz.map((i) => i.questionId).sort()).toEqual([...ids].sort());
  });
});
