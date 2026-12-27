interface Props {
  title: string;
  names: string[];
}

export function NameList({ title, names }: Props) {
  return (
    <section>
      <h2>{title}</h2>
      {names.length === 0 ? (
        <p className="empty">Brak w dokumencie.</p>
      ) : (
        <ul className="names">
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
