import { useState } from 'react';
import { aggregateByCategory, type HistoryEntry } from '../../engine/history';
import { categoryName } from '../bank';
import { CategoryBars } from '../components/CategoryBars';
import { formatDate, formatDuration, formatPercent, MODE_LABELS } from '../format';

interface Props {
  history: HistoryEntry[];
  storageAvailable: boolean;
  onClear: () => void;
}

export function HistoryPage({ history, storageAvailable, onClear }: Props) {
  const [confirming, setConfirming] = useState(false);
  const progress = aggregateByCategory(history).sort((a, b) =>
    a.category.localeCompare(b.category),
  );

  return (
    <div className="stack">
      <section className="card">
        <h1>Geçmiş</h1>
        {!storageAvailable ? (
          <p className="notice" role="status">
            Tarayıcı depolaması (localStorage) kullanılamıyor; bu yüzden geçmiş kaydedilmiyor.
            Uygulamanın geri kalanı normal çalışır.
          </p>
        ) : history.length === 0 ? (
          <p className="muted">
            Henüz tamamlanmış test yok. Bir test çözdüğünde sonuçların burada görünecek.
          </p>
        ) : (
          <p className="muted">
            Son {history.length} test bu tarayıcıda saklanıyor. Veriler bilgisayarından çıkmaz.
          </p>
        )}
      </section>

      {progress.length > 0 && (
        <section className="card" aria-labelledby="progress-title">
          <h2 id="progress-title">Kategori bazında ilerleme</h2>
          <p className="muted">Tüm testlerdeki puanların toplamına göre.</p>
          <CategoryBars rows={progress.map((p) => ({ ...p, note: `${p.attempts} test` }))} />
        </section>
      )}

      {history.length > 0 && (
        <section className="card" aria-labelledby="list-title">
          <h2 id="list-title">Son testler</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tarih</th>
                  <th scope="col">Mod</th>
                  <th scope="col">Puan</th>
                  <th scope="col">Başarı</th>
                  <th scope="col">D / Y / B</th>
                  <th scope="col">Süre</th>
                  <th scope="col">Kategoriler</th>
                </tr>
              </thead>
              <tbody>
                {history.map((e) => (
                  <tr key={e.id}>
                    <td>
                      {formatDate(e.date)}
                      {e.userName && <div className="muted small">{e.userName}</div>}
                    </td>
                    <td>{MODE_LABELS[e.mode] ?? e.mode}</td>
                    <td>
                      {e.points} / {e.maxPoints}
                    </td>
                    <td>
                      <span className={e.percent >= 70 ? 'text-pass' : 'text-fail'}>
                        <span aria-hidden="true">{e.percent >= 70 ? '✓ ' : '✗ '}</span>
                        {formatPercent(e.percent)}
                      </span>
                    </td>
                    <td>
                      {e.correct} / {e.wrong} / {e.blank}
                    </td>
                    <td>{formatDuration(e.durationSec)}</td>
                    <td className="small">{e.categories.map(categoryName).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="row gap-s wrap clear-row">
            {!confirming ? (
              <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
                Geçmişi temizle
              </button>
            ) : (
              <div
                role="alertdialog"
                aria-labelledby="confirm-text"
                className="row gap-s wrap confirm-box"
              >
                <span id="confirm-text">Tüm geçmiş kalıcı olarak silinecek. Emin misin?</span>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onClear();
                    setConfirming(false);
                  }}
                >
                  Evet, sil
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setConfirming(false)}
                  autoFocus
                >
                  Vazgeç
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
