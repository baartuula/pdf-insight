interface Props {
  title: string;
  empty: string;
  rows: [value: string, context: string][];
}

export function FactTable({ title, empty, rows }: Props) {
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
            {rows.map(([value, context]) => (
              <tr key={`${value} ${context}`}>
                <td className="fact-value">{value}</td>
                <td>{context}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
