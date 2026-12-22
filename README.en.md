# Schematics by Paker — schematic and board in one window

Viewer for laptop schematics, datasheets and boardview files. Click a part or a net in the schematic and the app shows it on the board – and the other way round.

- **Schematics and datasheets:** PDF (searchable, clickable text), PNG, JPG, WebP, GIF, BMP.
- **Boards:** BRD (plain and encoded, Lenovo variant, BRD2), BDV, BVR 1 and 3, CAD (GenCAD, FABmaster), ASC set, CST, TVW, FZ and XZZ (encrypted files need your own key). ZIP, RAR and 7z archives open directly.
- **Repair helper:** symptoms step by step with clickable net names from the open files, calculations, connector reference and BIOS image checks.
- **Library:** a local folder or a GitHub repository (private ones with a read-only token). Files from GitHub stay in memory only.
- **Not supported yet:** Allegro BRD, Altium. The app recognises them and says so.

- **Bench tools:** diode, voltage and resistance readings per net next to good-board values, folder library with automatic schematic and board pairing, both sides at once, net overview.

Files are read locally and never uploaded. See PRIVACY.md.

Run: `cd desktop && npm install && npm run sync && npm start`. Tests: `node tests/test.js`.

License: GPL v3 (LICENSE.txt). Third-party components: THIRD-PARTY-NOTICES.txt.
