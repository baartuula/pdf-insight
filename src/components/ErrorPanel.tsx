interface Props {
  message: string;
  onRetry: (() => void) | null;
}

export function ErrorPanel({ message, onRetry }: Props) {
  return (
    <section className="error" role="alert">
      <h1>Nie udało się przeanalizować pliku</h1>
      <p>{message}</p>
      {onRetry && (
        <button className="button" type="button" onClick={onRetry}>
          Spróbuj ponownie
        </button>
      )}
    </section>
  );
}
