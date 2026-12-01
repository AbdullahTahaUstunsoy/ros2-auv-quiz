import { describe, expect, it } from 'vitest';
import { BANK_RULES } from '../../src/engine/loader';
import { readBankFromDisk } from '../../scripts/read-bank';

const bank = readBankFromDisk();

/** SPEC bölüm 6'daki örnek soruların id'leri (5 şıklı biçime uyarlanmış hâlleriyle bankada olmalı). */
const SPEC_SAMPLE_IDS = [
  'ros2-core-001',
  'ros2-core-002',
  'ros2-core-003',
  'ros2-build-001',
  'ros2-build-002',
  'communication-001',
  'communication-002',
  'tf-001',
  'localization-001',
  'sensors-001',
  'control-001',
  'control-002',
  'planning-001',
  'tools-sim-001',
  'autonomy-001',
];

describe('soru bankası', () => {
  it('tüm JSON dosyaları ayrıştırılabilir', () => {
    expect(bank.parseErrors).toEqual([]);
  });

  it('şema ve kurallara uyar (hatalar id ile raporlanır)', () => {
    expect(bank.issues.map((i) => `[${i.id}] ${i.message}`)).toEqual([]);
  });

  it('11 kategori var ve her birinde en az 10 soru, toplamda en az 180 soru bulunur', () => {
    expect(bank.categories).toHaveLength(11);
    for (const c of bank.categories) {
      expect(bank.questions.filter((q) => q.category === c.id).length).toBeGreaterThanOrEqual(
        BANK_RULES.minPerCategory,
      );
    }
    expect(bank.questions.length).toBeGreaterThanOrEqual(BANK_RULES.minTotal);
  });

  it('her soru 5 şıklı ve her şıkkın kısa açıklaması var', () => {
    for (const q of bank.questions) {
      expect(q.options, q.id).toHaveLength(5);
      expect(q.optionExplanations, q.id).toHaveLength(5);
    }
  });

  it("SPEC bölüm 6'daki örnek sorular bankada yer alır", () => {
    const ids = new Set(bank.questions.map((q) => q.id));
    for (const id of SPEC_SAMPLE_IDS) expect(ids.has(id), id).toBe(true);
  });

  it('doğru şıkkın açıklaması "Doğru" ile başlar', () => {
    for (const q of bank.questions) {
      for (const a of q.answer) expect(q.optionExplanations?.[a], q.id).toMatch(/^Doğru/);
    }
  });
});
