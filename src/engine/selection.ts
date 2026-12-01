import type { Difficulty, Question } from './schema';

/** Tekrarlanabilir rastgele sayı üreteci (mulberry32). [0, 1) döndürür. */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Yeni bir seed üretir (UI tarafında kullanılır; testler sabit seed verir). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** Fisher–Yates karıştırma; girdiyi değiştirmez. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export type QuizMode = 'quick' | 'category' | 'exam' | 'review';
export type DifficultyFilter = Difficulty | 'mixed';
export type QuestionCount = number | 'all';

export interface QuizConfig {
  mode: QuizMode;
  /** category modunda seçilen kategoriler; boşsa tümü. */
  categories: string[];
  count: QuestionCount;
  difficulty: DifficultyFilter;
  /** review modunda çözülecek soru id'leri. */
  questionIds?: string[];
}

export const QUICK_COUNT = 10;
export const EXAM_COUNT = 40;
export const EXAM_DISTRIBUTION: Record<Difficulty, number> = { easy: 0.4, medium: 0.4, hard: 0.2 };

export interface QuizItem {
  questionId: string;
  /** Ekranda gösterilecek sıradaki orijinal seçenek indeksleri. */
  optionOrder: number[];
}

/** Filtreler: kategori ve zorluk. */
export function filterQuestions(
  questions: readonly Question[],
  categories: readonly string[],
  difficulty: DifficultyFilter,
): Question[] {
  const catSet = new Set(categories);
  return questions.filter(
    (q) =>
      (catSet.size === 0 || catSet.has(q.category)) &&
      (difficulty === 'mixed' || q.difficulty === difficulty),
  );
}

/**
 * Kategorilere dengeli dağılımla `count` soru seçer: her adımda o ana kadar en az soru
 * alınmış kategoriden (eşitlikte karışık sırayla) bir soru alınır.
 * `taken` sayaçları dışarıdan verilebilir; böylece birden çok çağrı (ör. zorluk dilimleri) toplamda dengeli kalır.
 */
export function pickBalanced(
  pool: readonly Question[],
  count: number,
  rng: Rng,
  taken: Map<string, number> = new Map(),
): Question[] {
  const groups = new Map<string, Question[]>();
  for (const q of shuffle(pool, rng)) {
    const list = groups.get(q.category) ?? [];
    list.push(q);
    groups.set(q.category, list);
  }
  const order = shuffle([...groups.keys()], rng);
  const picked: Question[] = [];
  while (picked.length < count) {
    let best: string | undefined;
    for (const cat of order) {
      if ((groups.get(cat)?.length ?? 0) === 0) continue;
      if (best === undefined || (taken.get(cat) ?? 0) < (taken.get(best) ?? 0)) best = cat;
    }
    if (best === undefined) break; // havuz bitti
    const q = groups.get(best)!.pop()!;
    picked.push(q);
    taken.set(best, (taken.get(best) ?? 0) + 1);
  }
  return picked;
}

/** Tam sınav: kategorilere dengeli, zorluk dağılımı %40/%40/%20. */
export function pickExam(pool: readonly Question[], count: number, rng: Rng): Question[] {
  const easy = Math.round(count * EXAM_DISTRIBUTION.easy);
  const medium = Math.round(count * EXAM_DISTRIBUTION.medium);
  const targets: Record<Difficulty, number> = { easy, medium, hard: count - easy - medium };
  const taken = new Map<string, number>();
  const picked: Question[] = [];
  for (const d of ['hard', 'medium', 'easy'] as const) {
    picked.push(
      ...pickBalanced(
        pool.filter((q) => q.difficulty === d),
        targets[d],
        rng,
        taken,
      ),
    );
  }
  // Bir zorlukta yeterli soru yoksa kalan yeri herhangi bir zorluktan doldur.
  if (picked.length < count) {
    const used = new Set(picked.map((q) => q.id));
    picked.push(
      ...pickBalanced(
        pool.filter((q) => !used.has(q.id)),
        count - picked.length,
        rng,
        taken,
      ),
    );
  }
  return shuffle(picked, rng);
}

/** Seçenekler karıştırılır; true_false her zaman Doğru/Yanlış sırasıyla gösterilir. */
export function optionOrderFor(question: Question, rng: Rng): number[] {
  const indices = question.options.map((_, i) => i);
  return question.type === 'true_false' ? indices : shuffle(indices, rng);
}

/** Test için soruları seçer ve her soru için seçenek sırasını belirler. Aynı seed → aynı test. */
export function buildQuiz(
  questions: readonly Question[],
  config: QuizConfig,
  seed: number,
): QuizItem[] {
  const rng = createRng(seed);
  let selected: Question[];

  switch (config.mode) {
    case 'quick':
      selected = shuffle(
        pickBalanced(filterQuestions(questions, [], config.difficulty), QUICK_COUNT, rng),
        rng,
      );
      break;
    case 'category': {
      const pool = filterQuestions(questions, config.categories, config.difficulty);
      const n = config.count === 'all' ? pool.length : config.count;
      selected = shuffle(pickBalanced(pool, n, rng), rng);
      break;
    }
    case 'exam':
      // Tam sınavda zorluk dağılımı sabittir; zorluk filtresi uygulanmaz.
      selected = pickExam(questions, EXAM_COUNT, rng);
      break;
    case 'review': {
      const ids = new Set(config.questionIds ?? []);
      selected = shuffle(
        questions.filter((q) => ids.has(q.id)),
        rng,
      );
      break;
    }
  }

  return selected.map((q) => ({ questionId: q.id, optionOrder: optionOrderFor(q, rng) }));
}
