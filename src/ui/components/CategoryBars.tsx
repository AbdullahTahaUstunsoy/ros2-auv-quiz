import { categories, categoryName } from '../bank';
import { formatPercent } from '../format';

export interface CategoryBarRow {
  category: string;
  percent: number;
  correct: number;
  total: number;
  note?: string;
}

interface Props {
  rows: CategoryBarRow[];
  highlight?: readonly string[];
}

/** Kütüphanesiz, CSS ile yatay çubuk grafik. */
const orderOf = (id: string) => {
  const i = categories.findIndex((c) => c.id === id);
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
};

export function CategoryBars({ rows, highlight = [] }: Props) {
  const sorted = [...rows].sort((a, b) => orderOf(a.category) - orderOf(b.category));
  return (
    <ul className="bars">
      {sorted.map((r) => {
        const weak = highlight.includes(r.category);
        return (
          <li key={r.category} className={`bar-row${weak ? ' is-weak' : ''}`}>
            <div className="bar-label">
              <span>{categoryName(r.category)}</span>
              {weak && <span className="badge badge-warn">Zayıf alan</span>}
            </div>
            <div className="bar-track" aria-hidden="true">
              <div
                className="bar-fill"
                style={{ width: `${Math.max(0, Math.min(100, r.percent))}%` }}
              />
            </div>
            <div className="bar-value">
              {formatPercent(r.percent)}{' '}
              <span className="muted">
                ({r.correct}/{r.total} doğru{r.note ? ` · ${r.note}` : ''})
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
