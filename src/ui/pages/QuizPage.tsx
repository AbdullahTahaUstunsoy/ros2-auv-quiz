import { RichText } from '../components/RichText';
import { useEffect, useReducer, useRef } from 'react';
import { answerStatus } from '../../engine/scoring';
import { getQuestion } from '../bank';
import { OptionList } from '../components/OptionList';
import { ProgressBar } from '../components/ProgressBar';
import { QuestionMeta } from '../components/QuestionMeta';
import { formatClock } from '../format';
import {
  currentId,
  flaggedIndices,
  remainingSeconds,
  sessionReducer,
  unansweredIndices,
  type Session,
} from '../session';

interface Props {
  initial: Session;
  onFinish: (session: Session) => void;
  onAbort: () => void;
}

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export function QuizPage({ initial, onFinish, onAbort }: Props) {
  const [session, dispatch] = useReducer(sessionReducer, initial);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { items, index, settings } = session;
  const learn = settings.feedback === 'learn';
  const id = currentId(session);
  const question = getQuestion(id);
  const item = items[index]!;
  const selected = session.responses[id] ?? [];
  const locked = !!session.locked[id];
  const revealed = learn && locked;
  const isLast = index === items.length - 1;
  const remaining = remainingSeconds(session);

  // Zamanlayıcı
  useEffect(() => {
    if (settings.timer === 'off') return;
    const t = window.setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 250);
    return () => window.clearInterval(t);
  }, [settings.timer]);

  // Testin yalnızca bir kez bitirilmesini garanti et (StrictMode'da efektler iki kez çalışabilir)
  const finishedRef = useRef(false);
  const finish = (s: Session) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish(s);
  };

  // Toplam süre dolduğunda testi bitir
  useEffect(() => {
    if (session.expired && !finishedRef.current) {
      finishedRef.current = true;
      onFinish(session);
    }
  }, [session, onFinish]);

  // Soru değişince odağı soru başlığına taşı (ekran okuyucular ve klavye kullanıcıları için)
  useEffect(() => {
    headingRef.current?.focus();
  }, [index, session.reviewing]);

  const finishOrReview = () => {
    if (!learn || unansweredIndices(session).length > 0) dispatch({ type: 'review', open: true });
    else finish(session);
  };

  const next = () => (isLast ? finishOrReview() : dispatch({ type: 'goto', index: index + 1 }));

  const primary = () => {
    if (learn && !locked && selected.length > 0) dispatch({ type: 'lock' });
    else next();
  };

  const primaryLabel =
    learn && !locked && selected.length > 0
      ? 'Cevabı kontrol et'
      : isLast
        ? learn
          ? 'Testi bitir'
          : 'Gözden geçir ve bitir'
        : learn && !locked
          ? 'Boş geç →'
          : 'Sonraki →';

  // Klavye kısayolları: 1–5 seçenek, Enter birincil eylem, ←/→ gezinme
  const handlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    handlerRef.current = (e: KeyboardEvent) => {
      if (session.reviewing || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target))
        return;
      if (/^[1-9]$/.test(e.key)) {
        const pos = Number(e.key) - 1;
        const optionIndex = item.optionOrder[pos];
        if (optionIndex !== undefined) {
          e.preventDefault();
          dispatch({ type: 'toggle', optionIndex, multiple: question.type === 'multiple' });
        }
      } else if (e.key === 'Enter') {
        if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
        e.preventDefault();
        primary();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (index > 0) dispatch({ type: 'goto', index: index - 1 });
      }
    };
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => handlerRef.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const abort = () => {
    if (window.confirm('Testten çıkmak istediğine emin misin? Cevapların kaydedilmeyecek.'))
      onAbort();
  };

  const timerBox =
    remaining !== null ? (
      <div
        className={`timer${remaining <= 10 ? ' is-warning' : ''}`}
        role="timer"
        aria-label="Kalan süre"
      >
        <span aria-hidden="true">⏱</span> {formatClock(remaining)}
        <span className="visually-hidden"> kaldı</span>
      </div>
    ) : null;

  if (session.reviewing) {
    return (
      <ReviewPanel
        session={session}
        headingRef={headingRef}
        timer={timerBox}
        onGoto={(i) => dispatch({ type: 'goto', index: i })}
        onBack={() => dispatch({ type: 'review', open: false })}
        onFinish={() => finish(session)}
      />
    );
  }

  const promptId = `prompt-${question.id}`;
  return (
    <div className="stack">
      <div className="quiz-top">
        <div className="row space-between">
          <p className="counter">
            Soru <strong>{index + 1}</strong> / {items.length}
          </p>
          {timerBox}
        </div>
        <ProgressBar value={index + 1} max={items.length} label="Test ilerlemesi" />
      </div>

      <article className="card question-card" aria-labelledby={promptId}>
        <QuestionMeta question={question} />
        <h1 id={promptId} className="prompt" tabIndex={-1} ref={headingRef}>
          <RichText text={question.prompt} />
        </h1>
        {question.type === 'multiple' && !revealed && (
          <p className="hint">Birden fazla doğru cevap var: doğru olanların hepsini işaretle.</p>
        )}

        <OptionList
          question={question}
          order={item.optionOrder}
          selected={selected}
          revealed={revealed}
          disabled={locked}
          onToggle={(optionIndex) =>
            dispatch({ type: 'toggle', optionIndex, multiple: question.type === 'multiple' })
          }
          labelledBy={promptId}
        />

        {locked && !learn && <p className="hint">Bu sorunun süresi doldu; cevap değiştirilemez.</p>}

        <div aria-live="polite">
          {revealed && (
            <Verdict status={answerStatus(question, selected)} explanation={question.explanation} />
          )}
        </div>
      </article>

      <div className="quiz-actions">
        <div className="row gap-s wrap">
          <button
            type="button"
            className="btn"
            disabled={index === 0}
            onClick={() => dispatch({ type: 'goto', index: index - 1 })}
          >
            ← Önceki
          </button>
          <button
            type="button"
            className={`btn${session.flagged[id] ? ' is-active' : ''}`}
            aria-pressed={!!session.flagged[id]}
            onClick={() => dispatch({ type: 'flag' })}
          >
            <span aria-hidden="true">⚑</span> {session.flagged[id] ? 'İşaretli' : 'İşaretle'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={locked || selected.length === 0}
            onClick={() => dispatch({ type: 'clear' })}
          >
            Cevabı temizle
          </button>
        </div>
        <button type="button" className="btn btn-primary" onClick={primary}>
          {primaryLabel}
        </button>
      </div>

      <details className="card palette-card">
        <summary>Tüm sorular ve gezinme</summary>
        <QuestionPalette session={session} onGoto={(i) => dispatch({ type: 'goto', index: i })} />
        <div className="row space-between wrap palette-footer">
          <p className="muted small">
            Kısayollar: <kbd>1</kbd>–<kbd>5</kbd> seçenek, <kbd>Enter</kbd>{' '}
            {learn ? 'kontrol et / sonraki' : 'sonraki'}, <kbd>←</kbd>/<kbd>→</kbd> gezinme
          </p>
          <div className="row gap-s">
            <button
              type="button"
              className="btn btn-small"
              onClick={() => dispatch({ type: 'review', open: true })}
            >
              Gözden geçir
            </button>
            <button type="button" className="btn btn-small btn-danger" onClick={abort}>
              Testten çık
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}

function Verdict({
  status,
  explanation,
}: {
  status: 'correct' | 'wrong' | 'blank';
  explanation: string;
}) {
  const text = { correct: 'Doğru!', wrong: 'Yanlış', blank: 'Boş bırakıldı' }[status];
  const icon = { correct: '✓', wrong: '✗', blank: '–' }[status];
  return (
    <div className={`verdict verdict-${status}`}>
      <p className="verdict-title">
        <span aria-hidden="true">{icon}</span> {text}
      </p>
      <p>
        <RichText text={explanation} />
      </p>
    </div>
  );
}

function QuestionPalette({ session, onGoto }: { session: Session; onGoto: (i: number) => void }) {
  const learn = session.settings.feedback === 'learn';
  return (
    <ol className="palette">
      {session.items.map((it, i) => {
        const q = getQuestion(it.questionId);
        const response = session.responses[it.questionId];
        const answered = (response?.length ?? 0) > 0;
        const flagged = !!session.flagged[it.questionId];
        const status = learn && session.locked[it.questionId] ? answerStatus(q, response) : null;
        const labels = [
          `Soru ${i + 1}`,
          answered ? 'cevaplandı' : 'boş',
          flagged ? 'işaretli' : '',
          status === 'correct' ? 'doğru' : status === 'wrong' ? 'yanlış' : '',
          i === session.index ? 'şu anki soru' : '',
        ].filter(Boolean);
        return (
          <li key={it.questionId}>
            <button
              type="button"
              className={[
                'palette-item',
                answered ? 'is-answered' : '',
                flagged ? 'is-flagged' : '',
                status ? `is-${status}` : '',
                i === session.index ? 'is-current' : '',
              ].join(' ')}
              aria-label={labels.join(', ')}
              aria-current={i === session.index ? 'step' : undefined}
              onClick={() => onGoto(i)}
            >
              {i + 1}
              {flagged && (
                <span aria-hidden="true" className="palette-flag">
                  ⚑
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

interface ReviewProps {
  session: Session;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  timer: React.ReactNode;
  onGoto: (i: number) => void;
  onBack: () => void;
  onFinish: () => void;
}

function ReviewPanel({ session, headingRef, timer, onGoto, onBack, onFinish }: ReviewProps) {
  const unanswered = unansweredIndices(session);
  const flagged = flaggedIndices(session);
  const answered = session.items.length - unanswered.length;

  const list = (indices: number[], empty: string) =>
    indices.length === 0 ? (
      <p className="muted">{empty}</p>
    ) : (
      <ul className="review-list">
        {indices.map((i) => (
          <li key={i}>
            <button type="button" className="link-button" onClick={() => onGoto(i)}>
              Soru {i + 1}: <RichText text={getQuestion(session.items[i]!.questionId).prompt} />
            </button>
          </li>
        ))}
      </ul>
    );

  return (
    <section className="card stack" aria-labelledby="review-title">
      <div className="row space-between">
        <h1 id="review-title" tabIndex={-1} ref={headingRef}>
          Gözden geçirme
        </h1>
        {timer}
      </div>
      <p>
        {answered} / {session.items.length} soru cevaplandı · {unanswered.length} boş ·{' '}
        {flagged.length} işaretli
      </p>

      <div>
        <h2 className="h3">Cevaplanmamış sorular</h2>
        {list(unanswered, 'Tüm soruları cevapladın.')}
      </div>
      <div>
        <h2 className="h3">İşaretli sorular</h2>
        {list(flagged, 'İşaretli soru yok.')}
      </div>

      <div>
        <h2 className="h3">Tüm sorular</h2>
        <QuestionPalette session={session} onGoto={onGoto} />
      </div>

      {unanswered.length > 0 && (
        <p className="notice">
          Boş bıraktığın sorular 0 puan sayılır. Yanlış cevap eksi puan getirmez.
        </p>
      )}
      <div className="row space-between wrap">
        <button type="button" className="btn" onClick={onBack}>
          ← Teste dön
        </button>
        <button type="button" className="btn btn-primary" onClick={onFinish}>
          Testi bitir ve sonuçları gör
        </button>
      </div>
    </section>
  );
}
