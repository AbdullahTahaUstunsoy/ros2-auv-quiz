import type { ThemePreference } from '../useTheme';

interface Props {
  current: string;
  onNavigate: (name: 'home' | 'history') => void;
  theme: ThemePreference;
  onThemeChange: (t: ThemePreference) => void;
  quizActive: boolean;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Sistem',
  light: 'Açık',
  dark: 'Koyu',
};

export function Header({ current, onNavigate, theme, onThemeChange, quizActive }: Props) {
  const go = (name: 'home' | 'history') => {
    if (quizActive && !window.confirm('Devam eden test kaydedilmeden kapatılacak. Emin misin?'))
      return;
    onNavigate(name);
  };
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button type="button" className="brand" onClick={() => go('home')}>
          <span aria-hidden="true" className="brand-mark">
            ◆
          </span>
          ROS 2 &amp; Otonomi Quiz
        </button>
        <nav aria-label="Ana menü" className="nav">
          <button
            type="button"
            className="nav-link"
            aria-current={current === 'home' ? 'page' : undefined}
            onClick={() => go('home')}
          >
            Ana sayfa
          </button>
          <button
            type="button"
            className="nav-link"
            aria-current={current === 'history' ? 'page' : undefined}
            onClick={() => go('history')}
          >
            Geçmiş
          </button>
          <label className="theme-select">
            <span className="visually-hidden">Tema</span>
            <select
              value={theme}
              onChange={(e) => onThemeChange(e.target.value as ThemePreference)}
            >
              {(Object.keys(THEME_LABELS) as ThemePreference[]).map((t) => (
                <option key={t} value={t}>
                  Tema: {THEME_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
        </nav>
      </div>
    </header>
  );
}
