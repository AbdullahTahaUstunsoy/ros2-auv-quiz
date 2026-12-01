import { RichText } from '../components/RichText';
import { useState } from 'react';
import { weakestCategories, type QuizResult } from '../../engine/scoring';
import { getQuestion } from '../bank';
import { CategoryBars } from '../components/CategoryBars';
import { OptionList } from '../components/OptionList';
import { QuestionMeta } from '../components/QuestionMeta';
import { formatDuration, formatPercent, MODE_LABELS } from '../format';
import type { Session } from '../session';

interface Props {
  session: Session;
  result: QuizResult;
  durationSec: number;
  onRetrySame: () => void;
  onRetryMissed: () => void;
  onHome: () => void;
}

const STATUS_TEXT = { correct: 'Doğru', wrong: 'Yanlış', blank: 'Boş' } as const;
const STATUS_ICON = { correct: '✓', wrong: '✗', blank: '–' } as const;

export function ResultsPage({
  session,
  result,
  durationSec,
  onRetrySame,
  onRetryMissed,
  onHome,
}: Props) {
  const [onlyMissed, setOnlyMissed] = useState(false);
  const weak = weakestCategories(result.byCategory);
  const rows = session.items
    .map((item, i) => ({ item, i, r: result.questions[i]! }))
    .filter(({ r }) => !onlyMissed || r.status !== 'correct');

  return (
    <div className="stack">
      <section className="card score-card" aria-labelledby="result-title">
        <h1 id="result-title">Sonuç</h1>
        <div className="score-main">
          <div className={`score-circle ${result.passed ? 'is-pass' : 'is-fail'}`}>
            <span className="score-percent">{formatPercent(result.percent)}</span>
            <span className="score-points">
              {result.points} / {result.maxPoints} puan
            </span>
          </div>
          <div className="stack-s">
            <p className={`verdict-line ${result.passed ? 'is-pass' : 'is-fail'}`}>
              <span aria-hidden="true">{result.passed ? '🎉 ' : '📚 '}</span>
              {result.passed
                ? 'Başarılı! Kavramlara hâkimsin.'
                : 'Tekrar çalışmalısın. Zayıf alanlara odaklan.'}
            </p>
            <ul className="score-counts">
              <li className="is-correct">
                <span aria-hidden="true">✓</span> {result.correct} doğru
              </li>
              <li className="is-wrong">
                <span aria-hidden="true">✗</span> {result.wrong} yanlış
              </li>
              <li className="is-blank">
                <span aria-hidden="true">–</span> {result.blank} boş
              </li>
            </ul>
            <p className="muted">
              {MODE_LABELS[session.settings.config.mode]} · {session.items.length} soru · Süre:{' '}
              {formatDuration(durationSec)} · Başarı eşiği %70
            </p>
          </div>
        </div>
        <div className="row gap-s wrap">
          <button type="button" className="btn btn-primary" onClick={onRetrySame}>
            Aynı ayarlarla tekrar çöz
          </button>
          <button
            type="button"
            className="btn"
            onClick={onRetryMissed}
            disabled={result.missedIds.length === 0}
          >
            Sadece yanlışları çöz ({result.missedIds.length})
          </button>
          <button type="button" className="btn" onClick={onHome}>
            Ana sayfa
          </button>
        </div>
      </section>

      <section className="card" aria-labelledby="cat-title">
        <h2 id="cat-title">Kategori bazlı başarı</h2>
        {weak.length > 0 && <p className="muted">En zayıf iki kategori vurgulanmıştır.</p>}
        <CategoryBars rows={result.byCategory} highlight={weak} />
      </section>

      <section className="stack" aria-labelledby="review-title">
        <div className="row space-between wrap">
          <h2 id="review-title">Soru soru inceleme</h2>
          <label className="check-row">
            <input
              type="checkbox"
              checked={onlyMissed}
              onChange={(e) => setOnlyMissed(e.target.checked)}
            />
            Sadece yanlış ve boş soruları göster
          </label>
        </div>
        {rows.length === 0 && <p className="card muted">Gösterilecek soru yok — hepsi doğru!</p>}
        {rows.map(({ item, i, r }) => {
          const q = getQuestion(item.questionId);
          const promptId = `review-${q.id}`;
          return (
            <article
              key={q.id}
              className={`card review-item is-${r.status}`}
              aria-labelledby={promptId}
            >
              <div className="row space-between wrap">
                <span className={`status-badge is-${r.status}`}>
                  <span aria-hidden="true">{STATUS_ICON[r.status]}</span> Soru {i + 1}:{' '}
                  {STATUS_TEXT[r.status]} · {r.points}/{r.maxPoints} puan
                </span>
                <QuestionMeta question={q} />
              </div>
              <h3 id={promptId} className="prompt prompt-small">
                <RichText text={q.prompt} />
              </h3>
              <OptionList
                question={q}
                order={item.optionOrder}
                selected={session.responses[q.id] ?? []}
                revealed
                labelledBy={promptId}
              />
              <div className="explanation">
                <strong>Açıklama:</strong> <RichText text={q.explanation} />
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
