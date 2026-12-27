import { useRef, useState } from 'react';
import type { Analysis } from '../../shared/schema';
import { requestAnalysis } from '../api/analyze';
import { AppError } from './errors';
import { findFileProblem, readPdfText } from './pdf';

export type State =
  | { step: 'idle' }
  | { step: 'reading'; fileName: string; page: number; total: number }
  | { step: 'analyzing'; fileName: string }
  | { step: 'error'; message: string; retryFile: File | null }
  | { step: 'done'; analysis: Analysis };

/** Prowadzi plik przez kolejne kroki: sprawdzenie, odczyt, analiza, wynik albo błąd. */
export function useAnalysis(onDone: (analysis: Analysis) => void) {
  const [state, setState] = useState<State>({ step: 'idle' });
  const running = useRef<AbortController | null>(null);

  async function start(file: File) {
    // Nowy plik przerywa poprzednią analizę, więc stary wynik nie nadpisze nowego.
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const { signal } = controller;
    const update = (next: State) => {
      if (!signal.aborted) setState(next);
    };

    try {
      const problem = await findFileProblem(file);
      if (problem) throw new AppError(problem, false);

      update({ step: 'reading', fileName: file.name, page: 0, total: 0 });
      const pages = await readPdfText(
        file,
        (page, total) => update({ step: 'reading', fileName: file.name, page, total }),
        signal,
      );

      update({ step: 'analyzing', fileName: file.name });
      const analysis = await requestAnalysis({ fileName: file.name, pages }, signal);
      if (signal.aborted) return;
      setState({ step: 'done', analysis });
      onDone(analysis);
    } catch (error) {
      const known = error instanceof AppError ? error : null;
      update({
        step: 'error',
        message: known?.message ?? 'Coś poszło nie tak podczas analizy.',
        retryFile: known && !known.canRetry ? null : file,
      });
    }
  }

  function show(next: { step: 'idle' } | { step: 'done'; analysis: Analysis }) {
    running.current?.abort();
    setState(next);
  }

  return { state, start, show };
}
