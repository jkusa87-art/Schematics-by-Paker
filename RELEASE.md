## Schematics by Paker 0.5.0

- **Własne repo ze schematami.** Skrypt tools/build-index.js przechodzi Twój folder, paruje schemat z płytą po nazwie i zapisuje index.json oraz README.md z tabelą pokrycia. Wgrywasz folder na GitHub i dodajesz w Bibliotece → GitHub → Repozytoria (publiczne lub prywatne, token tylko do odczytu).
- Program czyta index.json, jeśli jest — dzięki temu unosi też duże repozytoria, w których lista plików nie mieści się w jednym zapytaniu do GitHuba.
