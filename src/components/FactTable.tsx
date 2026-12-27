import { useState } from 'react';

const VISIBLE_ROWS = 12;

interface Props {
  title: string;
  empty: string;
  rows: [value: string, context: string][];
}

export function FactTable({ title, empty, rows }: Props) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? rows : rows.slice(0, VISIBLE_ROWS);

  return (
    <section>
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <table>
          <thead className="visually-hidden">
            <tr>
              <th scope="col">{title}</th>
              <th scope="col">Czego dotyczy</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(([value, context]) => (
              <tr key={`${value} ${context}`}>
                <td className="fact-value">{value}</td>
                <td>{context}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {visible.length < rows.length && (
        <button className="link" type="button" onClick={() => setShowAll(true)}>
          Pokaż wszystkie ({rows.length})
        </button>
      )}
    </section>
  );
}
