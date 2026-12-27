import type { Analysis } from '../../shared/schema';
import type { HistoryEntry } from '../lib/history';

interface Props {
  entries: HistoryEntry[];
  current: Analysis | null;
  onOpen: (analysis: Analysis) => void;
  onClear: () => void;
}

export function History({ entries, current, onOpen, onClear }: Props) {
  return (
    <nav className="history" aria-label="Historia analiz">
      <h2>Ostatnie analizy</h2>
      {entries.length === 0 ? (
        <p className="history-note">
          Tu wpinamy gotowe wyniki. Zostają tylko w tej przeglądarce, 10 ostatnich.
        </p>
      ) : (
        <>
          <ul>
            {entries.map(({ id, savedAt, analysis }) => (
              <li key={id}>
                <button
                  type="button"
                  className="tab"
                  data-type={analysis.document.type}
                  aria-current={analysis === current ? 'page' : undefined}
                  onClick={() => onOpen(analysis)}
                >
                  <span className="tab-title">
                    {analysis.document.title ?? analysis.document.fileName}
                  </span>
                  <span className="tab-meta">
                    {analysis.document.type},{' '}
                    {new Date(savedAt).toLocaleString('pl-PL', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button className="link" type="button" onClick={onClear}>
            Wyczyść historię
          </button>
        </>
      )}
    </nav>
  );
}
