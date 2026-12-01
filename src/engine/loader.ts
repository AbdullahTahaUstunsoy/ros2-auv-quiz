import {
  CategoriesSchema,
  QuestionSchema,
  type Category,
  type Difficulty,
  type Question,
} from './schema';

/** Soru bankası kuralları (SPEC bölüm 4.2 + "her soru 5 şıklı" kararı). */
export const BANK_RULES = {
  /** single / multiple sorularda tam olarak bu kadar seçenek olmalı. */
  choiceOptionCount: 5,
  minPerCategory: 10,
  minTotal: 180,
  /** Hedef zorluk dağılımı ve izin verilen sapma (yüzde puanı). */
  difficultyTarget: { easy: 0.4, medium: 0.4, hard: 0.2 } as Record<Difficulty, number>,
  difficultyTolerance: 0.1,
} as const;

export const TRUE_FALSE_OPTIONS = ['Doğru', 'Yanlış'] as const;

export interface ValidationIssue {
  /** Sorunun id'si; bulunamazsa dosya/konum bilgisi. */
  id: string;
  message: string;
}

export interface QuestionBank {
  questions: Question[];
  categories: Category[];
}

export interface LoadResult extends QuestionBank {
  issues: ValidationIssue[];
}

/** "Hepsi" / "Hiçbiri" tarzı seçenekler karıştırmayı bozduğu için yasak. */
const BANNED_OPTION = /(^|[^\p{L}])(hepsi|hiçbiri|yukarıdakiler\p{L}*)([^\p{L}]|$)/iu;
/** Soru tek başına anlaşılır olmalı. */
const DEPENDENT_PROMPT = /(^|[^\p{L}])(yukarıdaki|önceki soru|bir önceki)/iu;

const normalize = (s: string) => s.trim().toLocaleLowerCase('tr');

/** Tek bir sorunun (şema dışı) yapısal kurallarını kontrol eder. */
export function validateQuestionRules(q: Question): string[] {
  const errors: string[] = [];
  const n = q.options.length;

  if (!q.id.startsWith(`${q.category}-`)) {
    errors.push(`id "${q.category}-" ile başlamalı`);
  }

  const seen = new Set<string>();
  for (const opt of q.options) {
    const key = normalize(opt);
    if (seen.has(key)) errors.push(`Tekrar eden seçenek: "${opt}"`);
    seen.add(key);
    if (BANNED_OPTION.test(opt))
      errors.push(`"Hepsi/Hiçbiri" tarzı seçenek kullanılamaz: "${opt}"`);
  }

  if (DEPENDENT_PROMPT.test(q.prompt)) {
    errors.push('Soru metni başka bir soruya bağlı olmamalı ("yukarıdaki" vb.)');
  }

  const uniqueAnswers = new Set(q.answer);
  if (uniqueAnswers.size !== q.answer.length) errors.push('answer içinde tekrar eden indeks var');
  for (const idx of q.answer) {
    if (idx >= n) errors.push(`Geçersiz answer indeksi: ${idx} (seçenek sayısı ${n})`);
  }

  switch (q.type) {
    case 'single':
    case 'multiple': {
      if (n !== BANK_RULES.choiceOptionCount) {
        errors.push(
          `${q.type} sorularda tam ${BANK_RULES.choiceOptionCount} seçenek olmalı (şu an ${n})`,
        );
      }
      if (!q.optionExplanations) {
        errors.push('optionExplanations zorunlu (her seçenek için kısa açıklama)');
      } else if (q.optionExplanations.length !== n) {
        errors.push(
          `optionExplanations sayısı (${q.optionExplanations.length}) seçenek sayısına (${n}) eşit olmalı`,
        );
      }
      if (q.type === 'single' && q.answer.length !== 1)
        errors.push('single soruda tam 1 doğru olmalı');
      if (q.type === 'multiple') {
        if (q.answer.length < 2) errors.push('multiple soruda en az 2 doğru olmalı');
        if (q.answer.length >= n) errors.push('multiple soruda en az 1 yanlış seçenek olmalı');
      }
      break;
    }
    case 'true_false': {
      if (
        n !== 2 ||
        q.options[0] !== TRUE_FALSE_OPTIONS[0] ||
        q.options[1] !== TRUE_FALSE_OPTIONS[1]
      ) {
        errors.push('true_false seçenekleri ["Doğru", "Yanlış"] olmalı');
      }
      if (q.answer.length !== 1) errors.push('true_false soruda tam 1 doğru olmalı');
      if (q.optionExplanations && q.optionExplanations.length !== n) {
        errors.push('optionExplanations sayısı seçenek sayısına eşit olmalı');
      }
      break;
    }
    case 'ordering': {
      if (n < 3) errors.push('ordering soruda en az 3 öğe olmalı');
      const expected = q.options.map((_, i) => i);
      if (q.answer.length !== n || q.answer.some((v, i) => v !== expected[i])) {
        errors.push('ordering için answer [0, 1, 2, ...] olmalı (options doğru sırada yazılır)');
      }
      break;
    }
  }
  return errors;
}

/** Banka düzeyindeki kuralları (benzersizlik, sayılar, dağılım) kontrol eder. */
export function validateBank(bank: QuestionBank): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const categoryIds = new Set(bank.categories.map((c) => c.id));
  const ids = new Set<string>();

  for (const q of bank.questions) {
    if (ids.has(q.id)) issues.push({ id: q.id, message: 'id benzersiz değil' });
    ids.add(q.id);
    if (!categoryIds.has(q.category)) {
      issues.push({ id: q.id, message: `Bilinmeyen kategori: ${q.category}` });
    }
    for (const message of validateQuestionRules(q)) issues.push({ id: q.id, message });
  }

  for (const c of bank.categories) {
    const count = bank.questions.filter((q) => q.category === c.id).length;
    if (count < BANK_RULES.minPerCategory) {
      issues.push({
        id: `kategori:${c.id}`,
        message: `En az ${BANK_RULES.minPerCategory} soru olmalı (şu an ${count})`,
      });
    }
  }

  const total = bank.questions.length;
  if (total < BANK_RULES.minTotal) {
    issues.push({
      id: 'banka',
      message: `Toplam en az ${BANK_RULES.minTotal} soru olmalı (şu an ${total})`,
    });
  }

  if (total > 0) {
    for (const [diff, target] of Object.entries(BANK_RULES.difficultyTarget)) {
      const ratio = bank.questions.filter((q) => q.difficulty === diff).length / total;
      if (Math.abs(ratio - target) > BANK_RULES.difficultyTolerance) {
        issues.push({
          id: 'banka',
          message: `Zorluk dağılımı: ${diff} oranı %${(ratio * 100).toFixed(1)}, hedef %${target * 100} (±${BANK_RULES.difficultyTolerance * 100})`,
        });
      }
    }
  }
  return issues;
}

/**
 * Ham JSON verisini (dosya adı → içerik) ayrıştırır ve doğrular.
 * Dosya okuma işi çağırana bırakılır: tarayıcıda Vite `import.meta.glob`, Node'da `fs` kullanılır.
 */
export function loadQuestionBank(
  rawQuestionFiles: Record<string, unknown>,
  rawCategories: unknown,
): LoadResult {
  const issues: ValidationIssue[] = [];
  const questions: Question[] = [];

  const catParse = CategoriesSchema.safeParse(rawCategories);
  const categories = catParse.success ? [...catParse.data].sort((a, b) => a.order - b.order) : [];
  if (!catParse.success) {
    issues.push({
      id: 'categories.json',
      message: catParse.error.issues.map((i) => i.message).join('; '),
    });
  }

  for (const [file, content] of Object.entries(rawQuestionFiles).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const fileCategory =
      file
        .split('/')
        .pop()
        ?.replace(/\.json$/, '') ?? file;
    if (!Array.isArray(content)) {
      issues.push({ id: file, message: 'Dosya bir soru dizisi (JSON array) olmalı' });
      continue;
    }
    content.forEach((raw: unknown, index) => {
      const parsed = QuestionSchema.safeParse(raw);
      const rawId =
        raw && typeof raw === 'object' && 'id' in raw && typeof raw.id === 'string'
          ? raw.id
          : `${file}#${index}`;
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          issues.push({
            id: rawId,
            message: `${issue.path.join('.') || '(kök)'}: ${issue.message}`,
          });
        }
        return;
      }
      if (parsed.data.category !== fileCategory) {
        issues.push({
          id: rawId,
          message: `Soru "${fileCategory}.json" dosyasında ama kategorisi "${parsed.data.category}"`,
        });
      }
      questions.push(parsed.data);
    });
  }

  issues.push(...validateBank({ questions, categories }));
  return { questions, categories, issues };
}
