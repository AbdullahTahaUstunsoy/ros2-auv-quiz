import { DIFFICULTIES } from '../src/engine/schema';
import { readBankFromDisk } from './read-bank';

const { questions, categories, issues, parseErrors } = readBankFromDisk();

for (const e of parseErrors) console.error(`✗ [${e.file}] JSON ayrıştırılamadı: ${e.message}`);
for (const i of issues) console.error(`✗ [${i.id}] ${i.message}`);

console.log('\nKategori        Soru  Kolay  Orta  Zor');
for (const c of categories) {
  const qs = questions.filter((q) => q.category === c.id);
  const d = DIFFICULTIES.map((x) => qs.filter((q) => q.difficulty === x).length);
  console.log(
    `${c.id.padEnd(15)} ${String(qs.length).padStart(4)}  ${d.map((n) => String(n).padStart(5)).join(' ')}`,
  );
}
const dist = DIFFICULTIES.map(
  (x) =>
    `${x} %${((questions.filter((q) => q.difficulty === x).length / Math.max(questions.length, 1)) * 100).toFixed(1)}`,
);
console.log(
  `\nToplam: ${questions.length} soru, ${categories.length} kategori — ${dist.join(', ')}`,
);

const errorCount = issues.length + parseErrors.length;
if (errorCount > 0) {
  console.error(`\nDoğrulama BAŞARISIZ: ${errorCount} hata.`);
  process.exit(1);
}
console.log('\nDoğrulama başarılı ✓');
