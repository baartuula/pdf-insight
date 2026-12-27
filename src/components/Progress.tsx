import { useEffect, useState } from 'react';
import type { State } from '../lib/useAnalysis';

interface Props {
  state: Extract<State, { step: 'reading' | 'analyzing' }>;
  onCancel: () => void;
}

export function Progress({ state, onCancel }: Props) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const isReading = state.step === 'reading';

  return (
    <section className="sheet progress" aria-busy="true">
      <h1>{state.fileName}</h1>
      <ol className="steps">
        <li className={isReading ? 'is-active' : 'is-done'}>
          <span>Odczyt tekstu w przeglądarce</span>
          <span className="step-detail">
            {isReading ? state.total > 0 && `strona ${state.page} z ${state.total}` : 'gotowe'}
          </span>
        </li>
        <li className={isReading ? '' : 'is-active'}>
          <span>Analiza AI: streszczenie i dane</span>
          <span className="step-detail">{!isReading && 'zwykle do 30 sekund'}</span>
        </li>
      </ol>
      <div className="progress-bar" />
      <div className="progress-footer">
        <button className="button secondary" type="button" onClick={onCancel}>
          Przerwij
        </button>
        <span className="step-detail">Minęło {seconds} s</span>
      </div>
      <p className="visually-hidden" role="status">
        {isReading ? 'Odczytuję tekst z pliku.' : 'Tekst odczytany. Trwa analiza AI.'}
      </p>
    </section>
  );
}
