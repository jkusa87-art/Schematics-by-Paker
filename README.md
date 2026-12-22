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
| TVW | `.tvw` | Tebo-ICT View; pliki z hasłem nie są otwierane |
| XZZ | `.pcb` | po podaniu własnego klucza |
| FZ | `.fz` `.cae` | niezaszyfrowany od razu; zaszyfrowany po podaniu własnego klucza |

Pliki spakowane w ZIP, RAR i 7z otwierają się bez rozpakowywania. Format jest rozpoznawany po zawartości, nie po rozszerzeniu.

## Najważniejsze funkcje
- **Pomiary:** dioda, napięcie i rezystancja przy każdej sieci, obok wartości z dobrej płyty. Program sam zaznacza na płycie, co odbiega. Zapis i odczyt w pliku CSV.
- **Naprawa:** objawy krok po kroku (co zmierzyć, jaki wynik jest prawidłowy, co oznacza zły), z nazwami sieci z otwartego schematu lub płyty do kliknięcia. Do tego obliczenia, ściąga ze złączami i sprawdzanie wsadu BIOS: porównanie dwóch odczytów, model, klucz Windows, adres MAC i obszary, oraz składanie wsadu z dwóch odczytów (przeniesienie regionu ME, deskryptora lub tożsamości między plikami tej samej kości). Treść po polsku i angielsku.
- **Rozpoznanie układu:** po kliknięciu kości program podaje jej prawdopodobną rolę (ładowarka, przetwornica 3/5 V, VRM procesora, KBC, mostek…) z sieci dookoła, a w zakładce „Układ” podpowiada po oznaczeniu wpisanym z kości.
- **Znaczenie nazwy sieci:** przy +3VALW, SUSP# czy RSMRST# program podaje napięcie i stan, w którym powinno być obecne.
- **Biblioteka:** wskazujesz folder albo repozytorium na GitHubie (także prywatne, z tokenem tylko do odczytu). Program przeszukuje podfoldery i łączy schemat z płytą po nazwie. Repo przygotujesz skryptem tools/build-index.js — zrobi index.json i README.md z tabelą pokrycia. Pliki z GitHuba są czytane do pamięci i nie są zapisywane na dysku. Wbudowany katalog zawiera tylko projekty na otwartych licencjach.
- **Dysk Google (Windows, Linux):** po zalogowaniu program trzyma wysłane schematy w swoim folderze na Twoim Dysku i może udostępnić go jednym linkiem. Widzi tylko pliki, które sam wysłał.
- **Sieć w skrócie:** układy, kondensatory do masy i elementy, przez które sieć prowadzi dalej.
- **Obie strony płyty naraz**, lista zasilań, notatki, ciemny schemat, 14 języków.

## Ograniczenia (uczciwie)
- Nieobsługiwane: Allegro BRD i Altium. Program je rozpoznaje i mówi o tym wprost.
- W programie nie ma kluczy do plików FZ i XZZ.
- BRD2, BDV, GenCAD, ASC i niezaszyfrowany FZ sprawdzono na plikach od producentów laptopów. Odczyt TVW i XZZ sprawdzono tylko na plikach zbudowanych według opisu formatu, nie na dużym zbiorze prawdziwych płyt.
- Większość formatów boardview nie zawiera wymiarów pól, więc wielkość nóżek i obrysy elementów są wyliczane z ich rozstawu.

## Obsługa
Kółko lub szczypanie – powiększanie (datasheet w pionie: kółko przewija, z Ctrl powiększa), przeciąganie – przesuwanie, `Page Up/Down` – strony, `Ctrl+F` – szukaj, `F3` lub `N` – następne wystąpienie, spacja – druga strona płyty, `B` – obie strony naraz, `R` – obrót płyty, `F` – dopasuj, `Esc` – wyczyść zaznaczenie.

## Prywatność
Pliki są czytane lokalnie i zostają na urządzeniu, dopóki sam ich nie wyślesz. Szczegóły: PRIVACY.md. Z GitHubem program łączy się tylko po wybraniu GitHuba w bibliotece. Przycisk „Szukaj datasheetu w internecie” otwiera wyszukiwarkę z nazwą układu.

## Uruchomienie
- Komputer: `cd desktop && npm install && npm run sync && npm start`
- Strona: `./sync.sh`, potem dowolny serwer HTTP w folderze `web/`
- Android: `./sync.sh && cd android && gradle assembleDebug` (JDK 17 + Android SDK)
- Testy: `node tests/test.js`; przed każdym wydaniem GitHub instaluje program na Windowsie, otwiera w nim schemat z płytą i go odinstalowuje (`tests/windows-smoke.js`)
- Przykład i grafiki: `python3 tools/make-sample.py`, `python3 tools/make-art.py`

## Wydanie
Wypchnij tag `vX.Y.Z` — workflow zbuduje instalator Windows (`Schematics-Windows.exe`), AppImage i APK (po dodaniu kluczy podpisu). Sekrety repozytorium `GOOGLE_CLIENT_ID` i `GOOGLE_CLIENT_SECRET` (klient „Aplikacja na komputer”, włączone Drive API, ekran zgody w trybie produkcyjnym) wkładają do wydania logowanie do Dysku Google.

Licencja: GPL v3 (LICENSE.txt). Składniki innych autorów: THIRD-PARTY-NOTICES.txt.
