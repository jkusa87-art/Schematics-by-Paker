/* Rozpoznanie układu po napisie z obudowy. Parametry są tylko z not i stron producentów (pole u); czego nota nie potwierdza, tego tu nie ma.
   Zwraca kilka możliwości z oceną pewności, bo krótkie oznaczenie pasuje do wielu układów. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./idchip.js')); else root.PakerChip = factory(root.PakerIdent);
})(typeof self !== 'undefined' ? self : this, function (ID) {
  'use strict';
  const A = 'https://www.aosmd.com/sites/default/files/res/datasheets/', A2 = 'https://www.aosmd.com/pdfs/datasheet/', P = 'https://www.aosmd.com/products/mosfets/', LOW = P + 'low-voltage-mosfets-12v-30v/', PCH = P + 'p-channel-mosfets-8v-60v/';
  const MAKERS = { aos: 'Alpha & Omega (AOS)', ti: 'Texas Instruments', richtek: 'Richtek', renesas: 'Renesas / Intersil', onsemi: 'onsemi', vishay: 'Vishay Siliconix', infineon: 'Infineon', mps: 'MPS', silergy: 'Silergy', upi: 'uPI Semiconductor', o2: 'O2Micro', maxim: 'Analog Devices / Maxim', ene: 'ENE', ite: 'ITE', nuvoton: 'Nuvoton', realtek: 'Realtek', winbond: 'Winbond', macronix: 'Macronix', giga: 'GigaDevice', st: 'STMicroelectronics', diodes: 'Diodes Inc.', nxp: 'NXP / Nexperia' };
  /* v – napięcie Uds, i – prąd przy 25 °C, r – [Ugs, najwyższa rezystancja w mΩ], g – dopuszczalne Ugs; tablice [Q1, Q2] przy dwóch tranzystorach; new – następca według producenta */
  const DB = [
    { p: 'AON6962', m: 'aos', k: 'dual', c: 'DFN5x6', u: '', old: 1 }, // nie ma noty producenta: tylko opis sprzedawców, dlatego bez parametrów
    { p: 'AON6406', m: 'aos', k: 'n', c: 'DFN5x6', v: 30, i: 170, r: [[10, 2.3], [4.5, 3.5]], u: A + 'AON6406.pdf' },
    { p: 'AON6410', m: 'aos', k: 'n', c: 'DFN5x6', v: 30, i: 24, r: [[10, 12], [4.5, 14]], u: 'https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/1152/AON6410.pdf' },
    { p: 'AON6426', m: 'aos', k: 'n', c: 'DFN5x6', v: 30, i: 65, r: [[10, 5.5]], u: 'https://aosmd.com/res/datasheets/AON6426.pdf' },
    { p: 'AONS30306', m: 'aos', k: 'n', c: 'DFN5x6', v: 30, i: 302, g: 20, r: [[10, 1.1], [4.5, 2.3]], u: A + 'AONS30306.pdf' },
    { p: 'AON6407', m: 'aos', k: 'p', c: 'DFN5x6', v: -30, i: -85, g: 25, r: [[10, 4.5], [6, 6]], u: A2 + 'AON6407.pdf' },
    { p: 'AON7406', m: 'aos', k: 'n', c: 'DFN3x3', v: 30, i: 25, g: 20, r: [[10, 17], [4.5, 23]], u: A + 'AON7406.pdf' },
    { p: 'AON7410', m: 'aos', k: 'n', c: 'DFN3x3', v: 30, i: 24, g: 20, r: [[10, 20], [4.5, 26]], u: A + 'AON7410.pdf' },
    { p: 'AON7408', m: 'aos', k: 'n', v: 30, i: 18, r: [[10, 20], [4.5, 32]], u: A2 + 'AON7408.pdf' },
    { p: 'AON7414', m: 'aos', k: 'n', v: 30, i: 20, r: [[10, 15], [4.5, 20]], u: A + 'AON7414.pdf' },
    { p: 'AON7407', m: 'aos', k: 'p', c: 'DFN3x3', v: -20, i: -40, g: 8, r: [[4.5, 9.5], [2.5, 12.5]], u: PCH + 'aon7407' },
    { p: 'AO4406A', m: 'aos', k: 'n', c: 'SO-8', v: 30, i: 13, r: [[10, 11.5], [4.5, 15.5]], u: 'https://aosmd.com/res/datasheets/AO4406A.pdf', new: 'AOSP36326C' },
    { p: 'AO4404B', m: 'aos', k: 'n', c: 'SO-8', v: 30, i: 8.5, g: 12, r: [[10, 24], [4.5, 30]], u: LOW + 'ao4404b' },
    { p: 'AO4468', m: 'aos', k: 'n', v: 30, i: 10.5, r: [[10, 17], [4.5, 23]], u: A2 + 'AO4468.pdf' },
    { p: 'AO4407A', m: 'aos', k: 'p', c: 'SO-8', v: -30, i: -12, g: 25, r: [[10, 13], [6, 17]], u: A + 'AO4407A.pdf' },
    { p: 'AO4407', m: 'aos', k: 'p', c: 'SO-8', v: -30, i: -12, g: 25, r: [[10, 14], [5, 30]], u: A2 + 'AO4407.pdf', new: 'AOSP21307' },
    { p: 'AO4435', m: 'aos', k: 'p', c: 'SO-8', v: -30, i: -10.5, g: 25, r: [[10, 18], [5, 36]], u: A + 'AO4435.pdf', new: 'AOSP21321' },
    { p: 'AO3400A', m: 'aos', k: 'n', c: 'SOT-23', mk: ['A09T'], v: 30, i: 5.7, g: 12, r: [[10, 26.5], [4.5, 32], [2.5, 48]], u: 'https://www.aosmd.com/res/datasheets/AO3400A.pdf' },
    { p: 'AO3401', m: 'aos', k: 'p', c: 'SOT-23', mk: [], v: -30, i: -4, g: 12, r: [[10, 50], [4.5, 60], [2.5, 85]], u: A2 + 'AO3401.pdf' },
    { p: 'AO3401A', m: 'aos', k: 'p', c: 'SOT-23', mk: ['A19T'], v: -30, i: -4, g: 12, r: [[10, 50], [4.5, 60], [2.5, 85]], u: A + 'AO3401A.pdf' },
    { p: 'AO3407', m: 'aos', k: 'p', c: 'SOT-23', mk: [], v: -30, i: -4.1, g: 20, r: [[10, 52], [4.5, 87]], u: A2 + 'AO3407.pdf' },
    { p: 'AO3407A', m: 'aos', k: 'p', c: 'SOT-23', mk: [], v: -30, i: -4.3, r: [[10, 48], [4.5, 78]], u: 'https://aosmd.com/res/datasheets/AO3407A.pdf' },
    { p: 'AON6994', m: 'aos', k: 'dual', c: 'DFN5x6D', v: 30, i: [50, 82], g: [20, 12], r: [[10, [5.2, 2.8]], [4.5, [8.6, 3.5]]], u: A + 'AON6994.pdf', new: 'AONY36354' },
    { p: 'AON6978', m: 'aos', k: 'dual', c: 'DFN5x6B', v: 30, i: [28, 36], g: [20, 12], r: [[10, [5.7, 3.8]], [4.5, [9.4, 4.9]]], u: A2 + 'AON6978.pdf' },
    { p: 'AON6932A', m: 'aos', k: 'dual', c: 'DFN5x6B', v: 30, i: [28, 42], r: [[10, [5, 2.5]], [4.5, [8.5, 3.2]]], u: A + 'AON6932A.pdf' },
    { p: 'AON6926', m: 'aos', k: 'dual', c: 'DFN5x6A', v: 30, i: [44, 50], r: [[10, [11, 8.5]], [4.5, [14, 12]]], u: A + 'AON6926.pdf' },
    { p: 'AON6924', m: 'aos', k: 'dual', c: 'DFN5x6A', v: 30, i: [60, 85], r: [[10, [5.2, 1.6]], [4.5, [7.8, 1.9]]], u: A + 'AON6924.pdf' },
    { p: 'AON7934', m: 'aos', k: 'dual', c: 'DFN3x3A', v: 30, i: [16, 18], r: [[10, [10.2, 7.7]], [4.5, [15.8, 11.6]]], u: 'https://aosmd.com/sites/default/files/res/datasheets/AON7934.pdf' },
    { p: 'AON7932', m: 'aos', k: 'dual', v: 30, i: [26, 35], r: [[10, [20, 12]], [4.5, [30, 15]]], u: 'https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/986/AON7932.pdf' },
    { p: 'AOE6936', m: 'aos', k: 'dual', c: 'DFN5x6E', v: 30, i: [55, 85], r: [[10, [5, 2]], [4.5, [8, 3]]], u: 'https://www.aosmd.com/res/datasheets/AOE6936.pdf' },
    { p: 'CSD17527Q5A', m: 'ti', k: 'n', c: 'SON 5x6', mk: ['CSD17527'], v: 30, r: [[10, 10.8]], u: 'https://www.ti.com/lit/gpn/csd17527q5a' },
    { p: 'CSD17308Q3', m: 'ti', k: 'n', c: 'SON 3.3x3.3', mk: ['CSD17308'], v: 30, u: 'https://www.ti.com/document-viewer/CSD17308Q3/datasheet' },
    { p: 'CSD87350Q5D', m: 'ti', k: 'block', c: 'SON 5x6', mk: ['CSD87350', '87350D'], v: 30, i: 40, u: 'https://www.ti.com/product/CSD87350Q5D' },
    { p: 'BQ24780S', m: 'ti', k: 'charger', c: 'WQFN-28 4x4', mk: ['BQ780S', 'BQ24780'], n: 28, x: '1–4 Li-ion, SMBus', u: 'https://www.ti.com/lit/gpn/bq24780s' },
    { p: 'BQ24735', m: 'ti', k: 'charger', c: 'VQFN-20 3.5x3.5', mk: ['BQ735'], n: 20, x: '1–4 Li-ion, SMBus, 4,5–24 V', u: 'https://www.ti.com/lit/gpn/BQ24735' },
  ];
  /* pełny numer na obudowie: po początku nazwy wiadomo, kto to zrobił i co to za rodzina (bez parametrów) */
  const FAM = [[/^AO(N|NS|NX|NY|E|SP|D)?\d{4,5}/, 'aos', 'mos'], [/^BQ2\d{3,4}/, 'ti', 'charger'], [/^TPS\d{4,6}/, 'ti', 'power'], [/^CSD\d{5}/, 'ti', 'mos'], [/^RT\d{4}/, 'richtek', 'power'], [/^ISL9[25]\d+/, 'renesas', ''], [/^ISL\d{4,5}/, 'renesas', 'power'], [/^NCP\d{4,6}/, 'onsemi', 'power'], [/^(NTMFS|NTTFS|NTD|FDM[SC])\w{3,}/, 'onsemi', 'mos'], [/^SI(R|S|A|Z)?\d{3,4}/, 'vishay', 'mos'], [/^(BSC|BSZ|IRF|IRFH)\d{3,4}/, 'infineon', 'mos'], [/^MP\d{4,5}/, 'mps', 'power'], [/^SY\d{4,5}/, 'silergy', 'power'], [/^UP\d{4}/, 'upi', 'power'], [/^OZ\d{3,4}/, 'o2', 'power'], [/^MAX\d{3,5}/, 'maxim', ''], [/^KB\d{4}/, 'ene', 'ec'], [/^IT8\d{3}/, 'ite', 'ec'], [/^NPC[EX]\d{3}/, 'nuvoton', 'ec'], [/^ALC\d{3,4}/, 'realtek', 'audio'], [/^RTL8\d{3}/, 'realtek', 'lan'], [/^(W?25Q)\d+/, 'winbond', 'flash'], [/^MX25\w\d+/, 'macronix', 'flash'], [/^GD25\w\d+/, 'giga', 'flash'], [/^STM32\w+/, 'st', 'mcu'], [/^AP\d{4}/, 'diodes', 'power'], [/^BU[KZ]\d{3,}/, 'nxp', 'mos']];
  const KIND = { n: 'Tranzystor MOSFET, kanał N', p: 'Tranzystor MOSFET, kanał P', dual: 'Dwa tranzystory MOSFET, kanał N (górny i dolny klucz przetwornicy)', block: 'Dwa tranzystory MOSFET, kanał N (górny i dolny klucz przetwornicy)', charger: 'Układ ładowania baterii', mos: 'Tranzystor MOSFET', power: 'Układ zasilania', ec: 'Kontroler klawiatury (KBC/EC)', audio: 'Kodek audio', lan: 'Układ sieci LAN', flash: 'Pamięć SPI (zwykle BIOS)', mcu: 'Mikrokontroler' };
  const clean = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9#+./\n -]/g, ''), key = (t) => t.replace(/[^A-Z0-9]/g, '');
  /* znaki, które odczyt ze zdjęcia najczęściej myli */
  const SAME = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6' }, blur = (t) => [...t].map((c) => SAME[c] || c).join('');
  /* najwyżej jeden znak inny, dodany albo zgubiony; tylko dla długich numerów, bo krótkie kody za bardzo się od siebie nie różnią */
  const slip = (a, b) => { if (a.length < 6 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };
  const marks = (e) => (e.mk ? [e.p, ...e.mk] : [e.p, e.p.replace(/^[A-Z]+/, '')]), pinsOf = (e) => e.n || (!e.c ? 0 : /^SOT-23$/.test(e.c) ? 3 : /^(SO-8|DFN|SON)/.test(e.c) ? 8 : 0);
  /* drugi wiersz AOS: F – fabryka, A – montaż, Y – rok, W – tydzień, L&T – partia (opis oznaczeń AOS) */
  const lot = (t) => { const m = /^([A-Z0-9])([A-Z0-9])(\d)([A-Z0-9])([A-Z0-9]{2})$/.exec(t.length === 6 ? t.slice(0, 2) + (SAME[t[2]] || t[2]) + t.slice(3) : t); return m && /[A-Z]/.test(t) ? { t, year: m[3], week: m[4], lot: m[5] } : null; };
  function guess(text, o = {}) {
    const tok = [...new Set(clean(text).split(/[\s]+/).map(key).filter((t) => t.length >= 3))].slice(0, 12), out = new Map(), logo = MAKERS[o.logo] ? o.logo : '', pins = +o.pins || 0, lots = [];
    const put = (c) => { if (pins && c.n && c.n !== pins) { c.s *= 0.35; c.why.push('pins'); } const w = out.get(c.p); if (!w || w.s < c.s) out.set(c.p, c); };
    for (const t of tok) {
      let found = false;
      for (const e of DB) {
        if (logo && logo !== e.m) continue; const l = marks(e), full = t.startsWith(key(e.p)) && t.length <= e.p.length + 5, near = !full && l.some((x) => x !== t && x.length > 3 && (blur(x) === blur(t) || (/^[A-Z]/.test(x) && slip(blur(x), blur(t))))), code = !full && l.includes(t); if (!full && !code && !near) continue;
        const own = /^[A-Z]/.test(t) || logo; let s = full ? 0.95 : code ? (logo ? 0.85 : /^\d+$/.test(t) ? 0.45 : 0.6) : own ? 0.55 : 0.3; put({ p: e.p, m: e.m, k: e.k, e, s, n: pinsOf(e), why: [full ? 'full' : near ? 'near' : logo ? 'logo' : 'code'], t }); found = true;
      }
      if (!found) { const f = FAM.find(([r, m]) => r.test(t) && (!logo || logo === m)); if (f && !DB.some((e) => t.startsWith(key(e.p)))) { put({ p: t, m: f[1], k: f[2], s: 0.6, n: 0, why: ['family'], t }); found = true; } }
      if (logo === 'aos') { const m = /^(\d{4}|\d{5})[A-Z]?$/.exec(t), pre = m && (m[1].length === 5 ? 'AONS' : { 6: 'AON', 7: 'AON', 4: 'AO' }[t[0]]); if (pre && !found) { put({ p: pre + t, m: 'aos', k: 'mos', s: 0.5, n: 8, why: ['rule'], t }); found = true; } const q = !found && lot(t); if (q) { lots.push(q); found = true; } }
      if (!found && ID && t.length >= 4 && !(logo && logo !== 'ti' && /^\d+$/.test(t) && logo === 'aos')) for (const h of ID.search(t).filter((x) => x[0].split(' ').some((w) => w.length > 3 && t.includes(key(w.toUpperCase())))).slice(0, 3)) put({ p: h[1], m: '', k: '', hint: h[2], tip: h[3], s: 0.3, n: 0, why: ['hint'], t });
    }
    const l = [...out.values()].sort((a, b) => b.s - a.s).slice(0, 6); return { list: l.map((c) => ({ ...c, level: c.s >= 0.8 ? 2 : c.s >= 0.45 ? 1 : 0, like: c.e ? similar(c.e) : [] })), lots };
  }
  const two = (x) => (Array.isArray(x) ? x : [x, x]), ge = (a, b) => two(a).every((x, i) => Math.abs(x) >= Math.abs(two(b)[i])), at = (e, v) => ((e.r || []).find((x) => x[0] === v) || [])[1];
  /* podobne z bazy: ten sam rodzaj i ta sama obudowa, nie gorsze napięcie, prąd, bramka i rezystancja; gdy którejś wartości brakuje w nocie, układu nie podajemy */
  const similar = (e) => (!e.c || !e.i || !e.r ? [] : DB.filter((x) => x !== e && !x.new && x.k === e.k && x.c === e.c && x.i && x.r && x.v && ge(x.v, e.v) && ge(x.i, e.i) && (e.g ? !!x.g && ge(x.g, e.g) : false) && at(e, 10) && at(x, 10) && ge(at(e, 10), at(x, 10)) && (!at(e, 4.5) || (at(x, 4.5) && ge(at(e, 4.5), at(x, 4.5))))).map((x) => x.p));
  return { guess, MAKERS, KIND, DB, lot, similar, pinsOf };
});
