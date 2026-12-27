interface Props {
  onFile: (file: File) => void;
  compact?: boolean;
}

export function Upload({ onFile, compact = false }: Props) {
  return (
    <section className="upload">
      {!compact && (
        <>
          <h1>Co jest w tym PDF-ie?</h1>
          <p className="lead">
            Wgraj umowę, fakturę, ofertę albo raport. Dostaniesz krótkie streszczenie oraz kwoty,
            daty i nazwy, które pobierzesz jako plik JSON.
          </p>
        </>
      )}

      {/* Ukryte pole pliku w etykiecie: klik, klawiatura i czytnik ekranu działają bez dodatkowego kodu. */}
      <label className="dropzone">
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ''; // Pozwala wybrać ten sam plik drugi raz.
            if (file) onFile(file);
          }}
        />
        <span className="button">Wybierz plik PDF</span>
        <span className="dropzone-hint">albo upuść go w dowolnym miejscu strony</span>
        <span className="dropzone-limit">PDF z tekstem, do 10 MB</span>
      </label>

      <p className="notice">
        <strong>Tekst dokumentu trafia do modelu AI w chmurze Cloudflare.</strong> Sam plik zostaje
        na Twoim urządzeniu. Nie wgrywaj dokumentów, których nie możesz udostępnić.
      </p>
    </section>
  );
}
