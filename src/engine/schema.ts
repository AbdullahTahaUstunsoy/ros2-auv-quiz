import { z } from 'zod';

/** Soru tipleri. Her tipin puanlama stratejisi `scoring.ts` içindedir. */
export const QUESTION_TYPES = ['single', 'multiple', 'true_false', 'ordering'] as const;
export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

const nonEmptyText = z.string().trim().min(1, 'Boş metin olamaz');

export const DifficultySchema = z.enum(DIFFICULTIES);
export const QuestionTypeSchema = z.enum(QUESTION_TYPES);

export const QuestionSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*-\d{3}$/, 'id "<kategori>-<3 haneli no>" olmalı'),
    category: nonEmptyText,
    difficulty: DifficultySchema,
    type: QuestionTypeSchema,
    prompt: nonEmptyText,
    options: z.array(nonEmptyText).min(2),
    /** Her seçenek için kısa açıklama (options ile aynı sırada). */
    optionExplanations: z.array(nonEmptyText).optional(),
    answer: z.array(z.number().int().nonnegative()).min(1),
    explanation: nonEmptyText,
    tags: z.array(nonEmptyText),
  })
  .strict();

export const CategorySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: nonEmptyText,
    description: nonEmptyText,
    order: z.number().int(),
  })
  .strict();

export const CategoriesSchema = z.array(CategorySchema).min(1);

export type Difficulty = z.infer<typeof DifficultySchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type Category = z.infer<typeof CategorySchema>;

/** Kullanıcının bir soruya verdiği cevap: seçilen orijinal seçenek indeksleri
 * (ordering için kullanıcının dizdiği sırada orijinal indeksler). Boş dizi = boş bırakıldı. */
export type Response = readonly number[];

export const DIFFICULTY_POINTS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};
