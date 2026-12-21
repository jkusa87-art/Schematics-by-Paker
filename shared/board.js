/* Schematics by Paker — odczyt plików boardview (płyty laptopów). GPL-3.0, (C) 2026 jkusa87-art
   Opis formatów BRD, BDV, BVR, ASC, CST, FZ i GenCAD na podstawie OpenBoardView
   (MIT, (C) 2016 Chloridite and OpenBoardView contributors) – zob. THIRD-PARTY-NOTICES.txt.
   Wspólna jednostka: mil (1/1000 cala), oś Y w górę, widok od strony górnej. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PakerBoard = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BOTH = 0, TOP = 1, BOTTOM = 2;
  class BoardError extends Error { constructor(code, info) { super(code); this.code = code; this.info = info || {}; } }

  /* ---------- pomocnicze ---------- */
  /* pliki z Chin bywają w GBK, reszta w ASCII/UTF-8; znaki spoza UTF-8 nie mogą przerwać odczytu */
  function text(bytes) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { try { return new TextDecoder('gb18030').decode(bytes); } catch (e2) { return new TextDecoder('latin1').decode(bytes); } }
  }
  const latin = (b, a, z) => { let s = ''; for (let i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; };
  const linesOf = (s) => s.split(/\r\n|\n\r|\n|\r/);
  const words = (l) => { const t = l.trim(); return t ? t.split(/\s+/) : []; };
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const int = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
  const sideT = (s) => (/^\(?T/i.test(s || '') ? TOP : BOTTOM);
  const newBoard = (format) => ({ format, outline: [], parts: [], pins: [], nails: [], notes: [] });
  const newPart = (name, side, extra) => Object.assign({ name: name || '?', side, tht: false, pins: [], info: '' }, extra);
  function addPin(b, part, p) {
    const pin = Object.assign({ x: 0, y: 0, net: '', num: '', name: '', r: 0, side: part ? part.side : BOTH, part: part || null }, p);
    if (part) { if (!pin.num) pin.num = String(part.pins.length + 1); part.pins.push(pin); }
    b.pins.push(pin); return pin;
  }
  /* punkty obrysu po kolei -> odcinki (z domknięciem) */
  function ring(b, pts) {
    for (let i = 1; i < pts.length; i++) b.outline.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
    const a = pts[0], z = pts[pts.length - 1];
    if (pts.length > 2 && (a[0] !== z[0] || a[1] !== z[1])) b.outline.push([z[0], z[1], a[0], a[1]]);
  }
  function arc(b, x1, y1, x2, y2, cx, cy) {
    const r = Math.hypot(x1 - cx, y1 - cy), a0 = Math.atan2(y1 - cy, x1 - cx); let a1 = Math.atan2(y2 - cy, x2 - cx);
    if (a1 <= a0) a1 += Math.PI * 2;
    const n = Math.max(4, Math.min(90, Math.ceil((a1 - a0) / 0.1))); let px = x1, py = y1;
    for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = i === n ? x2 : cx + r * Math.cos(a), y = i === n ? y2 : cy + r * Math.sin(a); b.outline.push([px, py, x, y]); px = x; py = y; }
  }

  /* ---------- BRD (Landrex / Test_Link), także zakodowany ---------- */
  function parseBrd(bytes) {
    if (bytes[0] === 0x23 && bytes[1] === 0xe2 && bytes[2] === 0x63 && bytes[3] === 0x28) {
      bytes = bytes.slice();
      for (let i = 0; i < bytes.length; i++) { const c = bytes[i]; if (c !== 13 && c !== 10 && c !== 0) bytes[i] = ~((c >> 6) | (c << 2)) & 255; }
    }
    const b = newBoard('BRD'); let block = 0; const fmt = [], raw = [];
    for (const line of linesOf(text(bytes))) {
      const w = words(line.replace(/\0/g, '')); if (!w.length) continue;
      switch (w[0].toLowerCase()) {
        case 'str_length:': block = 1; continue;
        case 'var_data:': block = 2; continue;
        case 'format:': block = 3; continue;
        case 'parts:': case 'pins1:': block = 4; continue;
        case 'pins:': case 'pins2:': block = 5; continue;
        case 'nails:': block = 6; continue;
      }
      if (block === 3) fmt.push([int(w[0]), int(w[1])]);
      else if (block === 4 && w.length >= 2) {
        const t = int(w[1]);
        b.parts.push(newPart(w[0], t === 1 || (t >= 4 && t < 8) ? TOP : t === 2 || t >= 8 ? BOTTOM : BOTH, { tht: !(t & 0xc) }));
      } else if (block === 5 && w.length >= 4) raw.push([int(w[0]), int(w[1]), int(w[2]), int(w[3]), w[4] || '']);
      else if (block === 6 && w.length >= 4) b.nails.push({ probe: int(w[0]), x: int(w[1]), y: int(w[2]), side: int(w[3]) === 1 ? TOP : BOTTOM, net: w[4] || '' });
    }
    /* odmiana Lenovo: sieć nóżki wynika z numeru punktu pomiarowego */
    const byProbe = new Map(b.nails.map((n) => [n.probe, n.net]));
    for (const r of raw) addPin(b, b.parts[r[3] - 1], { x: r[0], y: r[1], net: r[4] || byProbe.get(r[2]) || '' });
    if (fmt.length) ring(b, fmt);
    return b;
  }

  /* ---------- BRD2 (BRDOUT:) ---------- */
  function parseBrd2(bytes) {
    const b = newBoard('BRD2'); let block = 0, maxY = 0; const nets = new Map(), fmt = [], pins = [], first = [];
    for (const line of linesOf(text(bytes))) {
      const m = /^\s*(BRDOUT|NETS|PARTS|PINS|NAILS):\s*(.*)$/.exec(line);
      if (m) { block = { BRDOUT: 1, NETS: 2, PARTS: 3, PINS: 4, NAILS: 5 }[m[1]]; if (block === 1) maxY = int(words(m[2])[2]); continue; }
      const w = words(line); if (!w.length) continue;
      if (block === 1) fmt.push([int(w[0]), int(w[1])]);
      else if (block === 2) nets.set(int(w[0]), w[1] || '');
      else if (block === 3) {
        const s = int(w[6]), side = s === 1 ? TOP : s === 2 ? BOTTOM : BOTH, fy = (v) => (side === BOTTOM ? maxY - int(v) : int(v));
        b.parts.push(newPart(w[0], side, { box: [int(w[1]), fy(w[2]), int(w[3]), fy(w[4])] })); first.push(int(w[5]));
      } else if (block === 4) pins.push([int(w[0]), int(w[1]), int(w[2]), int(w[3])]);
      else if (block === 5) { const s = int(w[4]) === 1 ? TOP : BOTTOM; b.nails.push({ probe: int(w[0]), x: int(w[1]), y: s === TOP ? int(w[2]) : maxY - int(w[2]), side: s, net: nets.get(int(w[3])) || '' }); }
    }
    let c = 0;
    b.parts.forEach((p, i) => {
      const end = i === b.parts.length - 1 ? pins.length : Math.min(first[i + 1], pins.length); let smd = false;
      for (; c < end; c++) {
        const [x, y, n, s] = pins[c], side = s === 1 ? TOP : s === 2 ? BOTTOM : BOTH;
        if (side !== BOTH && side === p.side) smd = true;
        addPin(b, p, { x, y: side === TOP ? y : maxY - y, net: nets.get(n) || '', side });
      }
      if (!smd && p.pins.length) { p.tht = true; p.side = BOTH; }
    });
    if (fmt.length) ring(b, fmt);
    return b;
  }

  /* ---------- BDV (Honhan) i zestaw ASC (Asus) ---------- */
  function decodeBdv(bytes) {
    const o = bytes.slice(); let k = 0xa0;
    for (let i = 0; i < o.length; i++) {
      if (o[i] === 13 && o[i + 1] === 10) k++;
      const c = o[i]; if (c !== 13 && c !== 10 && c !== 0) o[i] = (k - c) & 255;
      if (k > 285) k = 159;
    }
    return o;
  }
  const mil = (v) => num(v) * 1000;
  function ascFormat(b, lines) { const p = []; for (const l of lines) { const w = words(l); if (w.length >= 2 && w.length <= 3 && /^[-+.\d]/.test(w[0]) && /^[-+.\d]/.test(w[1])) p.push([mil(w[0]), mil(w[1])]); } if (p.length) ring(b, p); }
  function ascPins(b, lines) {
    let part = null;
    for (const l of lines) {
      const w = words(l); if (!w.length) continue;
      if (/^Part/.test(w[0])) { const r = w[0].length > 4 ? [w[0].slice(4), w[1]] : [w[1], w[2]]; if (/^\([TB]\)/.test(r[1] || '')) { part = newPart(r[0], sideT(r[1])); b.parts.push(part); } continue; }
      if (!part || !/^\d+$/.test(w[0]) || w.length < 5) continue;
      /* numer, nazwa, X, Y, warstwa, sieć, punkt – nazwa bywa pusta */
      const o = /^[-+]?\d*\.\d+$/.test(w[1]) && /^[-+]?\d*\.\d+$/.test(w[2]) && !/^[-+]?\d*\.\d+$/.test(w[3]) ? 1 : 2;
      addPin(b, part, { num: w[0], name: o === 2 && w[1] !== w[0] ? w[1] : '', x: mil(w[o]), y: mil(w[o + 1]), net: w[o + 3] || '' });
    }
  }
  function ascNails(b, lines) {
    for (const l of lines) {
      const w = words(l); if (!/^[$#]\d+/.test(w[0] || '') || w.length < 6) continue;
      const s = w.findIndex((x) => /^\([TB]\)$/.test(x)); if (s < 0) continue;
      b.nails.push({ probe: int(w[0].slice(1)), x: mil(w[1]), y: mil(w[2]), side: sideT(w[s]), net: w[s + 2] || '' });
    }
  }
  function sections(s) { const o = {}; let cur = null; for (const l of linesOf(s)) { const m = /^\s*<<(.+?)>>\s*$/.exec(l); if (m) o[cur = m[1].toLowerCase()] = []; else if (cur) o[cur].push(l); } return o; }
  function parseBdv(bytes) {
    let s = text(bytes); if (!/<<pins\.asc>>/i.test(s)) s = text(decodeBdv(bytes));
    const q = sections(s), b = newBoard('BDV');
    ascFormat(b, q['format.asc'] || []); ascPins(b, q['pins.asc'] || []); ascNails(b, q['nails.asc'] || []);
    return b;
  }
  /* zestaw plików format.asc + pins.asc + nails.asc */
  function parseAscSet(files) {
    const b = newBoard('ASC');
    if (!files['pins.asc']) throw new BoardError('asc');
    if (files['format.asc']) ascFormat(b, linesOf(text(files['format.asc'])));
    ascPins(b, linesOf(text(files['pins.asc'])));
    if (files['nails.asc']) ascNails(b, linesOf(text(files['nails.asc'])));
    return finish(b);
  }

  /* ---------- BVR ---------- */
  function parseBvr1(s) {
    const q = sections(s), b = newBoard('BVR'), fmt = [], seen = new Map();
    for (const l of q.layout || []) { const m = /^\s*([-+.\deE]+)\s*,?\s+?([-+.\deE]+)/.exec(l) || /^\s*([-+.\deE]+)\s*,\s*([-+.\deE]+)/.exec(l); if (m) fmt.push([mil(m[1]), mil(m[2])]); }
    for (const l of q.pin || []) {
      const w = words(l); if (w.length < 8 || !/^\([TB]\)/.test(w[1])) continue;
      let p = seen.get(w[0]); if (!p) { p = newPart(w[0], sideT(w[1])); seen.set(w[0], p); b.parts.push(p); }
      addPin(b, p, { num: w[2], name: w[3] !== w[2] ? w[3] : '', x: mil(w[4]), y: mil(w[5]), net: w[7] });
    }
    for (const l of q.nail || []) { const w = words(l), i = w.findIndex((x) => /^\([TB]\)$/.test(x)); if (i < 3) continue; b.nails.push({ probe: int(w[0].replace(/\D/g, '')), x: mil(w[1]), y: mil(w[2]), side: sideT(w[i]), net: w[i + 2] || '' }); }
    if (fmt.length) ring(b, fmt);
    return b;
  }
  function parseBvr3(s) {
    const b = newBoard('BVR3'), side = (v) => (v === 'T' ? TOP : v === 'B' ? BOTTOM : BOTH); let part = null, pin = null;
    const P = () => part || (part = newPart('', BOTH, { ox: 0, oy: 0 })), N = () => pin || (pin = {});
    for (const line of linesOf(s)) {
      const m = /^\s*([A-Z_]+)\s*(.*?)\s*$/.exec(line); if (!m) continue; const v = m[2], w = words(v);
      switch (m[1]) {
        case 'PART_NAME': P().name = v || '?'; break;
        case 'PART_SIDE': P().side = side(v); break;
        case 'PART_ORIGIN': P().ox = num(w[0]); P().oy = num(w[1]); break;
        case 'PART_MOUNT': P().tht = v !== 'SMD'; break;
        case 'PIN_NUMBER': N().num = v; break;
        case 'PIN_NAME': N().name = v; break;
        case 'PIN_SIDE': N().side = side(v); break;
        case 'PIN_ORIGIN': N().x = num(w[0]) + P().ox; N().y = num(w[1]) + P().oy; break;
        case 'PIN_RADIUS': N().r = num(v); break;
        case 'PIN_NET': N().net = v; break;
        case 'PIN_END': if (pin) { if (pin.name === pin.num) pin.name = ''; addPin(b, P(), pin); } pin = null; break;
        case 'PART_END': if (part) { b.parts.push(part); part = null; } break;
        case 'OUTLINE_POINTS': { const p = []; for (let i = 0; i + 1 < w.length; i += 2) p.push([num(w[i]), num(w[i + 1])]); if (p.length) ring(b, p); break; }
        case 'OUTLINE_SEGMENTED': for (let i = 0; i + 3 < w.length; i += 4) b.outline.push([num(w[i]), num(w[i + 1]), num(w[i + 2]), num(w[i + 3])]); break;
      }
    }
    return b;
  }

  /* ---------- CAD: GenCAD oraz eksport FABmaster (###Panel Added) ---------- */
  /* pola rozdzielone odstępami, napisy w cudzysłowach */
  function gcWords(l) { const o = [], re = /"((?:[^"\\]|\\.)*)"|(\S+)/g; let m; while ((m = re.exec(l))) o.push(m[1] !== undefined ? m[1] : m[2]); return o; }
  function parseGencad(s) {
    const b = newBoard('GenCAD'), shapes = new Map(), stacks = new Map(), nets = new Map(), comps = []; let k = 1, sec = '', cur = null, sig = '', route = '';
    const U = (v) => num(v) * k;
    for (const line of linesOf(s)) {
      const w = gcWords(line); if (!w.length) continue; const c = w[0].toUpperCase();
      if (c[0] === '$') { sec = c.slice(0, 4) === '$END' ? '' : c; cur = null; continue; }
      const rest = () => (w.length === 2 ? w[1] : line.trim().slice(w[0].length).trim().replace(/^"|"$/g, ''));
      switch (sec) {
        case '$HEADER': if (c === 'UNITS') { const u = (w[1] || '').toUpperCase(), n = num(w[2]) || 1; k = { INCH: 1000, THOU: 1, MM: 1000 / 25.4, MM100: 10 / 25.4, USER: 1000 / n, USERCM: 1000 / 2.54 / n, USERM: 1000 / 2.54 / n, USERMM: 1000 / 25.4 / n }[u] || 1; } break;
        case '$BOARD':
          if (c === 'LINE') b.outline.push([U(w[1]), U(w[2]), U(w[3]), U(w[4])]);
          else if (c === 'ARC') arc(b, U(w[1]), U(w[2]), U(w[3]), U(w[4]), U(w[5]), U(w[6]));
          else if (c === 'CIRCLE') arc(b, U(w[1]) + U(w[3]), U(w[2]), U(w[1]) + U(w[3]), U(w[2]), U(w[1]), U(w[2]));
          else if (c === 'RECTANGLE') { const x = U(w[1]), y = U(w[2]), X = x + U(w[3]), Y = y + U(w[4]); ring(b, [[x, y], [X, y], [X, Y], [x, Y]]); }
          break;
        case '$PADSTACKS':
          if (c === 'PADSTACK') stacks.set(w[1], cur = { drill: num(w[2]) !== 0, top: false, bot: false });
          else if (c === 'PAD' && cur) { const L = (w[2] || '').toUpperCase(); if (L === 'TOP') cur.top = true; if (L === 'BOTTOM') cur.bot = true; }
          break;
        case '$SHAPES': if (c === 'SHAPE') shapes.set(rest(), cur = []); else if (c === 'PIN' && cur) cur.push({ n: w[1], st: w[2], x: U(w[3]), y: U(w[4]) }); break;
        case '$COMPONENTS':
          if (c === 'COMPONENT') comps.push(cur = { name: rest(), x: 0, y: 0, rot: 0, side: TOP, dev: '', shape: '', mx: false, my: false, flip: false });
          else if (!cur) break;
          else if (c === 'PLACE') { cur.x = U(w[1]); cur.y = U(w[2]); }
          else if (c === 'LAYER') cur.side = /^BOT/i.test(w[1]) ? BOTTOM : TOP;
          else if (c === 'ROTATION') cur.rot = num(w[1]);
          else if (c === 'DEVICE') cur.dev = rest();
          else if (c === 'SHAPE') { cur.shape = w[1]; const t = w.slice(2).map((x) => x.toUpperCase()); cur.mx = t.includes('MIRRORX'); cur.my = t.includes('MIRRORY'); cur.flip = t.includes('FLIP'); }
          break;
        case '$SIGNALS': if (c === 'SIGNAL') sig = rest(); else if (c === 'NODE') nets.set(w[1] + '\u0000' + w[2], sig); break;
        case '$ROUTES': if (c === 'ROUTE') route = rest(); else if (c === 'VIA' && w.length >= 4) b.nails.push({ via: true, x: U(w[2]), y: U(w[3]), side: BOTH, net: route }); break;
      }
    }
    const dup = new Set();
    for (const c of comps) {
      const key = [c.side, c.x, c.y, c.shape, c.name].join('|'); if (dup.has(key)) continue; dup.add(key);
      const pins = shapes.get(c.shape) || [], p = newPart(c.name, c.side, { info: [c.dev, c.shape].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ') });
      p.tht = pins.some((q) => (stacks.get(q.st) || {}).drill); if (p.tht) p.side = BOTH;
      let a = c.rot * Math.PI / 180; const sx = c.mx ? -1 : 1, sy = c.my ? -1 : 1; if (sx * sy < 0) a = Math.PI - a;
      const cs = Math.cos(a), sn = Math.sin(a);
      for (const q of pins) {
        const st = stacks.get(q.st); let side = p.side;
        if (st && !p.tht) { side = st.top === st.bot ? p.side : st.top ? TOP : BOTTOM; if (c.flip && st.top !== st.bot) side = side === TOP ? BOTTOM : TOP; }
        addPin(b, p, { num: q.n, x: c.x + sx * (q.x * cs - q.y * sn), y: c.y + sy * (q.x * sn + q.y * cs), net: nets.get(c.name + '\u0000' + q.n) || '', side });
      }
      b.parts.push(p);
    }
    return b;
  }
  function parseFabCad(s) {
    const b = newBoard('CAD'), by = new Map(); let net = ''; const clean = (v) => (v || '').replace(/^\//, '');
    for (const line of linesOf(s)) {
      const w = words(line); if (!w.length) continue;
      if (w[0].startsWith('COMP') && w.length >= 8) { const p = newPart(w[1], w[7] === '1' ? TOP : BOTTOM, { info: w[2] || '' }); b.parts.push(p); by.set(w[1], p); }
      else if (w[0].startsWith('C_PIN') && w.length >= 4) { const i = w[1].indexOf('-'), p = by.get(i < 0 ? w[1] : w[1].slice(0, i)); if (p) addPin(b, p, { num: i < 0 ? '' : w[1].slice(i + 1), x: mil(w[2]), y: mil(w[3]), net: clean(w[8]) }); }
      else if (w[0] === 'NET') net = clean(w[1]);
      else if (w[0].startsWith('N_VIA') && w.length >= 3) b.nails.push({ via: true, x: mil(w[1]), y: mil(w[2]), side: BOTH, net });
    }
    return b;
  }

  /* ---------- CST (Castw) ---------- */
  function parseCst(bytes) {
    const b = newBoard('CST'), v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let p = 0;
    const i16 = () => { const r = v.getInt16(p, true); p += 2; return r; }, u8 = () => v.getUint8(p++), str = (n) => { const s = text(bytes.subarray(p, p + n)); p += n; return s; };
    const np = i16(); p += 4; str(i16());
    for (let i = 0; i < np; i++) { const name = str(u8()); p += 4; const layer = u8(); b.parts.push(newPart(name, layer === 0x0c ? TOP : layer === 1 ? BOTTOM : BOTH)); p += 6; }
    p -= 2; const nn = i16(), nets = []; for (let i = 0; i < nn; i++) nets.push(str(u8()));
    while (p + 4 < bytes.length && latin(bytes, p, p + 4) !== 'CPad') p++;
    p -= 8; const n = i16(); p += 10;
    for (let i = 0; i < n; i++) { const d = i16(); i16(); const net = nets[i16()] || '', x = i16(), y = i16(); i16(); p += 4; addPin(b, d >= 0 ? b.parts[d] : null, { x, y, net }); }
    return b;
  }

  /* ---------- FZ (Asus): zlib, opcjonalnie RC6 z kluczem podanym przez użytkownika ---------- */
  const rotl = (a, n) => { n &= 31; return n ? ((a << n) | (a >>> (32 - n))) : a | 0; };
  function rc6(src, key) {
    const out = src.slice(), S = Int32Array.from(key), ib = new Uint8Array(16); let A = 0, B = 0, C = 0, D = 0;
    for (let pos = 0; pos < out.length; pos++) {
      B = (B + S[0]) | 0; D = (D + S[1]) | 0;
      for (let i = 1; i <= 20; i++) {
        const t = rotl(Math.imul(B, (2 * B + 1) | 0), 5), u = rotl(Math.imul(D, (2 * D + 1) | 0), 5);
        A = (rotl(A ^ t, u) + S[2 * i]) | 0; C = (rotl(C ^ u, t) + S[2 * i + 1]) | 0;
        const q = A; A = B; B = C; C = D; D = q;
      }
      A = (A + S[42]) | 0;
      const c = out[pos]; out[pos] = c ^ (A & 255);
      ib.copyWithin(0, 1); ib[15] = c;
      A = ib[0] | ib[1] << 8 | ib[2] << 16 | ib[3] << 24; B = ib[4] | ib[5] << 8 | ib[6] << 16 | ib[7] << 24;
      C = ib[8] | ib[9] << 8 | ib[10] << 16 | ib[11] << 24; D = ib[12] | ib[13] << 8 | ib[14] << 16 | ib[15] << 24;
    }
    return out;
  }
  function parseKey(s) { const w = String(s || '').match(/(?:0x)?[0-9a-f]{8}(?![0-9a-f])/gi) || []; return w.length === 44 ? w.map((x) => parseInt(x.replace(/^0x/i, ''), 16) | 0) : null; }
  const MAX_INFLATE = 400 * 1048576;
  async function inflate(u8) {
    const ds = new DecompressionStream('deflate'), wr = ds.writable.getWriter(), rd = ds.readable.getReader(), parts = []; let n = 0;
    wr.write(u8).catch(() => {}); wr.close().catch(() => {});
    /* za strumieniem zlib mogą być dodatkowe bajty: to, co już rozpakowane, jest poprawne */
    try { for (;;) { const r = await rd.read(); if (r.done) break; n += r.value.length; if (n > MAX_INFLATE) throw new BoardError('toobig'); parts.push(r.value); } } catch (e) { if (e instanceof BoardError || !n) throw e; }
    const o = new Uint8Array(n); let p = 0; for (const c of parts) { o.set(c, p); p += c.length; } return o;
  }
  const zlibAt4 = (b) => b[4] === 0x78 && [0x01, 0x5e, 0x9c, 0xda].includes(b[5]);
  async function parseFz(bytes, key) {
    if (!zlibAt4(bytes)) { if (!key) throw new BoardError('fzkey'); bytes = rc6(bytes, key); if (!zlibAt4(bytes)) throw new BoardError('fzbad'); }
    const L = bytes.length, len = (bytes[L - 4] | bytes[L - 3] << 8 | bytes[L - 2] << 16 | bytes[L - 1] << 24) >>> 0;
    /* [4 B][zlib: płyta][4 B][zlib: opis części][4 B: długość drugiej części z nagłówkiem] */
    const cut = len > 8 && len < L - 6 ? L - len : L;
    const b = newBoard('FZ'), by = new Map(); let k = 1, block = '';
    let raw; try { raw = await inflate(bytes.subarray(4, cut)); } catch (e) { raw = await inflate(bytes.subarray(4, L - len + 4)); }
    const main = text(raw);
    for (const line of linesOf(main)) {
      const l = line.trim(); if (!l) continue;
      if (/^UNIT:\s*millimeters/i.test(l)) { k = 1000 / 25.4; continue; }
      const w = l.split('!'), d = (v) => num((v || '').replace(',', '.')) * k;
      if (w[0] === 'A') { block = w[1]; continue; } if (w[0] !== 'S') continue;
      if (block === 'REFDES') { const p = newPart(w[1], w[4] === 'YES' ? BOTTOM : TOP, { info: w[2] || '' }); b.parts.push(p); by.set(w[1], p); }
      else if (block === 'NET_NAME') { const p = by.get(w[2]); if (p) { const lab = w[3] && w[3] !== '0' ? w[3] : w[4] || ''; addPin(b, p, { net: w[1], num: lab, name: lab === w[4] || w[4] === w[3] ? '' : w[4] || '', x: d(w[5]), y: d(w[6]), r: d(w[8]) }); } }
      else if (block === 'TESTVIA') b.nails.push({ x: d(w[6]), y: d(w[7]), side: w[8] === 'T' ? TOP : BOTTOM, net: w[2] || '' });
    }
    if (cut < L) try {
      const desc = linesOf(text(await inflate(bytes.subarray(cut + 4, L - 4))));
      for (const line of desc.slice(2)) { const w = line.split('\t'); if (w.length < 4) continue; for (const r of w[3].split(/[\s,]+/)) { const p = by.get(r); if (p) p.info = w[1].trim() || p.info; } }
    } catch (e) { /* opis części jest dodatkiem */ }
    return b;
  }

  /* ---------- wspólne wykończenie: obrys, promienie, sieci ---------- */
  const NC = /^(NC|N\/C|UNCONNECTED|NONE|N\.C\.?|NC[@_]\d+|\(NC\)|)$/i;
  const GND = /^(GND\w*|[AD]GND\w*|PGND\w*|VSS\w*|GROUND)$/i;
  function bounds(pins) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pins) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } return { x0, y0, x1, y1 }; }
  function radii(part) {
    const ps = part.pins, n = ps.length; if (!n) return;
    const bb = bounds(ps), span = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);
    let gap = Infinity;
    if (n > 1) {
      /* najmniejszy rozstaw nóżek liczony po sąsiadach posortowanych w X (BGA miewa tysiące kul) */
      const q = ps.slice().sort((a, b) => a.x - b.x);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n && q[j].x - q[i].x < gap; j++) { const d = Math.hypot(q[j].x - q[i].x, q[j].y - q[i].y); if (d > 0.5 && d < gap) gap = d; }
    }
    let r = gap < Infinity ? gap * (n === 2 ? 0.26 : 0.36) : 12; if (n === 2) r = Math.min(r, 60);
    r = Math.max(2, Math.min(r, 80));
    for (const p of ps) if (!(p.r > 1 && p.r < Math.max(20, span))) p.r = r; else if (gap < Infinity) p.r = Math.min(p.r, gap * 0.48);
    part.pr = r;
  }
  function shape(part) {
    const ps = part.pins; if (!ps.length) { if (part.box) { const [a, b, c, d] = part.box; part.poly = [[a, b], [c, b], [c, d], [a, d]]; } return; }
    const r = Math.max.apply(null, ps.slice(0, 5000).map((p) => p.r));
    if (ps.length === 2) {
      /* element dwukońcówkowy: prostokąt wzdłuż osi, także obrócony */
      const [a, b] = ps, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, e = r * 1.35, h = r * 1.35;
      const q = (p, s, t) => [p.x + ux * s - uy * t, p.y + uy * s + ux * t];
      part.poly = [q(a, -e, -h), q(b, e, -h), q(b, e, h), q(a, -e, h)]; return;
    }
    const m = r * 1.4, bb = bounds(ps); let { x0, y0, x1, y1 } = bb;
    if (part.box) { const [a, b, c, d] = part.box; x0 = Math.min(x0, a, c); x1 = Math.max(x1, a, c); y0 = Math.min(y0, b, d); y1 = Math.max(y1, b, d); if (x0 === bb.x0) x0 -= m; if (x1 === bb.x1) x1 += m; if (y0 === bb.y0) y0 -= m; if (y1 === bb.y1) y1 += m; }
    else { x0 -= m; y0 -= m; x1 += m; y1 += m; }
    part.poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }
  function finish(b) {
    if (!b.pins.length && !b.parts.length) throw new BoardError('empty');
    b.pins = b.pins.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    b.nails = b.nails.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    b.nets = new Map(); b.partMap = new Map();
    b.parts.forEach((p, i) => { p.id = i; radii(p); shape(p); const bb = p.poly ? bounds(p.poly.map((q) => ({ x: q[0], y: q[1] }))) : null; p.bb = bb; const k = p.name.toUpperCase(); if (!b.partMap.has(k)) b.partMap.set(k, p); });
    b.pins.forEach((p, i) => { p.id = i; if (!p.r) p.r = 8; p.nc = NC.test(p.net); p.gnd = GND.test(p.net); if (p.nc) return; const k = p.net.toUpperCase(); let n = b.nets.get(k); if (!n) b.nets.set(k, n = { name: p.net, pins: [], nails: [], gnd: p.gnd }); n.pins.push(p); });
    for (const n of b.nails) { if (NC.test(n.net)) continue; const k = n.net.toUpperCase(); let q = b.nets.get(k); if (!q) b.nets.set(k, q = { name: n.net, pins: [], nails: [], gnd: GND.test(n.net) }); q.nails.push(n); }
    const all = b.pins.concat(b.nails); let bb = all.length ? bounds(all) : bounds(b.parts.filter((p) => p.bb).flatMap((p) => [{ x: p.bb.x0, y: p.bb.y0 }, { x: p.bb.x1, y: p.bb.y1 }]));
    if (!b.outline.length) { const m = 40; ring(b, [[bb.x0 - m, bb.y0 - m], [bb.x1 + m, bb.y0 - m], [bb.x1 + m, bb.y1 + m], [bb.x0 - m, bb.y1 + m]]); b.notes.push('outline'); }
    for (const s of b.outline) { bb.x0 = Math.min(bb.x0, s[0], s[2]); bb.x1 = Math.max(bb.x1, s[0], s[2]); bb.y0 = Math.min(bb.y0, s[1], s[3]); bb.y1 = Math.max(bb.y1, s[1], s[3]); }
    b.bb = bb; return b;
  }

  /* ---------- rozpoznanie po zawartości, nie po rozszerzeniu ---------- */
  function detect(name, bytes) {
    const ext = (/\.([^.]+)$/.exec(name) || [0, ''])[1].toLowerCase(), h = latin(bytes, 0, Math.min(bytes.length, 65536));
    if (/^\s*%PDF-/.test(h) || h.slice(0, 1024).includes('%PDF-')) return 'pdf';
    if (h.startsWith('\x89PNG') || h.startsWith('\xff\xd8\xff') || h.startsWith('GIF8') || (h.startsWith('RIFF') && h.slice(8, 12) === 'WEBP') || h.startsWith('BM') && ext === 'bmp') return 'image';
    if (h.startsWith('PK\x03\x04') || h.startsWith('Rar!') || h.startsWith('7z\xbc\xaf')) return 'archive';
    if (ext === 'fz') return 'fz';
    if (ext === 'asc') return 'asc';
    if (h.startsWith('XZZPCB') || (bytes[16] && latin(bytes.slice(0, 6).map((c) => c ^ bytes[16]), 0, 6) === 'XZZPCB')) return 'x-xzz';
    if (ext === 'tvw') return 'x-tvw';
    if (h.includes('$HEADER') && /GENCAD/i.test(h)) return 'gencad';
    if (bytes[0] === 0x23 && bytes[1] === 0xe2 && bytes[2] === 0x63 && bytes[3] === 0x28) return 'brd';
    if (h.includes('str_length:') && h.includes('var_data:')) return 'brd';
    if (h.includes('BRDOUT:')) return 'brd2';
    if (h.includes('BVRAW_FORMAT_1')) return 'bvr1';
    if (h.includes('BVRAW_FORMAT_3')) return 'bvr3';
    if (h.includes('dd:1.3?,r?-=bb') || /<<(format|pins)\.asc>>/i.test(h)) return 'bdv';
    if (h.includes('###Panel Added') || /^\s*C_PIN\s/m.test(h)) return 'fabcad';
    if (ext === 'cst' || h.includes('CPad')) return 'cst';
    if (h.includes('|KIND=Protel_Advanced_PCB') || h.startsWith('\xd0\xcf\x11\xe0')) return 'x-altium';
    if (ext === 'brd' && (bytes[1] <= 0x20 && bytes[3] === 0 || bytes[0] === 0)) return 'x-allegro';
    return '';
  }
  async function parse(name, bytes, opt) {
    const kind = (opt && opt.kind) || detect(name, bytes); let b;
    if (kind.startsWith('x-')) throw new BoardError('unsupported', { f: { 'x-xzz': 'XZZ PCB', 'x-tvw': 'TVW', 'x-altium': 'Altium', 'x-allegro': 'Cadence Allegro' }[kind] });
    try {
      switch (kind) {
        case 'brd': b = parseBrd(bytes); break;
        case 'brd2': b = parseBrd2(bytes); break;
        case 'bdv': b = parseBdv(bytes); break;
        case 'bvr1': b = parseBvr1(text(bytes)); break;
        case 'bvr3': b = parseBvr3(text(bytes)); break;
        case 'gencad': b = parseGencad(text(bytes)); break;
        case 'fabcad': b = parseFabCad(text(bytes)); break;
        case 'cst': b = parseCst(bytes); break;
        case 'fz': b = await parseFz(bytes, opt && opt.fzKey); break;
        case 'asc': return parseAscSet({ 'pins.asc': bytes });
        default: throw new BoardError('unknown');
      }
    } catch (e) { if (e instanceof BoardError) throw e; throw new BoardError('broken'); }
    return finish(b);
  }
  return { parse, parseAscSet, detect, parseKey, BoardError, TOP, BOTTOM, BOTH, _: { rc6, decodeBdv } };
});
