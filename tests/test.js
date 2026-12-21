/* Każdy format: plik zbudowany z tej samej małej płytki musi dać te same elementy, nóżki i sieci. */
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const B = require('../shared/board.js'), I = require('../shared/i18n.js');
const enc = (s) => new Uint8Array(Buffer.from(s, 'latin1')), near = (a, b, e = 1.01) => assert.ok(Math.abs(a - b) <= e, a + ' != ' + b);
/* R1 na górze (100,200)-(140,200), U1 na dole: 4 nóżki */
const PARTS = [['R1', 'T', [[100, 200, '+3VALW'], [140, 200, 'EC_ON']]], ['U1', 'B', [[500, 500, 'EC_ON'], [550, 500, 'GND'], [550, 600, 'NC'], [500, 600, '+3VALW']]]];
const OUT = [[0, 0], [1000, 0], [1000, 800], [0, 800]], H = 800;
function check(b, o = {}) {
  assert.deepStrictEqual(b.parts.map((p) => p.name).sort(), ['R1', 'U1']);
  const r = b.partMap.get('R1'), u = b.partMap.get('U1');
  assert.strictEqual(r.side, B.TOP); assert.strictEqual(u.side, B.BOTTOM); assert.strictEqual(r.pins.length, 2); assert.strictEqual(u.pins.length, 4);
  near(r.pins[0].x, 100); near(r.pins[0].y, 200); near(r.pins[1].x, 140); near(u.pins[0].x, 500); near(u.pins[0].y, 500); near(u.pins[2].x, 550); near(u.pins[2].y, 600);
  assert.strictEqual(b.nets.get('EC_ON').pins.length, 2); assert.strictEqual(b.nets.get('+3VALW').pins.length, 2); assert.ok(b.nets.get('GND').gnd); assert.ok(!b.nets.has('NC'));
  if (o.outline !== false) { near(b.bb.x0, 0); near(b.bb.x1, 1000); near(b.bb.y1, 800); assert.ok(!b.notes.includes('outline')); }
  if (o.nail) { const n = b.nets.get(o.nail).nails[0]; near(n.x, 300); near(n.y, 400); assert.strictEqual(n.side, B.BOTTOM); }
  assert.ok(u.pins[0].r > 2 && u.pins[0].r < 25); assert.strictEqual(u.pins[3].num, '4');
}
const brd = () => ['str_length: ', '9', 'var_data:', '5 2 6 1', 'Format:', ...OUT.concat([OUT[0]]).map((p) => p.join(' ')), 'Parts:', 'R1 5 2', 'U1 10 6', 'Pins:', ...PARTS.flatMap((p, i) => p[2].map((q) => `${q[0]} ${q[1]} -99 ${i + 1} ${q[2]}`)), 'Nails:', '1 300 400 2 EC_ON', ''].join('\r\n');
const inch = (v) => (v / 1000).toFixed(4);
const ascPins = () => [...Array(8).fill('nagłówek x'), ...PARTS.flatMap(([n, s, ps]) => [`Part ${n} (${s})`, ...ps.map((q, i) => `${i + 1} ${i + 1} ${inch(q[0])} ${inch(q[1])} 1 ${q[2]} 0`)])];
const ascFmt = () => [...Array(8).fill('nagłówek'), ...OUT.map((p) => p.map(inch).join(' '))], ascNail = () => [...Array(7).fill('nagłówek'), `$1 ${inch(300)} ${inch(400)} 1 A1 (B) #5 EC_ON`];

(async () => {
  check(await B.parse('a.brd', enc(brd())), { nail: 'EC_ON' });
  /* zakodowany BRD: odwrotność dekodera */
  const inv = new Uint8Array(256); for (let c = 0; c < 256; c++) inv[~((c >> 6) | (c << 2)) & 255] = c;
  const e = enc(brd()).map((c) => (c === 13 || c === 10 ? c : inv[c])); assert.deepStrictEqual([...e.slice(0, 4)], [0x23, 0xe2, 0x63, 0x28], 'nagłówek zakodowanego pliku'); check(await B.parse('b.brd', e), { nail: 'EC_ON' });
  /* odmiana Lenovo: sieć z punktu pomiarowego */
  const le = await B.parse('l.brd', enc(brd().replace('140 200 -99 1 EC_ON', '140 200 1 1 '))); assert.strictEqual(le.partMap.get('R1').pins[1].net, 'EC_ON');

  const nets = ['+3VALW', 'EC_ON', 'GND', 'NC'];
  const brd2 = [`BRDOUT: 4 1000 ${H}`, ...OUT.map((p) => p.join(' ')), '', 'NETS: 4', ...nets.map((n, i) => i + 1 + ' ' + n), '', 'PARTS: 2', 'R1 90 190 150 210 0 1', `U1 490 ${H - 490} 560 ${H - 610} 2 2`, '', 'PINS: 6', ...PARTS.flatMap(([, s, ps]) => ps.map((q) => `${q[0]} ${s === 'T' ? q[1] : H - q[1]} ${nets.indexOf(q[2]) + 1} ${s === 'T' ? 1 : 2}`)), '', 'NAILS: 1', `1 300 ${H - 400} 2 2`].join('\n');
  check(await B.parse('c.brd', enc(brd2)), { nail: 'EC_ON' });

  const bdv = ['<<format.asc>>', ...ascFmt(), '<<pins.asc>>', ...ascPins(), '<<nails.asc>>', ...ascNail()].join('\r\n').replace(/ł|ó/g, 'l');
  check(await B.parse('d.bdv', enc(bdv)), { nail: 'EC_ON' });
  /* kodowanie BDV jest inwolucją: x -> klucz - x */
  const coded = B._.decodeBdv(enc(bdv)); assert.notDeepStrictEqual([...coded.slice(0, 9)], [...enc(bdv).slice(0, 9)]);
  assert.ok(Buffer.from(coded).toString('latin1').startsWith('dd:1.3?,r?-=bb'), 'znany początek zakodowanego BDV'); check(await B.parse('e.bdv', coded), { nail: 'EC_ON' });
  const nl = (a) => enc(a.join('\r\n').replace(/ł|ó/g, 'l'));
  check(B.parseAscSet({ 'format.asc': nl(ascFmt()), 'pins.asc': nl(ascPins()), 'nails.asc': nl(ascNail()) }), { nail: 'EC_ON' });
  assert.throws(() => B.parseAscSet({ 'format.asc': nl(ascFmt()) }), (x) => x.code === 'asc');

  const bvr1 = ['BVRAW_FORMAT_1', '<<Layout>>', 'x y', ...OUT.map((p) => p.map(inch).join(', ')), '<<Pin>>', 'naglowek', ...PARTS.flatMap(([n, s, ps]) => ps.map((q, i) => [n, `(${s})`, i + 1, i + 1, inch(q[0]), inch(q[1]), 1, q[2]].join('\t'))), '<<Nail>>', 'naglowek', ['$1', inch(300), inch(400), 1, 'A1', '(B)', '#5', 'EC_ON'].join('\t')].join('\r\n');
  check(await B.parse('f.bvr', enc(bvr1)), { nail: 'EC_ON' });
  const bvr3 = ['BVRAW_FORMAT_3', ...PARTS.flatMap(([n, s, ps]) => [`PART_NAME ${n}`, `PART_SIDE ${s}`, `PART_ORIGIN ${ps[0][0]} ${ps[0][1]}`, 'PART_MOUNT SMD', '', ...ps.flatMap((q, i) => [`PIN_ID ${n}-${i}`, `PIN_NUMBER ${i + 1}`, `PIN_NAME ${i + 1}`, `PIN_SIDE ${s}`, `PIN_ORIGIN ${q[0] - ps[0][0]} ${q[1] - ps[0][1]}`, 'PIN_RADIUS 9', `PIN_NET ${q[2]}`, 'PIN_TYPE 1', 'PIN_END', '']), 'PART_END', '']), 'OUTLINE_POINTS ' + OUT.flat().join(' ')].join('\n');
  check(await B.parse('g.bvr', enc(bvr3)));

  /* GenCAD: jednostki w calach, U1 obrócony o 90° */
  const gc = ['$HEADER', 'GENCAD 1.4', 'UNITS INCH', '$ENDHEADER', '$BOARD', 'LINE 0 0 1 0', 'LINE 1 0 1 .8', 'LINE 1 .8 0 .8', 'LINE 0 .8 0 0', '$ENDBOARD', '$PADSTACKS', 'PADSTACK s 0', 'PAD p TOP 0 0', 'PADSTACK "t h" .03', '$ENDPADSTACKS', '$SHAPES', 'SHAPE R0402', 'PIN 1 s 0 0 TOP 0 0', 'PIN 2 s .04 0 TOP 0 0', 'SHAPE "SO 4"', 'PIN 1 b 0 0 TOP 0 0', 'PIN 2 b 0 -.05 TOP 0 0', 'PIN 3 b .1 -.05 TOP 0 0', 'PIN 4 b .1 0 TOP 0 0', '$ENDSHAPES', '$COMPONENTS', 'COMPONENT R1', 'DEVICE RES10K', 'PLACE .1 .2', 'LAYER TOP', 'ROTATION 0', 'SHAPE R0402 0 0', 'COMPONENT "U1"', 'DEVICE IC', 'PLACE .5 .5', 'LAYER BOTTOM', 'ROTATION 90', 'SHAPE "SO 4" 0 0', '$ENDCOMPONENTS', '$SIGNALS', 'SIGNAL +3VALW', 'NODE R1 1', 'NODE U1 4', 'SIGNAL EC_ON', 'NODE R1 2', 'NODE U1 1', 'SIGNAL GND', 'NODE U1 2', '$ENDSIGNALS', '$ROUTES', 'ROUTE EC_ON', 'VIA v .3 .4 ALL -1 x', '$ENDROUTES'].join('\r\n');
  const g = await B.parse('h.cad', enc(gc)); check(g); assert.ok(g.partMap.get('R1').info.startsWith('RES10K')); assert.strictEqual(g.nets.get('EC_ON').nails.length, 1);

  const fab = ['###Panel Added', ...PARTS.map(([n, s]) => `COMP ${n} PN 1 1 0 0 ${s === 'T' ? 1 : 2} 0`), ...PARTS.flatMap(([n, , ps]) => ps.map((q, i) => `C_PIN ${n}-${i + 1} ${inch(q[0])} ${inch(q[1])} 0 0 0 x /${q[2]}`)), 'NET /EC_ON', 'N_VIA 0.3 0.4 x 1 0'].join('\n');
  check(await B.parse('i.cad', enc(fab)), { outline: false });

  const w = []; const i16 = (v) => w.push(v & 255, (v >> 8) & 255), str = (s) => { w.push(s.length); w.push(...Buffer.from(s)); }, zero = (n) => { for (let i = 0; i < n; i++) w.push(0); }, sec = (n, name) => { i16(n); w.push(255, 255, 0, 0); i16(name.length); w.push(...Buffer.from(name)); };
  sec(2, 'CDevice'); PARTS.forEach(([n, s], i) => { str(n); zero(4); w.push(s === 'T' ? 12 : 1); zero(i === 1 ? 4 : 6); }); i16(4); nets.forEach(str); sec(6, 'CPad'); PARTS.forEach(([, , ps], i) => ps.forEach((q) => { i16(i); i16(0); i16(nets.indexOf(q[2])); i16(q[0]); i16(q[1]); i16(0); zero(4); }));
  check(await B.parse('j.cst', Uint8Array.from(w)), { outline: false });

  /* FZ: jawny i zaszyfrowany losowym kluczem testowym */
  const main = ['A!REFDES!COMP_INSERTION_CODE!SYM_NAME!SYM_MIRROR!SYM_ROTATE!', ...PARTS.map(([n, s]) => `S!${n}!1!X!${s === 'T' ? 'NO' : 'YES'}!0!`), 'A!NET_NAME!REFDES!PIN_NUMBER!PIN_NAME!PIN_X!PIN_Y!TEST_POINT!RADIUS!', ...PARTS.flatMap(([n, , ps]) => ps.map((q, i) => `S!${q[2]}!${n}!${i + 1}!!${q[0]},0!${q[1]}.0!!9!`)), 'A!TESTVIA!NET_NAME!REFDES!PIN_NUMBER!PIN_NAME!VIA_X!VIA_Y!TEST_POINT!RADIUS!', 'S!Y!EC_ON!R1!1!!300.0!400.0!B!6!'].join('\r\n');
  const z1 = zlib.deflateSync(Buffer.from(main)), z2 = zlib.deflateSync(Buffer.from('plyta\r\nPARTNUMBER\tDESCRIPTION\tQTY\tLOCATION\r\n10G\tMLCC 10K\t1\tR1\t\r\n')), u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
  const fz = new Uint8Array(Buffer.concat([u32(main.length), z1, u32(9), z2, u32(z2.length + 8)])), f1 = await B.parse('k.fz', fz); check(f1, { outline: false, nail: 'EC_ON' }); assert.strictEqual(f1.partMap.get('R1').info, 'MLCC 10K');
  const key = Array.from({ length: 44 }, (_, i) => (Math.imul(i + 1, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0')), K = B.parseKey(key.map((k) => '0x' + k).join(', ')); assert.strictEqual(K.length, 44); assert.strictEqual(B.parseKey('abc'), null);
  /* szyfr działa w trybie sprzężenia zwrotnego z szyfrogramu: szyfrujemy bajt po bajcie własnym dekoderem */
  const small = fz, ct = new Uint8Array(small.length); for (let i = 0; i < small.length; i++) { const ks = B._.rc6(ct.slice(0, i + 1), K)[i]; ct[i] = small[i] ^ ks; }
  check(await B.parse('m.fz', ct, { fzKey: K }), { outline: false, nail: 'EC_ON' });
  await assert.rejects(B.parse('m.fz', ct), (x) => x.code === 'fzkey'); await assert.rejects(B.parse('m.fz', ct, { fzKey: K.map((v) => v ^ 1) }), (x) => x.code === 'fzbad');

  /* pliki obce i uszkodzone nie wywracają programu */
  for (const [n, d, code] of [['x.brd', enc('byle co'), 'unknown'], ['x.pcb', enc('XZZPCB....................'), 'unsupported'], ['x.tvw', enc('O'), 'unsupported'], ['x.cst', enc('zz'), 'broken'], ['x.brd', enc('str_length:\nvar_data:\n0 0 0 0\n'), 'empty']]) await assert.rejects(B.parse(n, d), (x) => x.code === code, n + ' ' + code);
  assert.strictEqual(B.detect('s.pdf', enc('%PDF-1.7')), 'pdf'); assert.strictEqual(B.detect('s.brd', enc('PK\x03\x04')), 'archive');

  const s = await B.parse('sample-board.brd', new Uint8Array(fs.readFileSync(path.join(__dirname, '../shared/sample-board.brd')))); assert.ok(s.parts.length === 79 && s.partMap.get('U1').pins.length === 440);

  /* tłumaczenia: komplet, bez pustych, z tymi samymi zmiennymi */
  const vars = (t) => (t.match(/\{\w+\}/g) || []).sort().join(), src = fs.readFileSync(path.join(__dirname, '../shared/app.js'), 'utf8');
  for (const m of src.matchAll(/T\('((?:[^'\\]|\\.)*)'/g)) assert.ok(I.D[m[1]], 'brak tłumaczenia: ' + m[1]);
  for (const [k, v] of Object.entries(I.D)) { assert.strictEqual(v.length, I.CODES.length, k); for (const t of v) { assert.ok(t.trim(), k); assert.strictEqual(vars(t), vars(k), k + ' → ' + t); } }
  console.log('Wszystkie testy przeszły.');
})().catch((e) => { console.error(e); process.exit(1); });
