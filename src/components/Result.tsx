import { useEffect, useRef, useState } from 'react';
import type { Analysis } from '../../shared/schema';
import { downloadJson, toJson } from '../lib/download';
import { formatAmount, formatDate, formatLanguage, formatPages } from '../lib/format';
import { FactTable } from './FactTable';
import { NameList } from './NameList';

interface Props {
  analysis: Analysis;
  onNew: () => void;
}

export function Result({ analysis, onNew }: Props) {
  const [showJson, setShowJson] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Kopiuj JSON');
  const heading = useRef<HTMLHeadingElement>(null);
  const { document: doc, summary, keyPoints, entities, amounts, dates, keywords } = analysis;

  // Po analizie czytnik ekranu i klawiatura zaczynają od nagłówka wyniku.
  useEffect(() => heading.current?.focus(), []);

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(toJson(analysis));
      setCopyLabel('Skopiowano');
    } catch {
      setCopyLabel('Nie udało się skopiować');
    }
  }

  return (
    <article className="sheet result" data-type={doc.type}>
      <header className="result-header">
        <p className="type-tab">{doc.type}</p>
        <h1 ref={heading} tabIndex={-1}>
          {doc.title ?? 'Dokument bez tytułu'}
        </h1>
        <p className="meta">
          <span>{doc.date ? formatDate(doc.date) : 'brak daty dokumentu'}</span>
          <span>{formatPages(doc.pages)}</span>
          <span>{formatLanguage(doc.language)}</span>
          <span>{doc.fileName}</span>
        </p>
        <div className="actions">
          <button className="button" type="button" onClick={() => downloadJson(analysis)}>
            Pobierz JSON
          </button>
          <button
            className="button secondary"
            type="button"
            aria-pressed={showJson}
            onClick={() => setShowJson(!showJson)}
          >
            Podgląd JSON
          </button>
          <button className="button secondary" type="button" onClick={onNew}>
            Nowy plik
          </button>
        </div>
      </header>

      {doc.pagesWithoutText.length > 0 && (
        <p className="warning">
          <strong>Część dokumentu to skan.</strong> Strony bez tekstu, których analiza nie obejmuje:{' '}
          {doc.pagesWithoutText.join(', ')}. Sprawdź je samodzielnie.
        </p>
      )}

      {showJson ? (
        <section className="json">
          <button className="button secondary" type="button" onClick={copyJson}>
            {copyLabel}
          </button>
          <pre tabIndex={0} aria-label="Wynik w formacie JSON">
            {toJson(analysis)}
          </pre>
        </section>
      ) : (
        <>
          <section>
            <h2>Streszczenie</h2>
            <p className="summary" lang={doc.language}>
              {summary}
            </p>
          </section>
          <section>
            <h2>Najważniejsze punkty</h2>
            <ul className="key-points" lang={doc.language}>
              {keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
          <FactTable
            title="Kwoty"
            empty="W dokumencie nie ma kwot."
            rows={amounts.map((item) => [formatAmount(item.value, item.currency), item.context])}
          />
          <FactTable
            title="Daty"
            empty="W dokumencie nie ma konkretnych dat."
            rows={dates.map((item) => [formatDate(item.date), item.context])}
          />
          <NameList title="Firmy i instytucje" names={entities.organizations} />
          <NameList title="Osoby" names={entities.people} />
          <NameList title="Słowa kluczowe" names={keywords} />
          <p className="disclaimer">
            Wynik przygotowało AI. Ważne kwoty i terminy porównaj z dokumentem.
          </p>
        </>
      )}
    </article>
  );
}
