import { useState, type DragEvent } from 'react';
import type { Analysis } from '../shared/schema';
import { ErrorPanel } from './components/ErrorPanel';
import { History } from './components/History';
import { Progress } from './components/Progress';
import { Result } from './components/Result';
import { Upload } from './components/Upload';
import { addEntry, loadHistory, saveHistory, type HistoryEntry } from './lib/history';
import { useAnalysis } from './lib/useAnalysis';

export function App() {
  const [entries, setEntries] = useState(loadHistory);
  const [isDragging, setIsDragging] = useState(false);
  const { state, start, show } = useAnalysis(remember);

  function updateHistory(next: HistoryEntry[]) {
    setEntries(next);
    saveHistory(next);
  }

  function remember(analysis: Analysis) {
    // Czytamy historię z pamięci przeglądarki, bo druga karta mogła coś dopisać.
    updateHistory(addEntry(loadHistory(), analysis));
  }

  // Plik można upuścić w dowolnym miejscu strony, nie tylko na polu.
  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent) {
    // Przejście nad element w środku strony też wysyła dragleave, dlatego je pomijamy.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void start(file);
  }

  return (
    <div
      className="app"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="spine">
        <button className="brand" type="button" onClick={() => show({ step: 'idle' })}>
          PDF Insight
        </button>
        <History
          entries={entries}
          current={state.step === 'done' ? state.analysis : null}
          onOpen={(analysis) => show({ step: 'done', analysis })}
          onClear={() => updateHistory([])}
        />
      </header>

      <main className={isDragging ? 'desk is-dragging' : 'desk'}>
        {state.step === 'idle' && <Upload onFile={start} />}
        {(state.step === 'reading' || state.step === 'analyzing') && (
          <Progress state={state} onCancel={() => show({ step: 'idle' })} />
        )}
        {state.step === 'error' && (
          <>
            <ErrorPanel
              message={state.message}
              onRetry={state.retryFile ? () => start(state.retryFile as File) : null}
            />
            <Upload onFile={start} compact />
          </>
        )}
        {state.step === 'done' && (
          <Result
            // Nowy klucz przy innym wyniku zeruje widok, np. otwarty podgląd JSON.
            key={entries.find((entry) => entry.analysis === state.analysis)?.id}
            analysis={state.analysis}
            onNew={() => show({ step: 'idle' })}
          />
        )}
      </main>
    </div>
  );
}
