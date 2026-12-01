import { describe, expect, it } from 'vitest';
import { loadQuestionBank, validateQuestionRules } from '../../src/engine/loader';
import { makeQuestion } from './fixtures';

const cats = [{ id: 'cat-a', name: 'A', description: 'a', order: 1 }];

describe('validateQuestionRules', () => {
  it('geçerli soru hata vermez', () => {
    expect(validateQuestionRules(makeQuestion({ id: 'cat-a-001' }))).toEqual([]);
  });

  it.each([
    [
      '5 seçenekten az',
      { options: ['A', 'B', 'C', 'D'], optionExplanations: ['a', 'b', 'c', 'd'] },
    ],
    ['tekrar eden seçenek', { options: ['A', 'B', 'C', 'D', 'a'] }],
    ['Hepsi seçeneği', { options: ['A', 'B', 'C', 'D', 'Hepsi'] }],
    ['Hiçbiri seçeneği', { options: ['A', 'B', 'C', 'D', 'Hiçbiri'] }],
    ['geçersiz indeks', { answer: [5] }],
    ['single için 2 doğru', { answer: [0, 1] }],
    ['multiple için 1 doğru', { type: 'multiple' as const, answer: [0] }],
    ['multiple için hepsi doğru', { type: 'multiple' as const, answer: [0, 1, 2, 3, 4] }],
    ['eksik seçenek açıklaması', { optionExplanations: ['a', 'b'] }],
    ['seçenek açıklaması yok', { optionExplanations: undefined }],
    ['başka soruya bağlı metin', { prompt: 'Yukarıdaki soruda verilen robot için...' }],
    ['id kategoriyle uyumsuz', { id: 'baska-001' }],
  ])('%s → hata', (_, over) => {
    expect(validateQuestionRules(makeQuestion({ id: 'cat-a-001', ...over }))).not.toEqual([]);
  });

  it('true_false ve ordering kuralları', () => {
    const tf = makeQuestion({
      id: 'cat-a-002',
      type: 'true_false',
      options: ['Doğru', 'Yanlış'],
      optionExplanations: undefined,
      answer: [1],
    });
    expect(validateQuestionRules(tf)).toEqual([]);
    expect(validateQuestionRules({ ...tf, options: ['Evet', 'Hayır'] })).not.toEqual([]);
    const ord = makeQuestion({
      id: 'cat-a-003',
      type: 'ordering',
      options: ['a', 'b', 'c'],
      optionExplanations: undefined,
      answer: [0, 1, 2],
    });
    expect(validateQuestionRules(ord)).toEqual([]);
    expect(validateQuestionRules({ ...ord, answer: [1, 0, 2] })).not.toEqual([]);
  });
});

describe('loadQuestionBank', () => {
  it('şemaya uymayan soruyu id ile raporlar', () => {
    const bad = { ...makeQuestion({ id: 'cat-a-001' }), difficulty: 'çok zor' };
    const r = loadQuestionBank({ 'cat-a.json': [bad] }, cats);
    expect(r.issues.some((i) => i.id === 'cat-a-001' && i.message.includes('difficulty'))).toBe(
      true,
    );
  });

  it('tekrar eden id, bilinmeyen kategori, yanlış dosya ve az soru sayısını yakalar', () => {
    const q = makeQuestion({ id: 'cat-a-001' });
    const other = makeQuestion({ id: 'cat-x-001', category: 'cat-x' });
    const r = loadQuestionBank({ 'cat-a.json': [q, q, other] }, cats);
    const messages = r.issues.map((i) => `${i.id}: ${i.message}`).join('\n');
    expect(messages).toMatch(/cat-a-001: id benzersiz değil/);
    expect(messages).toMatch(/cat-x-001: Bilinmeyen kategori/);
    expect(messages).toMatch(/cat-x-001: Soru "cat-a.json"/);
    expect(messages).toMatch(/kategori:cat-a: En az 10 soru/);
    expect(messages).toMatch(/Toplam en az 180/);
  });

  it('geçersiz categories.json raporlanır', () => {
    const r = loadQuestionBank({}, [{ id: 'X Y' }]);
    expect(r.issues.some((i) => i.id === 'categories.json')).toBe(true);
  });
});
