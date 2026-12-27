# PDF Insight

Wgrywasz PDF, a po kilkunastu sekundach dostajesz krótkie streszczenie oraz kwoty, daty, firmy i osoby jako JSON.

**Demo:** https://baartuula.github.io/pdf-insight/

![Wynik analizy przykładowej faktury](docs/zrzut.png)

## Co potrafi

- Przyjmuje PDF do 10 MB (przeciągnięcie albo wybór pliku) i czyta tekst w przeglądarce.
- Pisze streszczenie z 3-5 zdań w języku dokumentu i wypisuje najważniejsze punkty.
- Wyciąga kwoty z walutą, daty, firmy, osoby i słowa kluczowe. Wynik można obejrzeć i pobrać jako JSON.
- Dzieli długie dokumenty na fragmenty (do 200 tys. znaków, około 80 stron).
- Pamięta 10 ostatnich analiz w przeglądarce. Historię można wyczyścić.
- Mówi po ludzku, co poszło nie tak: zły plik, za duży plik, skan bez tekstu, hasło, brak sieci, błąd AI.

## Jak to działa

```
przeglądarka                         Cloudflare Worker                Workers AI
PDF -> pdf.js -> tekst stron  ---->  limity, podział, prompt  ---->  Gemma 4 26B
wynik <- sprawdzenie Zod      <----  sprawdzenie Zod i faktów <----  JSON
```

| Folder             | Zawartość                                                          |
| ------------------ | ------------------------------------------------------------------ |
| `src/components`   | widoki: wgrywanie, postęp, błąd, wynik, historia                   |
| `src/lib`          | odczyt PDF, przebieg analizy, historia, formatowanie               |
| `src/api`          | jedyne miejsce, które łączy się z Workerem                         |
| `shared/schema.ts` | wspólne schematy Zod i limity dla obu stron                        |
| `worker/src`       | API: zabezpieczenia, prompty, wywołanie modelu, sprawdzanie faktów |

### Decyzje

- **PDF nie opuszcza przeglądarki.** Do Workera idzie sam tekst, więc żądanie jest małe, a serwer nie przetwarza cudzych plików.
- **Nie ma klucza API.** Worker używa modelu przez binding `env.AI`, więc nie ma sekretu, który mógłby wyciec.
- **Opis i fakty to osobne pytania zadawane równolegle.** Model wolno pisze, a szybko czyta. Umowa z 12 stron zeszła dzięki temu z 28-36 s do 16-22 s.
- **Fakty łączy kod, nie model.** Przy skracaniu notatek przez AI łatwo zgubić kwotę.
- **Kod sprawdza model.** Kwota, której liczby nie ma w tekście, wypada z wyniku, tak samo data z rokiem spoza dokumentu. Nazwę pliku i liczbę stron ustala kod.
- **Jedna ponowna próba.** Gdy odpowiedź nie pasuje do schematu, Worker pyta jeszcze raz, a potem zwraca błąd z przyciskiem "Spróbuj ponownie".
- **Jedno pole ponad format z zadania:** `document.pagesWithoutText`, czyli numery stron-skanów, których analiza nie objęła.

### Bezpieczeństwo

- Worker przyjmuje żądania tylko z adresu demo (CORS i sprawdzenie nagłówka `Origin`).
- Limit 5 analiz na minutę z jednego IP oraz limit rozmiaru liczony podczas odczytu żądania.
- Tekst PDF-a jest w prompcie oznaczony jako dane, między znacznikami z losowym identyfikatorem. Dwa testy pilnują tego oznaczenia, a na żywo sprawdzono dokument z ukrytym poleceniem dla AI: model je zignorował.
- Wynik wyświetla React jako zwykły tekst, bez `dangerouslySetInnerHTML`.
- Przed wgraniem widać informację, że tekst trafia do modelu AI.

## Wybór modelu

Te same prompty i pliki: umowa (12 stron), faktura i raport po angielsku. Czasy pochodzą z pierwszej wersji, w której wszystko było jednym pytaniem.

| Model           | Umowa   | Faktura | Koszt umowy  | Uwagi                                      |
| --------------- | ------- | ------- | ------------ | ------------------------------------------ |
| **Gemma 4 26B** | 17-29 s | 7-19 s  | 118 neuronów | poprawna polszczyzna, najmniej błędów      |
| gpt-oss-120b    | 30 s    | 17 s    | 413 neuronów | 400 EUR zamiast 40 EUR, powtórzona osoba   |
| GLM 4.7 Flash   | 31 s    | 26 s    | 124 neurony  | błędne lata w datach, zła data końca umowy |

To mała próba, po jednym lub kilku przebiegach, a nie pełny test jakości.

**Obecna wersja** (przeglądarka i wdrożony Worker): umowa 15,7 i 22,2 s, faktura 11,2 s, raport na 50 stron 26,8 s. Czas zależy od obciążenia usługi.

**Ile analiz dziennie:** darmowy limit to 10 000 neuronów na dobę. Umowa z 12 stron kosztuje około 290, a faktura około 40, czyli starcza na mniej więcej 34 takie umowy albo 250 faktur. Po wyczerpaniu limitu aplikacja mówi, kiedy się odnowi.

## Uruchomienie lokalne

Potrzebny jest Node 22.19 lub nowszy i darmowe konto Cloudflare (model działa w chmurze także lokalnie).

```bash
npm install
cp .env.example .env.local
npx wrangler login
npm run dev:worker   # API na http://localhost:8787
npm run dev          # w drugim terminalu: http://localhost:5173/pdf-insight/
```

| Zmienna          | Gdzie                                          | Znaczenie                              |
| ---------------- | ---------------------------------------------- | -------------------------------------- |
| `VITE_API_URL`   | `.env.local`, na GitHubie zmienna repozytorium | adres Workera, nie jest tajny          |
| `ALLOWED_ORIGIN` | `worker/wrangler.jsonc`                        | adres strony, która może pytać Workera |

Sprawdzenie przed commitem: `npm run lint && npm run typecheck && npm test && npm run build`.

Wdrożenie: `npm run deploy:worker` publikuje Workera, a GitHub Actions po zmianie na `main` sprawdza kod i publikuje stronę na GitHub Pages.

## Znane ograniczenia

- Nie ma OCR. Skan dostaje jasny komunikat, a strony-skany w zwykłym PDF-ie są wypisane w ostrzeżeniu.
- AI może się pomylić. Kod sprawdza, czy liczba jest w dokumencie, ale nie czy jej opis jest trafny. Ważne kwoty trzeba porównać ze źródłem.
- Z gęstego fragmentu model wypisuje najwyżej 10 kwot i 15 dat, a cenniki pomija, więc lista nie zawsze jest pełna.
- Ta sama kwota w tej samej walucie z dwóch fragmentów dokumentu pojawia się raz, z pierwszym opisem.
- Najdłuższe dokumenty mogą trwać ponad 30 s.
- Limit na IP działa w każdej lokalizacji Cloudflare osobno i jest przybliżony, a nagłówek `Origin` da się podrobić poza przeglądarką. Ktoś uparty może więc zużyć dzienny darmowy limit.
