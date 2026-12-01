import { useEffect, useState } from 'react';
import { STORAGE_KEYS, readPreference, writePreference } from '../engine/history';

export type ThemePreference = 'system' | 'light' | 'dark';

function readInitial(): ThemePreference {
  const v = readPreference(STORAGE_KEYS.theme);
  return v === 'light' || v === 'dark' ? v : 'system';
}

function systemPrefersDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

/** Tema tercihi: sistem temasını izler, elle değiştirilebilir; tercih localStorage'da saklanır. */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readInitial);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return;
    }
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolved = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  const change = (next: ThemePreference) => {
    setPreference(next);
    writePreference(STORAGE_KEYS.theme, next === 'system' ? null : next);
  };

  return { preference, resolved, setPreference: change };
}
