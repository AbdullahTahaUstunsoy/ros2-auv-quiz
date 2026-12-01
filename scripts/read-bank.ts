import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadQuestionBank, type LoadResult } from '../src/engine/loader';

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');

export interface ReadResult extends LoadResult {
  /** JSON olarak ayrıştırılamayan dosyalar. */
  parseErrors: { file: string; message: string }[];
}

/** Node ortamında (doğrulama betiği ve testler) soru bankasını diskten okur. */
export function readBankFromDisk(dataDir = DATA_DIR): ReadResult {
  const parseErrors: { file: string; message: string }[] = [];
  const readJson = (file: string): unknown => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      parseErrors.push({ file, message: (e as Error).message });
      return undefined;
    }
  };
  const qDir = join(dataDir, 'questions');
  const files: Record<string, unknown> = {};
  for (const name of readdirSync(qDir).filter((f) => f.endsWith('.json'))) {
    const content = readJson(join(qDir, name));
    if (content !== undefined) files[name] = content;
  }
  const result = loadQuestionBank(files, readJson(join(dataDir, 'categories.json')));
  return { ...result, parseErrors };
}
