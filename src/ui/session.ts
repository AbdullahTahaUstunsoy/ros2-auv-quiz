import { buildQuiz, type QuizConfig, type QuizItem } from '../engine/selection';
import type { Question } from '../engine/schema';

export type FeedbackMode = 'learn' | 'exam';
export type TimerMode = 'off' | 'per-question' | 'total';

export interface QuizSettings {
  config: QuizConfig;
  feedback: FeedbackMode;
  timer: TimerMode;
}

export const PER_QUESTION_SECONDS = 60;
/** "Toplam süre" modunda soru başına ayrılan süre (toplam = soru sayısı × bu değer). */
export const TOTAL_SECONDS_PER_QUESTION = 60;

export interface Session {
  settings: QuizSettings;
  seed: number;
  items: QuizItem[];
  /** Soru id → seçilen orijinal seçenek indeksleri. */
  responses: Record<string, number[]>;
  /** Kilitlenen (öğrenme modunda kontrol edilmiş veya süresi dolmuş) sorular. */
  locked: Record<string, true>;
  flagged: Record<string, true>;
  index: number;
  reviewing: boolean;
  startedAt: number;
  questionStartedAt: number;
  now: number;
  /** Toplam süre doldu; test bitirilmeli. */
  expired: boolean;
}

export type SessionAction =
  | { type: 'toggle'; optionIndex: number; multiple: boolean }
  | { type: 'clear' }
  | { type: 'lock' }
  | { type: 'goto'; index: number }
  | { type: 'flag' }
  | { type: 'review'; open: boolean }
  | { type: 'tick'; now: number };

export function createSession(
  questions: readonly Question[],
  settings: QuizSettings,
  seed: number,
  now: number,
): Session {
  return {
    settings,
    seed,
    items: buildQuiz(questions, settings.config, seed),
    responses: {},
    locked: {},
    flagged: {},
    index: 0,
    reviewing: false,
    startedAt: now,
    questionStartedAt: now,
    now,
    expired: false,
  };
}

export const currentId = (s: Session) => s.items[s.index]?.questionId ?? '';

export function totalLimitSeconds(s: Session): number {
  return s.items.length * TOTAL_SECONDS_PER_QUESTION;
}

/** Kalan süre (sn); süre sınırı yoksa null. */
export function remainingSeconds(s: Session): number | null {
  switch (s.settings.timer) {
    case 'off':
      return null;
    case 'total':
      return totalLimitSeconds(s) - (s.now - s.startedAt) / 1000;
    case 'per-question':
      // Gözden geçirme ekranında soru başı süre işlemez.
      return s.reviewing || s.locked[currentId(s)]
        ? null
        : PER_QUESTION_SECONDS - (s.now - s.questionStartedAt) / 1000;
  }
}

function gotoIndex(s: Session, index: number): Session {
  const clamped = Math.max(0, Math.min(s.items.length - 1, index));
  return { ...s, index: clamped, reviewing: false, questionStartedAt: s.now };
}

export function sessionReducer(s: Session, a: SessionAction): Session {
  const id = currentId(s);
  switch (a.type) {
    case 'toggle': {
      if (s.locked[id] || s.expired) return s;
      const prev = s.responses[id] ?? [];
      let next: number[];
      if (a.multiple) {
        next = prev.includes(a.optionIndex)
          ? prev.filter((x) => x !== a.optionIndex)
          : [...prev, a.optionIndex].sort((x, y) => x - y);
      } else {
        next = [a.optionIndex];
      }
      return { ...s, responses: { ...s.responses, [id]: next } };
    }
    case 'clear': {
      if (s.locked[id]) return s;
      const responses = { ...s.responses };
      delete responses[id];
      return { ...s, responses };
    }
    case 'lock':
      return s.locked[id] ? s : { ...s, locked: { ...s.locked, [id]: true } };
    case 'goto':
      return gotoIndex(s, a.index);
    case 'flag': {
      const flagged = { ...s.flagged };
      if (flagged[id]) delete flagged[id];
      else flagged[id] = true;
      return { ...s, flagged };
    }
    case 'review':
      // Gözden geçirmeden soruya dönünce o sorunun süresi yeniden başlar.
      return a.open
        ? { ...s, reviewing: true }
        : { ...s, reviewing: false, questionStartedAt: s.now };
    case 'tick': {
      let next: Session = { ...s, now: a.now };
      const remaining = remainingSeconds(next);
      if (remaining === null || remaining > 0 || next.expired) return next;
      if (s.settings.timer === 'total') return { ...next, expired: true };
      // Soru başına süre doldu: soruyu kilitle. Sınav modunda sonraki soruya geç.
      next = { ...next, locked: { ...next.locked, [id]: true } };
      if (s.settings.feedback === 'exam') {
        next =
          s.index < s.items.length - 1
            ? gotoIndex(next, s.index + 1)
            : { ...next, reviewing: true };
      }
      return next;
    }
  }
}

export function unansweredIndices(s: Session): number[] {
  return s.items.flatMap((item, i) =>
    (s.responses[item.questionId]?.length ?? 0) === 0 ? [i] : [],
  );
}

export function flaggedIndices(s: Session): number[] {
  return s.items.flatMap((item, i) => (s.flagged[item.questionId] ? [i] : []));
}
