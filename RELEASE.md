## Schematics by Paker 0.10.0

- **Dysk Google w bibliotece (Windows i Linux).** Nowe źródło „Dysk Google”: logujesz się w swojej przeglądarce, a program zakłada na Twoim Dysku własny folder. Przyciskiem „Wyślij pliki” wrzucasz do niego schematy i płyty, a potem otwierasz je prosto z listy. Plik o tej samej nazwie zostaje podmieniony.
- **Udostępnianie jednym linkiem.** „Udostępnij folder” daje adres do wklejenia w źródle „Linki” – druga osoba widzi całą listę bez konta i bez logowania. Udostępnianie można w każdej chwili wyłączyć.
- Program ma dostęp tylko do plików, które sam wysłał na Dysk (zakres `drive.file`). Plików wrzuconych na Dysk ręcznie nie zobaczy.
- Logowanie wymaga identyfikatora klienta Google. Jeśli wydanie go nie zawiera, program poprosi o jego wpisanie.
- **Poprawka:** link do pojedynczego pliku na Dysku Google dodany w „Linki” był odrzucany, bo jego adres nie zawiera nazwy pliku. Program czyta teraz nazwę z odpowiedzi serwera, a strony logowania nie bierze już za plik.
- Nowe napisy w 14 językach.

## Schematics by Paker 0.9.0

- **Biblioteka z dowolnego publicznego linku.** Nowe źródło „Linki" obok „Komputer" i „GitHub". Wklejasz adres i program czyta schematy wprost z sieci — bez kopiowania u nas. Może to być bezpośredni link do pliku albo link do `index.json` ze spisem (wtedy masz całą przeglądalną bibliotekę spod jednego adresu). Linki „do udostępniania" z Dysku Google, Dropbox i GitHuba są automatycznie zamieniane na bezpośrednie.
- **Do oglądania zero kont** — każdy trzyma swoje u siebie (Dysk Google, Dropbox, własna strona), a inni tylko czytają.
- Na komputerze pobieranie idzie przez główny proces aplikacji, więc działają też hosty blokujące CORS (m.in. publiczne pliki Dysku Google). W przeglądarce działają hosty z CORS (np. GitHub).
- Nowe napisy w 14 językach.

## Schematics by Paker 0.8.0

- **Dzielenie się bez konta — paczka `.schem`.** Nowy przycisk „Eksportuj paczkę" zapisuje otwarty schemat razem z płytą do jednego pliku (zwykły ZIP). Taki plik wysyłasz komu chcesz — Telegramem, mailem, na pendrive — bez GitHuba i bez zakładania czegokolwiek. Druga osoba przeciąga paczkę na okno programu albo otwiera przez „Otwórz…" i para otwiera się od razu. Program i tak niczego nie hostuje — plik przekazują sobie ludzie wprost, jak każdy inny załącznik.
- Jeśli nic nie jest otwarte, „Eksportuj paczkę" pozwala wskazać pliki do spakowania.
- Nowe napisy w 14 językach.

## Schematics by Paker 0.7.1

- **Łatwiejsze dzielenie się.** W oknie „Repozytoria" każdy wiersz ma teraz przycisk „Kopiuj adres" — jednym kliknięciem kopiujesz adres swojego repo, żeby podać go innym. Dodanie cudzego repo działa przez wklejenie pełnego adresu `https://github.com/...` albo `właściciel/nazwa`.

## Schematics by Paker 0.7.0

- **Podziel się schematem.** W bibliotece (źródło GitHub) nowy przycisk „Podziel się” wysyła wybrane pliki z komputera prosto do **Twojego** repozytorium na GitHubie (model rozproszony: każdy publikuje u siebie). Inni dodają Twoje repo w bibliotece i mają do schematów wgląd (tylko odczyt). Wysyłka przez Git Data API (blob → drzewo → commit → gałąź), z automatyczną aktualizacją `index.json`. Do dzielenia się token repo musi mieć zapis (Contents: Read and write).
- Właścicielem schematów pozostaje ten, kto je wrzucił, i on odpowiada za prawa do nich. Program nie prowadzi jednego wspólnego repozytorium ze schematami.
- Nowe napisy w 14 językach.

## Schematics by Paker 0.6.1

- **Wersja na Androida.** APK podpisany tym samym kluczem co cała rodzina Paker (alias `paker`). Pełna funkcjonalność: schemat i płyta obok siebie, biblioteka (także z GitHuba), panel naprawy, rozpoznawanie układów i sprawdzanie wsadu BIOS.
- Reszta bez zmian względem 0.6.0.
