import { useMemo, useState } from 'react';
import {
  createHistoryStore,
  readPreference,
  STORAGE_KEYS,
  type HistoryEntry,
} from '../engine/history';
import { randomSeed } from '../engine/selection';
import { scoreQuiz, type QuizResult } from '../engine/scoring';
import { getQuestion, questions } from './bank';
import { Header } from './components/Header';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { QuizPage } from './pages/QuizPage';
import { ResultsPage } from './pages/ResultsPage';
import { createSession, type QuizSettings, type Session } from './session';
import { useTheme } from './useTheme';

type View =
  | { name: 'home' }
  | { name: 'quiz'; session: Session }
  | { name: 'results'; session: Session; result: QuizResult; durationSec: number }
  | { name: 'history' };

export function App() {
  const theme = useTheme();
  const store = useMemo(() => createHistoryStore(), []);
  const [history, setHistory] = useState<HistoryEntry[]>(() => store.load());
  const [view, setView] = useState<View>({ name: 'home' });

  const start = (settings: QuizSettings) => {
    const session = createSession(questions, settings, randomSeed(), Date.now());
    if (session.items.length === 0) return;
    setView({ name: 'quiz', session });
    window.scrollTo(0, 0);
  };

  const finish = (session: Session) => {
    const finishedAt = Date.now();
    const qs = session.items.map((i) => getQuestion(i.questionId));
    const result = scoreQuiz(qs, session.responses);
    const durationSec = Math.round((finishedAt - session.startedAt) / 1000);
    const userName = readPreference(STORAGE_KEYS.userName) ?? undefined;
    const entry: HistoryEntry = {
      id: `${finishedAt}-${session.seed}`,
      date: new Date(finishedAt).toISOString(),
      mode: session.settings.config.mode,
      categories: [...new Set(qs.map((q) => q.category))],
      points: result.points,
      maxPoints: result.maxPoints,
      percent: result.percent,
      correct: result.correct,
      wrong: result.wrong,
      blank: result.blank,
      durationSec,
      byCategory: result.byCategory.map(
        ({ category, correct, total, points, maxPoints, percent }) => ({
          category,
          correct,
          total,
          points,
          maxPoints,
          percent,
        }),
      ),
      questionIds: qs.map((q) => q.id),
      wrongIds: result.missedIds,
      ...(userName ? { userName } : {}),
    };
    setHistory(store.add(entry));
    setView({ name: 'results', session, result, durationSec });
    window.scrollTo(0, 0);
  };

  const clearHistory = () => {
    store.clear();
    setHistory([]);
  };

  return (
    <>
      <a className="skip-link" href="#main">
        İçeriğe geç
      </a>
      <Header
        current={view.name}
        onNavigate={(name) => setView(name === 'home' ? { name: 'home' } : { name: 'history' })}
        theme={theme.preference}
        onThemeChange={theme.setPreference}
        quizActive={view.name === 'quiz'}
      />
      <main id="main" className="container" tabIndex={-1}>
        {view.name === 'home' && (
          <HomePage history={history} storageAvailable={store.available} onStart={start} />
        )}
        {view.name === 'quiz' && (
          <QuizPage
            key={view.session.seed}
            initial={view.session}
            onFinish={finish}
            onAbort={() => setView({ name: 'home' })}
          />
        )}
        {view.name === 'results' && (
          <ResultsPage
            session={view.session}
            result={view.result}
            durationSec={view.durationSec}
            onRetrySame={() => start(view.session.settings)}
            onRetryMissed={() =>
              start({
                ...view.session.settings,
                config: {
                  ...view.session.settings.config,
                  mode: 'review',
                  questionIds: view.result.missedIds,
                },
              })
            }
            onHome={() => setView({ name: 'home' })}
          />
        )}
        {view.name === 'history' && (
          <HistoryPage
            history={history}
            storageAvailable={store.available}
            onClear={clearHistory}
          />
        )}
      </main>
      <footer className="container footer">
        Tamamen çevrimdışı çalışır · Veriler yalnızca bu tarayıcıda saklanır · MIT lisansı
      </footer>
    </>
  );
}
