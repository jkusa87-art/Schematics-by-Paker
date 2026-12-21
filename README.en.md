# Schematics by Paker — schematic and board in one window

Viewer for laptop schematics, datasheets and boardview files. Click a part or a net in the schematic and the app shows it on the board – and the other way round.

- **Schematics and datasheets:** PDF (searchable, clickable text), PNG, JPG, WebP, GIF, BMP.
- **Boards:** BRD (plain and encoded, Lenovo variant, BRD2), BDV, BVR 1 and 3, CAD (GenCAD, FABmaster), ASC set, CST, FZ (encrypted files need your own key).
- **Not supported yet:** TVW, XZZ PCB, Allegro BRD, Altium. The app recognises them and says so.

Files are read locally and never uploaded. See PRIVACY.md.

Run: `cd desktop && npm install && npm run sync && npm start`. Tests: `node tests/test.js`.

License: GPL v3 (LICENSE.txt). Third-party components: THIRD-PARTY-NOTICES.txt.
