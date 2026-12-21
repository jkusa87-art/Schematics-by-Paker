# Schematy by Paker / Schematics by Paker — schemat i płyta w jednym oknie

Przeglądarka schematów laptopów, datasheetów i płyt (boardview) z rodziny Paker. Kliknij element albo sieć na schemacie, a program pokaże je na płycie – i odwrotnie.

| Rodzaj | Pliki | Uwagi |
|---|---|---|
| Schematy, datasheety | PDF, PNG, JPG, WebP, GIF, BMP | w PDF działa wyszukiwanie i klikanie w tekst; skany tylko do oglądania |
| BRD | `.brd` | zwykły i zakodowany (Landrex/Test_Link), odmiana Lenovo, BRD2 |
| BDV | `.bdv` | Honhan, zwykły i zakodowany |
| BVR | `.bvr` `.bv` | wersje 1 i 3 |
| CAD | `.cad` `.gcd` | GenCAD i eksport FABmaster |
| ASC | `format.asc` + `pins.asc` + `nails.asc` | otwieraj razem |
| CST | `.cst` | Castw |
| FZ | `.fz` | niezaszyfrowany od razu; zaszyfrowany po podaniu własnego klucza |

Format jest rozpoznawany po zawartości, nie po rozszerzeniu.

## Ograniczenia (uczciwie)
- Nieobsługiwane: TVW, XZZ PCB, Allegro BRD, Altium. Program je rozpoznaje i mówi o tym wprost.
- W programie nie ma klucza do plików FZ.
- Większość formatów boardview nie zawiera wymiarów pól, więc wielkość nóżek i obrysy elementów są wyliczane z ich rozstawu.

## Obsługa
Kółko lub szczypanie – powiększanie (datasheet w pionie: kółko przewija, z Ctrl powiększa), przeciąganie – przesuwanie, `Page Up/Down` – strony, `Ctrl+F` – szukaj, `F3` lub `N` – następne wystąpienie, spacja – druga strona płyty, `R` – obrót płyty, `F` – dopasuj, `Esc` – wyczyść zaznaczenie.

## Prywatność
Pliki są czytane lokalnie i nigdzie nie są wysyłane. Przycisk „Szukaj datasheetu w internecie” otwiera wyszukiwarkę z nazwą układu.

## Uruchomienie
- Komputer: `cd desktop && npm install && npm run sync && npm start`
- Strona: `./sync.sh`, potem dowolny serwer HTTP w folderze `web/`
- Android: `./sync.sh && cd android && gradle assembleDebug` (JDK 17 + Android SDK)
- Testy: `node tests/test.js`
- Przykład i grafiki: `python3 tools/make-sample.py`, `python3 tools/make-art.py`

## Wydanie
Wypchnij tag `vX.Y.Z` — workflow zbuduje instalator Windows (`Schematics-Windows.exe`), AppImage i APK (po dodaniu kluczy podpisu).

Licencja: GPL v3 (LICENSE.txt). Składniki innych autorów: THIRD-PARTY-NOTICES.txt.
