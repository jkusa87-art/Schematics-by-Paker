#!/usr/bin/env node
/* Buduje repozytorium schematów dla „Schematy by Paker”.
   Przechodzi podany folder, paruje schemat z płytą po nazwie (tak samo jak program),
   zapisuje index.json (lista plików dla programu) i README.md (tabela pokrycia).
   Nic nie pobiera z internetu – działa tylko na Twoich plikach.
   Użycie:  node build-index.js "C:\\sciezka\\do\\folderu-ze-schematami"            */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.');
const OPENS = /\.(pdf|png|jpe?g|webp|brd2?|bdv|bvr?|asc|cad|gcd|cst|fz|cae|tvw|pcb|zip|rar|7z)$/i;
const isDoc = (n) => /\.(pdf|png|jpe?g|webp)$/i.test(n);
/* ten sam rdzeń nazwy, po którym program łączy schemat z płytą */
const stem = (n) => n.toLowerCase().replace(/\.[^.]+$/, '').replace(/board\s*-?_?view|schematics?|schemat|schem|sch(?![a-z])|\bbrd\b|diagram/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');

const files = [];
(function walk(dir) {
  let l; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of l) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.isFile() && OPENS.test(e.name)) files.push(path.relative(root, p).split(path.sep).join('/'));
  }
})(root);

if (!files.length) { console.error('Nie znalazłem żadnych schematów ani płyt w: ' + root); process.exit(1); }

/* grupowanie w pary: schemat + płyta o tym samym rdzeniu nazwy, najpierw w obrębie folderu */
const groups = new Map();
for (const f of files) {
  const base = f.slice(f.lastIndexOf('/') + 1), dir = f.slice(0, f.lastIndexOf('/')), k = (dir + '|' + stem(base)) || f;
  const g = groups.get(k) || { name: base.replace(/\.[^.]+$/, ''), dir, doc: [], brd: [] };
  (isDoc(base) ? g.doc : g.brd).push(f); groups.set(k, g);
}
const list = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
const both = list.filter((g) => g.doc.length && g.brd.length).length;

fs.writeFileSync(path.join(root, 'index.json'), JSON.stringify({ title: path.basename(root) || 'Schematy', files: files.sort().map((p) => ({ path: p })) }, null, 1) + '\n');
const tick = (b) => (b ? '✓' : '');
const readme = '# ' + (path.basename(root) || 'Schematy') + '\n\nBaza dla programu **Schematy by Paker**. W programie: Biblioteka → GitHub → Repozytoria → dodaj `' + 'wlasciciel/nazwa' + '`.\n\nModeli: ' + list.length + ' · z kompletem (schemat + płyta): ' + both + '\n\n| Model | Schemat | Płyta |\n|---|:---:|:---:|\n'
  + list.map((g) => '| ' + g.name.replace(/\|/g, ' ') + ' | ' + tick(g.doc.length) + ' | ' + tick(g.brd.length) + ' |').join('\n') + '\n';
fs.writeFileSync(path.join(root, 'README.md'), readme);

console.log('Folder:            ' + root);
console.log('Plików:            ' + files.length);
console.log('Modeli:            ' + list.length);
console.log('Schemat + płyta:   ' + both);
console.log('Sam schemat:       ' + list.filter((g) => g.doc.length && !g.brd.length).length);
console.log('Sama płyta:        ' + list.filter((g) => !g.doc.length && g.brd.length).length);
console.log('\nZapisałem index.json i README.md w folderze. Wgraj cały folder do repozytorium na GitHubie,');
console.log('a w programie dodaj je w Bibliotece → GitHub → Repozytoria.');
