import { useMemo, useState } from 'react';
import {
  collectWrongIds,
  readPreference,
  STORAGE_KEYS,
  writePreference,
  type HistoryEntry,
} from '../../engine/history';
import { DIFFICULTY_LABELS } from '../../engine/schema';
import {
  EXAM_COUNT,
  QUICK_COUNT,
  filterQuestions,
  type DifficultyFilter,
  type QuestionCount,
  type QuizMode,
} from '../../engine/selection';
import { categories, questionById, questions } from '../bank';
import { MODE_LABELS } from '../format';
import {
  PER_QUESTION_SECONDS,
  TOTAL_SECONDS_PER_QUESTION,
  type FeedbackMode,
  type QuizSettings,
  type TimerMode,
} from '../session';

interface Props {
  history: HistoryEntry[];
  storageAvailable: boolean;
  onStart: (settings: QuizSettings) => void;
}

const MODE_DESCRIPTIONS: Record<QuizMode, string> = {
  quick: `Tüm kategorilerden karışık ${QUICK_COUNT} soru.`,
  category: 'Bir veya birden çok kategori seç, soru sayısını belirle.',
  exam: `${EXAM_COUNT} soru; kategorilere dengeli, zorluk dağılımı %40 kolay / %40 orta / %20 zor.`,
  review: 'Önceki testlerde yanlış yaptığın veya boş bıraktığın sorular.',
};

const COUNTS: QuestionCount[] = [10, 20, 30, 'all'];

export function HomePage({ history, storageAvailable, onStart }: Props) {
  const [mode, setMode] = useState<QuizMode>('quick');
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState<QuestionCount>(10);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('mixed');
  const [feedback, setFeedback] = useState<FeedbackMode>('learn');
  const [timer, setTimer] = useState<TimerMode>('off');
  const [userName, setUserName] = useState(() => readPreference(STORAGE_KEYS.userName) ?? '');

  const wrongIds = useMemo(
    () => collectWrongIds(history).filter((id) => questionById.has(id)),
    [history],
  );
  const difficultyApplies = mode === 'quick' || mode === 'category';

  const plannedCount = useMemo(() => {
    switch (mode) {
      case 'quick':
        return Math.min(QUICK_COUNT, filterQuestions(questions, [], difficulty).length);
      case 'category': {
        if (selected.length === 0) return 0;
        const pool = filterQuestions(questions, selected, difficulty).length;
        return count === 'all' ? pool : Math.min(count, pool);
      }
      case 'exam':
        return Math.min(EXAM_COUNT, questions.length);
      case 'review':
        return wrongIds.length;
    }
  }, [mode, selected, difficulty, count, wrongIds]);

  const toggleCategory = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const saveName = (name: string) => {
    setUserName(name);
    writePreference(STORAGE_KEYS.userName, name.trim() ? name.trim() : null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (plannedCount === 0) return;
    onStart({
      config: {
        mode,
        categories: mode === 'category' ? selected : [],
        count: mode === 'category' ? count : plannedCount,
        difficulty: difficultyApplies ? difficulty : 'mixed',
        ...(mode === 'review' ? { questionIds: wrongIds } : {}),
      },
      feedback,
      timer,
    });
  };

  return (
    <div className="stack">
      <section className="hero card">
        <h1>ROS 2 &amp; Otonom Sistemler Kavram Testi</h1>
        <p className="lead">
          ROS 2, sensörler, algılama, konumlandırma, planlama ve kontrol konularındaki temel kavram
          bilgini ölç. Her soru 5 şıklıdır; cevapladıktan sonra her şıkkın neden doğru ya da yanlış
          olduğunu görürsün.
        </p>
        <dl className="stats">
          <div>
            <dt>Soru</dt>
            <dd>{questions.length}</dd>
          </div>
          <div>
            <dt>Kategori</dt>
            <dd>{categories.length}</dd>
          </div>
          <div>
            <dt>Tamamlanan test</dt>
            <dd>{history.length}</dd>
          </div>
        </dl>
      </section>

      <form className="card stack" onSubmit={submit} aria-labelledby="settings-title">
        <h2 id="settings-title">Test ayarları</h2>

        <fieldset>
          <legend>Test modu</legend>
          <div className="choice-grid">
            {(Object.keys(MODE_LABELS) as QuizMode[]).map((m) => {
              const disabled = m === 'review' && wrongIds.length === 0;
              return (
                <label
                  key={m}
                  className={`choice-card${mode === m ? ' is-selected' : ''}${disabled ? ' is-disabled' : ''}`}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={m}
                    checked={mode === m}
                    disabled={disabled}
                    onChange={() => setMode(m)}
                    aria-labelledby={`mode-${m}-title`}
                    aria-describedby={`mode-${m}-desc`}
                  />
                  <span className="choice-title" id={`mode-${m}-title`}>
                    {m === 'review' ? 'Yanlışlarımı tekrar et' : MODE_LABELS[m]}
                    {m === 'review' && wrongIds.length > 0 && (
                      <span className="badge">{wrongIds.length}</span>
                    )}
                  </span>
                  <span className="choice-desc" id={`mode-${m}-desc`}>
                    {disabled
                      ? storageAvailable
                        ? 'Henüz yanlış yaptığın soru yok.'
                        : 'Tarayıcı depolaması kapalı olduğu için geçmiş tutulamıyor.'
                      : MODE_DESCRIPTIONS[m]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {mode === 'category' && (
          <>
            <fieldset>
              <legend>Kategoriler</legend>
              <div className="row gap-s">
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => setSelected(categories.map((c) => c.id))}
                >
                  Tümünü seç
                </button>
                <button type="button" className="btn btn-small" onClick={() => setSelected([])}>
                  Temizle
                </button>
              </div>
              <div className="category-grid">
                {categories.map((c) => {
                  const n = questions.filter((q) => q.category === c.id).length;
                  return (
                    <label key={c.id} className="check-row" title={c.description}>
                      <input
                        type="checkbox"
                        checked={selected.includes(c.id)}
                        onChange={() => toggleCategory(c.id)}
                      />
                      <span>
                        {c.name} <span className="muted">({n})</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {selected.length === 0 && <p className="hint">En az bir kategori seç.</p>}
            </fieldset>

            <fieldset>
              <legend>Soru sayısı</legend>
              <div className="segmented">
                {COUNTS.map((c) => (
                  <label key={String(c)} className={count === c ? 'is-selected' : ''}>
                    <input
                      type="radio"
                      name="count"
                      checked={count === c}
                      onChange={() => setCount(c)}
                    />
                    {c === 'all' ? 'Tümü' : c}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        <div className="two-col">
          <label className="field">
            <span className="field-label">Zorluk</span>
            <select
              value={difficultyApplies ? difficulty : 'mixed'}
              disabled={!difficultyApplies}
              onChange={(e) => setDifficulty(e.target.value as DifficultyFilter)}
            >
              <option value="mixed">Karışık</option>
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS[d]}
                </option>
              ))}
            </select>
            {!difficultyApplies && <span className="hint">Bu modda zorluk dağılımı sabittir.</span>}
          </label>

          <label className="field">
            <span className="field-label">Süre sınırı</span>
            <select value={timer} onChange={(e) => setTimer(e.target.value as TimerMode)}>
              <option value="off">Kapalı</option>
              <option value="per-question">Soru başına {PER_QUESTION_SECONDS} sn</option>
              <option value="total">
                Toplam süre (soru başına {TOTAL_SECONDS_PER_QUESTION / 60} dk)
              </option>
            </select>
          </label>
        </div>

        <fieldset>
          <legend>Geri bildirim</legend>
          <div className="choice-grid two">
            <label className={`choice-card${feedback === 'learn' ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="feedback"
                checked={feedback === 'learn'}
                onChange={() => setFeedback('learn')}
                aria-labelledby="fb-learn-title"
                aria-describedby="fb-learn-desc"
              />
              <span className="choice-title" id="fb-learn-title">
                Öğrenme modu
              </span>
              <span className="choice-desc" id="fb-learn-desc">
                Her sorudan sonra doğru cevap, şık açıklamaları ve konu açıklaması.
              </span>
            </label>
            <label className={`choice-card${feedback === 'exam' ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="feedback"
                checked={feedback === 'exam'}
                onChange={() => setFeedback('exam')}
                aria-labelledby="fb-exam-title"
                aria-describedby="fb-exam-desc"
              />
              <span className="choice-title" id="fb-exam-title">
                Sınav modu
              </span>
              <span className="choice-desc" id="fb-exam-desc">
                Açıklamalar test sonunda; bitirmeden önce gözden geçirme ekranı.
              </span>
            </label>
          </div>
        </fieldset>

        {storageAvailable && (
          <label className="field">
            <span className="field-label">
              Kullanıcı adı (isteğe bağlı, yalnızca bu tarayıcıda saklanır)
            </span>
            <input
              type="text"
              value={userName}
              maxLength={40}
              autoComplete="nickname"
              onChange={(e) => saveName(e.target.value)}
            />
          </label>
        )}

        <div className="row space-between wrap">
          <p className="muted" aria-live="polite">
            {plannedCount > 0
              ? `Bu ayarlarla ${plannedCount} soru çözeceksin.`
              : 'Bu ayarlarla çözülecek soru yok.'}
          </p>
          <button type="submit" className="btn btn-primary btn-large" disabled={plannedCount === 0}>
            Teste başla
          </button>
        </div>
      </form>

      {!storageAvailable && (
        <p className="notice" role="status">
          Tarayıcı depolaması (localStorage) kullanılamıyor. Uygulama çalışır ama geçmiş ve
          tercihler saklanmaz.
        </p>
      )}
    </div>
  );
}
