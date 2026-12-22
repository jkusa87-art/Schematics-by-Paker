## Schematics by Paker 0.7.1

- **Łatwiejsze dzielenie się.** W oknie „Repozytoria" każdy wiersz ma teraz przycisk „Kopiuj adres" — jednym kliknięciem kopiujesz adres swojego repo, żeby podać go innym. Dodanie cudzego repo działa przez wklejenie pełnego adresu `https://github.com/...` albo `właściciel/nazwa`.

## Schematics by Paker 0.7.0

- **Podziel się schematem.** W bibliotece (źródło GitHub) nowy przycisk „Podziel się” wysyła wybrane pliki z komputera prosto do **Twojego** repozytorium na GitHubie (model rozproszony: każdy publikuje u siebie). Inni dodają Twoje repo w bibliotece i mają do schematów wgląd (tylko odczyt). Wysyłka przez Git Data API (blob → drzewo → commit → gałąź), z automatyczną aktualizacją `index.json`. Do dzielenia się token repo musi mieć zapis (Contents: Read and write).
- Właścicielem schematów pozostaje ten, kto je wrzucił, i on odpowiada za prawa do nich. Program nie prowadzi jednego wspólnego repozytorium ze schematami.
- Nowe napisy w 14 językach.

## Schematics by Paker 0.6.1

- **Wersja na Androida.** APK podpisany tym samym kluczem co cała rodzina Paker (alias `paker`). Pełna funkcjonalność: schemat i płyta obok siebie, biblioteka (także z GitHuba), panel naprawy, rozpoznawanie układów i sprawdzanie wsadu BIOS.
- Reszta bez zmian względem 0.6.0.
