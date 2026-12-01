import type { Difficulty, Question, QuestionType } from '../../src/engine/schema';

let counter = 0;

export function makeQuestion(overrides: Partial<Question> = {}): Question {
  counter += 1;
  const category = overrides.category ?? 'cat-a';
  const type: QuestionType = overrides.type ?? 'single';
  const base: Question = {
    id: `${category}-${String(counter % 1000).padStart(3, '0')}`,
    category,
    difficulty: 'easy' as Difficulty,
    type,
    prompt: 'Örnek soru metni?',
    options: ['A', 'B', 'C', 'D', 'E'],
    optionExplanations: ['a', 'b', 'c', 'd', 'e'],
    answer: [0],
    explanation: 'Açıklama.',
    tags: ['etiket'],
  };
  return { ...base, ...overrides };
}

/** Her kategori ve zorluk için `perCell` soru üretir. */
export function makePool(categories: string[], perCell: number): Question[] {
  const out: Question[] = [];
  for (const category of categories) {
    let n = 0;
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let i = 0; i < perCell; i++) {
        n += 1;
        out.push(
          makeQuestion({ id: `${category}-${String(n).padStart(3, '0')}`, category, difficulty }),
        );
      }
    }
  }
  return out;
}
