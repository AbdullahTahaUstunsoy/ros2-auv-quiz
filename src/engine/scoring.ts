import { DIFFICULTY_POINTS, type Question, type QuestionType, type Response } from './schema';

/**
 * Strateji deseni: her soru tipi kendi doğruluk kontrolünü tanımlar.
 * Yeni bir tip eklemek için `QUESTION_TYPES`'a ekleyip buraya bir strateji yazmak yeterlidir.
 */
export interface ScoringStrategy {
  isCorrect(question: Question, response: Response): boolean;
}

const sameSet = (a: readonly number[], b: readonly number[]) => {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return set.size === a.length && new Set(b).size === b.length && b.every((x) => set.has(x));
};

const sameSequence = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((x, i) => x === b[i]);

const singleAnswer: ScoringStrategy = {
  isCorrect: (q, r) => r.length === 1 && r[0] === q.answer[0],
};

export const STRATEGIES: Record<QuestionType, ScoringStrategy> = {
  single: singleAnswer,
  true_false: singleAnswer,
  /** Ya hep ya hiç: tüm doğrular seçili ve hiçbir yanlış seçili değil. */
  multiple: { isCorrect: (q, r) => sameSet(q.answer, r) },
  /** Tam doğru sıra. */
  ordering: { isCorrect: (q, r) => sameSequence(q.answer, r) },
};

export type AnswerStatus = 'correct' | 'wrong' | 'blank';

export function isBlank(response: Response | undefined): boolean {
  return !response || response.length === 0;
}

export function answerStatus(question: Question, response: Response | undefined): AnswerStatus {
  if (isBlank(response)) return 'blank';
  return STRATEGIES[question.type].isCorrect(question, response!) ? 'correct' : 'wrong';
}

export const pointsFor = (q: Question) => DIFFICULTY_POINTS[q.difficulty];

export interface CategoryResult {
  category: string;
  correct: number;
  wrong: number;
  blank: number;
  total: number;
  points: number;
  maxPoints: number;
  /** Puan yüzdesi (0–100). */
  percent: number;
}

export interface QuestionResult {
  questionId: string;
  status: AnswerStatus;
  points: number;
  maxPoints: number;
}

export interface QuizResult {
  points: number;
  maxPoints: number;
  percent: number;
  correct: number;
  wrong: number;
  blank: number;
  passed: boolean;
  byCategory: CategoryResult[];
  questions: QuestionResult[];
  /** Yanlış veya boş bırakılan soruların id'leri. */
  missedIds: string[];
}

export const PASS_PERCENT = 70;

const pct = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;

/** Test sonucunu hesaplar. Boş = 0 puan; yanlış cevap eksi puan getirmez. */
export function scoreQuiz(
  questions: readonly Question[],
  responses: Readonly<Record<string, Response | undefined>>,
): QuizResult {
  const perQuestion: QuestionResult[] = questions.map((q) => {
    const status = answerStatus(q, responses[q.id]);
    const maxPoints = pointsFor(q);
    return { questionId: q.id, status, maxPoints, points: status === 'correct' ? maxPoints : 0 };
  });

  const cats = new Map<string, CategoryResult>();
  questions.forEach((q, i) => {
    const r = perQuestion[i]!;
    const c = cats.get(q.category) ?? {
      category: q.category,
      correct: 0,
      wrong: 0,
      blank: 0,
      total: 0,
      points: 0,
      maxPoints: 0,
      percent: 0,
    };
    c[r.status] += 1;
    c.total += 1;
    c.points += r.points;
    c.maxPoints += r.maxPoints;
    cats.set(q.category, c);
  });
  const byCategory = [...cats.values()].map((c) => ({ ...c, percent: pct(c.points, c.maxPoints) }));

  const points = perQuestion.reduce((s, r) => s + r.points, 0);
  const maxPoints = perQuestion.reduce((s, r) => s + r.maxPoints, 0);
  const percent = pct(points, maxPoints);
  const count = (s: AnswerStatus) => perQuestion.filter((r) => r.status === s).length;

  return {
    points,
    maxPoints,
    percent,
    correct: count('correct'),
    wrong: count('wrong'),
    blank: count('blank'),
    passed: percent >= PASS_PERCENT,
    byCategory,
    questions: perQuestion,
    missedIds: perQuestion.filter((r) => r.status !== 'correct').map((r) => r.questionId),
  };
}

/** En düşük yüzdeye sahip `n` kategori (en az 3 kategori varsa anlamlıdır; %100 olanlar hariç). */
export function weakestCategories(byCategory: readonly CategoryResult[], n = 2): string[] {
  if (byCategory.length <= n) return [];
  return byCategory
    .filter((c) => c.percent < 100)
    .sort((a, b) => a.percent - b.percent || a.category.localeCompare(b.category))
    .slice(0, n)
    .map((c) => c.category);
}
