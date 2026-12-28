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

  /* BVR3 ze współrzędnymi bezwzględnymi */
  check(await B.parse('g2.bvr', enc(bvr3.replace(/PIN_ORIGIN (\S+) (\S+)/g, '@').split('@').reduce((a, x, i) => { const q = PARTS.flatMap((p) => p[2])[i - 1]; return a + `PIN_ORIGIN ${q[0]} ${q[1]}` + x; }))));

  /* DES porównany z OpenSSL (3DES z trzema tymi samymi kluczami to zwykły DES) */
  const crypto = require('crypto'), dk = Buffer.from('0123456789abcdef', 'hex'), desEnc = (buf) => { const c = crypto.createCipheriv('des-ede3', Buffer.concat([dk, dk, dk]), null); c.setAutoPadding(false); const n = buf.length & ~7; return Buffer.concat([c.update(buf.subarray(0, n)), c.final(), buf.subarray(n)]); };
  const plain = crypto.createHash('sha512').update('x').digest(); assert.deepStrictEqual(Buffer.from(B._.des(new Uint8Array(desEnc(plain)), new Uint8Array(dk))), plain);
  const LE = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeInt32LE(x | 0, i * 4)); return b; }, cat = Buffer.concat, ps = (t) => cat([Buffer.from([t.length]), Buffer.from(t)]), ls = (t) => cat([LE(t.length), Buffer.from(t)]);
  /* XZZ: góra po lewej, dół narysowany w odbiciu po prawej (przerwa 20 mil) */
  const M = 1e4, mirrored = (x) => 1000 + 20 + (1000 - x), blk = (t, d) => cat([Buffer.from([t]), LE(d.length), d]), xnets = ['+3VALW', 'EC_ON', 'GND', 'NC'];
  const xpart = ([n, sd, pins]) => { const body = cat([LE(1, 0, 0, 0), Buffer.from([1, 0]), ls('GRP'), Buffer.from([6]), LE(30 + n.length), Buffer.alloc(26), ls(n), ...pins.map((q, i) => blk(9, cat([LE(0, (sd === 'B' ? mirrored(q[0]) : q[0]) * M, q[1] * M, 0, 0), ls(String(i + 1)), LE(16 * M, 16 * M), Buffer.alloc(24), LE(xnets.indexOf(q[2]) + 1, 0, 0)]))), blk(6, cat([LE(17), Buffer.alloc(22), ls('22uF')]))]); let d = cat([LE(body.length), body]); d = cat([d, Buffer.alloc((8 - d.length % 8) % 8)]); return blk(7, desEnc(d)); };
  const loop = (f) => OUT.map((p, i) => { const q = OUT[(i + 1) % 4]; return blk(5, LE(28, f(p[0]) * M, p[1] * M, f(q[0]) * M, q[1] * M, M, 0)); });
  const mainB = cat([...loop((x) => x), ...loop(mirrored), ...PARTS.map(xpart), blk(9, cat([LE(1, mirrored(300) * M, 400 * M, 0, 0), ls('TP1'), Buffer.alloc(32), LE(2)]))]), netB = cat(xnets.map((n, i) => cat([LE(n.length + 8, i + 1), Buffer.from(n)])));
  const xh = Buffer.alloc(0x40); xh.write('XZZPCB V1.0'); xh.writeInt32LE(0x20, 0x20); xh.writeInt32LE(0x20 + 4 + mainB.length, 0x24); xh.writeInt32LE(0x20 + 4 + mainB.length + 4, 0x28); const xf = new Uint8Array(cat([xh, LE(mainB.length), mainB, LE(0), LE(netB.length), netB]));
  const xk = B.parseDesKey('0x0123456789ABCDEF'), xz = await B.parse('n.pcb', xf, { xzzKey: xk }); check(xz, { nail: 'EC_ON' }); assert.strictEqual(xz.partMap.get('R1').info, '22uF');
  await assert.rejects(B.parse('n.pcb', xf), (x) => x.code === 'xzzkey'); await assert.rejects(B.parse('n.pcb', xf, { xzzKey: B.parseDesKey('1111111111111111') }), (x) => x.code === 'xzzbad');

  /* TVW: dwie warstwy miedzi, wiercenie i obrys */
  const all = PARTS.flatMap(([, sd, pins]) => pins.map((q) => [sd, ...q])), hd = (t, name, type) => cat([LE(0, t, 2, 1), ps(name), ps(name), ps('x.cad'), LE(type, 0, 0)]);
  const copper = (sd, name, type) => { const pads = all.filter((q) => q[0] === sd); return cat([hd(3, name, type), LE(11), LE(1, 1800, 1600, 1, 0, 0), LE(1, 0, 1), LE(pads.length, 2), ...pads.map((q) => cat([LE(xnets.indexOf(q[3]), 10, q[1] * 100, q[2] * 100), Buffer.from([1, 1, 0, 0]), LE(0, 0, 0, 0), Buffer.from([0, 0])])), LE(0), LE(0), LE(0), LE(0, 0), LE(7), LE(0), LE(0, 4), LE(0, 0), LE(0, 0), LE(0, 0)]); };
  const drill = (name, type, recs) => cat([hd(1, name, type), LE(0, 0, 2), Buffer.alloc(29), Buffer.from([0]), LE(recs.length, 0, 0, 0, 0, 0), ...recs]);
  const tpart = ([n, sd, pins]) => cat([ps(n), LE(0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0), Buffer.from([0]), ps('100K'), ps(''), ps(''), ps('CHIP'), LE(pins.length, sd === 'T' ? 1 : 2, 0), ...pins.map((q, i) => cat([LE(i * 8, 0, i + 1), ps(String(i + 1)), LE(0)]))]);
  const tvw = (pw) => new Uint8Array(cat([ps('O43'), LE(1), ps('cust'), ps(pw), ps('date'), ps(''), ps(''), ps(''), LE(0, 0, 0, 4), copper('T', 'TOP', 1), copper('B', 'BOTTOM', 2), drill('DRILL', 11, [cat([Buffer.from([8]), LE(1, 1, 30000, 40000)])]), drill('ROUL', 12, OUT.map((p, i) => { const q = OUT[(i + 1) % 4]; return cat([Buffer.from([10]), LE(-1, 1, p[0] * 100, p[1] * 100, q[0] * 100, q[1] * 100, 0)]); })), LE(0, 0, 0, 0), LE(4, 4), ...xnets.map(ps), LE(0, 0, 4), ps('ProbeDB#'), Buffer.alloc(700, 7), LE(2, 0), ...PARTS.map(tpart), LE(3, 0)]));
  const tv = await B.parse('o.tvw', tvw('')); check(tv); assert.strictEqual(tv.nets.get('EC_ON').nails.length, 1); near(tv.partMap.get('U1').pins[0].r, 8); assert.ok(tv.partMap.get('R1').info.includes('100K'));
  await assert.rejects(B.parse('o.tvw', tvw('sekret')), (x) => x.code === 'password');

  /* ZIP: wpis spakowany i bez kompresji */
  const zent = [['a/płyta.brd', Buffer.from(brd()), 8], ['a/opis.txt', Buffer.from('x'), 0]], loc = [], cen = []; let off = 0;
  for (const [n, d, m] of zent) { const nb = Buffer.from(n), c = m ? zlib.deflateRawSync(d) : d, h = Buffer.alloc(30), k = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt16LE(nb.length, 26); k.writeUInt32LE(0x02014b50); k.writeUInt16LE(m, 10); k.writeUInt32LE(c.length, 20); k.writeUInt32LE(d.length, 24); k.writeUInt16LE(nb.length, 28); k.writeUInt32LE(off, 42); loc.push(h, nb, c); cen.push(k, nb); off += 30 + nb.length + c.length; }
  const cb = cat(cen), eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50); eo.writeUInt16LE(2, 10); eo.writeUInt32LE(off, 16); const un = await B.unzip(new Uint8Array(cat([...loc, cb, eo]))); assert.deepStrictEqual(un.map((x) => x.name), ['płyta.brd', 'opis.txt']); check(await B.parse(un[0].name, await un[0].bytes()), { nail: 'EC_ON' });

  /* pliki obce i uszkodzone nie wywracają programu */
  for (const [n, d, code] of [['x.brd', enc('byle co'), 'unknown'], ['x.pcb', enc('XZZPCB....................'), 'xzzkey'], ['x.tvw', enc('O'), 'broken'], ['x.cst', enc('zz'), 'broken'], ['x.brd', enc('str_length:\nvar_data:\n0 0 0 0\n'), 'empty']]) await assert.rejects(B.parse(n, d), (x) => x.code === code, n + ' ' + code);
  assert.strictEqual(B.detect('s.pdf', enc('%PDF-1.7')), 'pdf'); assert.strictEqual(B.detect('s.brd', enc('PK\x03\x04')), 'zip');

  const s = await B.parse('sample-board.brd', new Uint8Array(fs.readFileSync(path.join(__dirname, '../shared/sample-board.brd')))); assert.ok(s.parts.length === 79 && s.partMap.get('U1').pins.length === 440);

  /* prawdziwa płyta zapisana niezależnym eksporterem (Glasgow, 0BSD) */
  const gl = await B.parse('glasgow.brd', new Uint8Array(fs.readFileSync(path.join(__dirname, 'fixtures/glasgow.brd')))); assert.strictEqual(gl.pins.length, 1130); assert.ok(gl.nets.size > 100 && gl.parts.every((p) => p.pins.length));

  /* tłumaczenia: komplet, bez pustych, z tymi samymi zmiennymi */
  const vars = (t) => (t.match(/\{\w+\}/g) || []).sort().join(), src = fs.readFileSync(path.join(__dirname, '../shared/app.js'), 'utf8');
  for (const m of src.matchAll(/T\('((?:[^'\\]|\\.)*)'/g)) assert.ok(I.D[m[1]], 'brak tłumaczenia: ' + m[1]);
  for (const [k, v] of Object.entries(I.D)) { assert.strictEqual(v.length, I.CODES.length, k); for (const t of v) { assert.ok(t.trim(), k); assert.strictEqual(vars(t), vars(k), k + ' → ' + t); } }
  /* pomocnik naprawy */
  const R = require('../shared/repair.js'); for (const s of R.S) { const two = (p) => assert.ok(Array.isArray(p) && p.length === 2 && p.every((x) => x.trim()), s.id); two(s.t); two(s.end); for (const x of s.s) { two(x[0]); two(x[1]); two(x[2]); for (const n of x[3]) assert.ok(R.N[n], n); } }
  for (const [n, v, st] of [['+3VALW', 3.3, 's5'], ['+3VS', 3.3, 's0'], ['+3V_S5', 3.3, 's5'], ['+1.35V', 1.35, 's3'], ['+1_2VDIMM', 1.2, 's3'], ['P5.0V_ALW', 5, 's5'], ['+3.3V_RUN', 3.3, 's0'], ['B+', undefined, 'main']]) { const o = R.explain(n); assert.strictEqual(o.v, v, n); assert.strictEqual(o.s, st, n); }
  assert.strictEqual(R.explain('GND'), null); assert.strictEqual(R.explain('1U_0402_6.3V6K'), null); assert.strictEqual(R.calc.smd('4702'), 47000); assert.strictEqual(R.calc.smd('01C'), 10000); assert.strictEqual(Math.round(R.calc.ldo('3,3', '150', '10').min), 22); assert.strictEqual(R.calc.caps(900), 3);
  const im = new Uint8Array(8 << 20).fill(255), dv = new DataView(im.buffer), KEYW = 'BCDFG-HJKMP-QRTVW-XY234-6789B'; dv.setUint32(16, 0x0ff0a55a, true); dv.setUint32(20, 0x00040003, true); dv.setUint32(64, 0, true); dv.setUint32(68, 0x07ff0200, true); dv.setUint32(76, 0x00020001, true); im.set([0, 27, 33, 1, 2, 3], 4096); im.set(Buffer.from(KEYW), 0x300038); im.set(Buffer.from('_FVH'), 0x400028);
  const bi = R.bios(im); assert.deepStrictEqual(bi.keys, [KEYW]); assert.strictEqual(bi.mac, '00:1B:21:01:02:03'); assert.strictEqual(bi.fv, 1); assert.ok(bi.pow2); assert.deepStrictEqual(bi.regions.map((g) => g.n), ['Descriptor', 'BIOS', 'GbE']); assert.strictEqual(R.bios(new Uint8Array(65536).fill(255)).blank, 'FF');
  const i2 = im.slice(); i2[9] = 1; assert.deepStrictEqual(R.diff(im, i2), { n: 1, first: 9 }); assert.strictEqual(R.bios(new TextEncoder().encode('123456789')).crc, 'CBF43926');
  assert.ok(fs.existsSync(path.join(__dirname, '../tools/build-index.js')));
  { const a = new Uint8Array(16 << 20); const dv = new DataView(a.buffer); dv.setUint32(16, 0x0ff0a55a, true); dv.setUint32(20, 0x00040003, true); dv.setUint32(64, 0, true); dv.setUint32(68, 0x07ff0200, true); dv.setUint32(72, 0x0fff0800, true); const b = a.slice(); b[0x900000] = 0x5a; b[0x300000] = 0x33; const m = R.regionMap(a); assert.deepStrictEqual(m.map((r) => r.n), ['Descriptor', 'BIOS', 'ME']); const z = R.assemble(a, b, { ME: 'b' }); assert.strictEqual(z[0x900000], 0x5a); assert.strictEqual(z[0x300000], 0); assert.strictEqual(R.assemble(a, new Uint8Array(8 << 20), {}), null); const cut = a.slice(0, 8 << 20); assert.strictEqual(R.assemble(cut, cut.slice(), {}), null); }
  const ID = require('../shared/idchip.js'); const mk = (nets) => ({ pins: nets.map((net, i) => ({ num: i + 1, net })) });
  assert.strictEqual(ID.role(mk(['B+', 'BATT', 'ACN', 'ACP', 'BQSRN', 'BQSRP', 'ACDRV', 'VIN', 'CSOUT', 'ACIN']), {}).id, 'charger');
  assert.strictEqual(ID.role(mk(['+3VALW', '+5VALW', 'EN1', 'EN2', 'VREG3', 'VREG5', 'LX1', 'LX2']), {}).id, 'main35');
  assert.ok(ID.role(mk(['GND', 'GND']), {}) === null || ID.role(mk(['GND', 'GND']), {}).id === 'ldo'); assert.strictEqual(ID.search('bq24780')[0][1], 'TI bq24780S'); assert.ok(ID.search('8205').length >= 1);
  const kat = JSON.parse(fs.readFileSync(path.join(__dirname, '../shared/catalog.json'), 'utf8')); for (const c of kat) { assert.ok(/^[0-9a-f]{40}$/.test(c.ref) && c.license && c.files.length); }

  /* rozpoznanie układu po napisie: kilka możliwości, kod partii osobno, parametry tylko ze źródłem */
  const C = require('../shared/chipdb.js'), G = (t, o) => C.guess(t, o); { const g = G('6962\nGA0T15', { logo: 'aos' }); assert.strictEqual(g.list[0].p, 'AON6962'); assert.strictEqual(g.list[0].level, 2); assert.strictEqual(g.list.length, 1); assert.deepStrictEqual(g.lots, [{ t: 'GA0T15', year: '0', week: 'T', lot: '15' }]); assert.ok(!g.list[0].e.i && !g.list[0].e.r && !g.list[0].e.v); }
  assert.strictEqual(G('6962').list[0].level, 1); assert.strictEqual(G('6962', { logo: 'ti' }).list.filter((x) => x.p === 'AON6962').length, 0); assert.strictEqual(G('G962', { logo: 'aos' }).list[0].why[0], 'near'); assert.strictEqual(G('A09T').list[0].p, 'AO3400A'); assert.strictEqual(G('AO4435').list[0].like[0], 'AO4407A'); assert.deepStrictEqual(G('6999', { logo: 'aos' }).list.map((x) => [x.p, x.why[0], x.e]), [['AON6999', 'rule', undefined]]); assert.strictEqual(G('RT8205LZQW').list[0].m, 'richtek'); assert.ok(G('AO4435', { pins: 3 }).list[0].level < 2); assert.strictEqual(G('8205A').list[0].level, 0); assert.deepStrictEqual([G('BBQ24780S\nTI5S8KY').list[0].p, G('BBQ24780S').list[0].level], ['BQ24780S', 1]); assert.notStrictEqual((G('7411', { logo: 'aos' }).list[0] || {}).p, 'AON7410'); assert.deepStrictEqual(G('').list, []);
  for (const e of C.DB) { assert.ok(C.MAKERS[e.m] && C.KIND[e.k], e.p); if (e.v || e.i || e.r || e.x) assert.ok(/^https:\/\/(www\.)?(aosmd\.com|ti\.com|mm\.digikey\.com)\//.test(e.u), e.p + ': parametry bez źródła'); for (const x of C.similar(e)) assert.strictEqual(C.DB.find((y) => y.p === x).k, e.k); }
  for (const k of Object.values(C.KIND)) assert.ok(I.D[k], k); { const p = fs.readFileSync(path.join(__dirname, '../shared/photochip.js'), 'utf8'); for (const m of p.matchAll(/T\('((?:[^'\\]|\\.)*)'/g)) assert.ok(I.D[m[1]], 'brak tłumaczenia: ' + m[1]); for (const m of p.matchAll(/add\('([^']+)'/g)) assert.ok(I.D[m[1]], m[1]); const w = /const WHY = (\{[^}]+\}), LEVEL = (\[[^\]]+\])/.exec(p); for (const t of [...Object.values(eval('(' + w[1] + ')')), ...eval(w[2]), 'Nota katalogowa', 'Szukaj datasheetu w internecie']) assert.ok(I.D[t], t); }

  console.log('Wszystkie testy przeszły.');
})().catch((e) => { console.error(e); process.exit(1); });
