import categoriesJson from '../data/categories.json';
import { loadQuestionBank } from '../engine/loader';
import type { Question } from '../engine/schema';

// Tüm kategori dosyaları derleme anında pakete gömülür; çalışma anında ağ isteği yapılmaz.
const questionFiles = import.meta.glob('../data/questions/*.json', {
  eager: true,
  import: 'default',
});

const bank = loadQuestionBank(questionFiles, categoriesJson);
if (bank.issues.length > 0) {
  console.warn('Soru bankası doğrulama uyarıları:', bank.issues);
}

export const questions: readonly Question[] = bank.questions;
export const categories = bank.categories;
export const questionById = new Map(questions.map((q) => [q.id, q]));

export function categoryName(id: string): string {
  return categories.find((c) => c.id === id)?.name ?? id;
}

export function getQuestion(id: string): Question {
  const q = questionById.get(id);
  if (!q) throw new Error(`Soru bulunamadı: ${id}`);
  return q;
}
