/* Schematics by Paker — odczyt plików boardview (płyty laptopów). GPL-3.0, (C) 2026 jkusa87-art
   Opis formatów BRD, BDV, BVR, ASC, CST, FZ i GenCAD na podstawie OpenBoardView
   (MIT, (C) 2016 Chloridite and OpenBoardView contributors) – zob. THIRD-PARTY-NOTICES.txt.
   TVW na podstawie eagleview (MIT, (C) 2019 Pavel Kovalenko).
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
        case 'PIN_ORIGIN': N().x = num(w[0]); N().y = num(w[1]); break;
        case 'PIN_RADIUS': N().r = num(v); break;
        case 'PIN_NET': N().net = v; break;
        case 'PIN_END': if (pin) { if (pin.name === pin.num) pin.name = ''; addPin(b, P(), pin); } pin = null; break;
        case 'PART_END': if (part) { b.parts.push(part); part = null; } break;
        case 'OUTLINE_POINTS': { const p = []; for (let i = 0; i + 1 < w.length; i += 2) p.push([num(w[i]), num(w[i + 1])]); if (p.length) ring(b, p); break; }
        case 'OUTLINE_SEGMENTED': for (let i = 0; i + 3 < w.length; i += 4) b.outline.push([num(w[i]), num(w[i + 1]), num(w[i + 2]), num(w[i + 3])]); break;
      }
    }
    /* położenie nóżek bywa względne (od środka elementu) albo bezwzględne: o całym pliku decyduje większość elementów */
    let abs = 0, rel = 0; for (const p of b.parts) { const q = p.pins[0]; if (!q || Math.hypot(p.ox, p.oy) < 1) continue; if (Math.hypot(q.x - p.ox, q.y - p.oy) < Math.hypot(q.x, q.y)) abs++; else rel++; }
    if (abs <= rel) for (const p of b.parts) for (const q of p.pins) { q.x += p.ox; q.y += p.oy; }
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
  async function inflate(u8, kind) {
    const ds = new DecompressionStream(kind || 'deflate'), wr = ds.writable.getWriter(), rd = ds.readable.getReader(), parts = []; let n = 0;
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

  /* ---------- wspólny czytnik binarny (little-endian) ---------- */
  class Bin {
    constructor(b, p) { this.b = b; this.p = p || 0; this.v = new DataView(b.buffer, b.byteOffset, b.byteLength); }
    u8() { return this.v.getUint8(this.p++); } bool() { const x = this.u8(); if (x > 1) throw new BoardError('broken'); return x; }
    u32() { const x = this.v.getUint32(this.p, true); this.p += 4; return x; } i32() { const x = this.v.getInt32(this.p, true); this.p += 4; return x; } f32() { const x = this.v.getFloat32(this.p, true); this.p += 4; return x; }
    str(n) { if (this.p + n > this.b.length) throw new BoardError('broken'); const s = text(this.b.subarray(this.p, this.p + n)); this.p += n; return s; } pstr() { return this.str(this.u8()); }
    skip(n) { this.p += n; if (this.p > this.b.length) throw new BoardError('broken'); } want(x) { if (this.u32() !== x) throw new BoardError('broken'); }
    count(size) { const n = this.u32(); if (n * size > this.b.length - this.p) throw new BoardError('broken'); return n; }
  }

  /* ---------- TVW (Tebo-ICT View) ---------- */
  function tvwLayer(r) {
    let type = 0; for (let i = 0; i < 4 && !type; i++) type = r.u32();
    if (type !== 1 && type !== 3) throw new BoardError('broken'); r.want(2); r.want(1);
    const L = { name: r.pstr(), pads: [], lines: [], arcs: [], holes: [] }; r.pstr(); r.pstr(); L.type = r.u32(); r.skip(8);
    const lines = () => { const n = r.count(24); if (!n) return; r.want(0); for (let i = 0; i < n; i++) { r.skip(8); L.lines.push([r.i32(), r.i32(), r.i32(), r.i32()]); } };
    const arcs = () => { const n = r.count(28); if (!n) return; r.want(0); for (let i = 0; i < n; i++) { r.skip(8); L.arcs.push([r.i32(), r.i32(), r.i32(), r.f32(), r.f32()]); } };
    if (type === 1) throw new BoardError('broken');
    const shapes = r.u32(), dim = [];
    if (shapes) {
      if (shapes < 10) throw new BoardError('broken');
      for (let i = 10; i < shapes; i++) {
        r.want(1); const w = r.i32(), h = r.i32(), t = r.u32(); dim.push([w, h]);
        if (t === 0 || t === 1 || t === 3) r.skip(8);
        else if (t === 5) { r.skip(4); r.pstr(); r.skip(16); const n = r.count(4); for (let j = 0; j < n; j++) { const k = r.u32(); if (k === 2) { r.skip(12); r.skip(r.count(8) * 8); } else if (k === 5) r.skip(32); else throw new BoardError('broken'); } } else throw new BoardError('broken');
      }
      if (shapes > 10) {
        const mode = r.u32(); if (mode !== 1 && mode !== 2) throw new BoardError('broken'); r.want(0); r.want(1);
        const n = r.count(19); if (n) r.want(2);
        for (let i = 0; i < n; i++) {
          const net = r.i32(), d = dim[r.u32() - 10] || [0, 0], x = r.i32(), y = r.i32(), exposed = r.bool(), copper = r.bool(), tp = r.u8(); let hole = 0;
          if (copper) { const some = r.bool(); if (tp === 1) r.skip(12); if (exposed || some) r.skip(16); hole = r.bool(); r.skip(1); if (hole) r.skip(16); }
          L.pads.push({ net, x: x / 100, y: y / 100, r: Math.min(d[0], d[1]) / 200, hole });
        }
        lines(); arcs();
        const m = r.count(16); if (m) r.want(2);
        for (let i = 0; i < m; i++) { r.skip(4); r.skip(r.count(8) * 8); r.skip(4); const v = r.count(8); for (let j = 0; j < v; j++) { r.skip(4); r.skip(r.count(8) * 8); } if (v) r.skip(4); }
        if (mode === 2) { r.skip(16); lines(); arcs(); r.want(0); }
      }
    }
    const un = r.count(40); r.skip(4); for (let i = 0; i < un; i++) { r.pstr(); r.skip(8 + 24 + 3 + 4); } if (un) r.want(0); r.want(7);
    const t1 = r.count(42); r.skip(t1 * 42); r.want(0); r.want(4);
    for (let k = 0; k < 2; k++) { const n = r.count(54); r.skip(4); r.skip(n * 54); }
    const q = r.count(9), f = r.u32(); r.skip(q * 9); if (f === 1) r.skip(12);
    return L;
  }
  function tvwDrill(r) {
    let type = 0; for (let i = 0; i < 4 && !type; i++) type = r.u32(); if (type !== 1) return null; r.want(2); r.want(1);
    const L = { name: r.pstr(), pads: [], lines: [], arcs: [], holes: [] }; r.pstr(); r.pstr(); L.type = r.u32(); r.skip(8); r.want(0); r.want(0);
    const tools = r.u32() - 1, at = r.p;
    /* rekord wiertła: 2 bajty flag, u32 średnica i osiem pól; pola bywają 4- albo 1-bajtowe zależnie od wersji zapisu */
    for (const size of [29, 26, 38]) {
      try {
        r.p = at; r.skip(tools * size); if (r.u8() !== 0) continue; const n = r.count(17); r.skip(4); if (r.u32() || r.u32() || r.u32() || r.u32()) continue; const H = [], S = [], A = [];
        for (let i = 0; i < n; i++) { const c = r.u8(); if (c === 8) { H.push([r.i32(), (r.skip(4), r.i32()), r.i32()]); } else if (c === 10) { r.skip(8); S.push([r.i32(), r.i32(), r.i32(), r.i32()]); r.skip(4); } else if (c === 11) { r.skip(8); A.push([r.i32(), r.i32(), r.i32(), r.f32(), r.f32()]); } else throw new BoardError('broken'); }
        L.holes = H; L.lines = S; L.arcs = A; return L;
      } catch (e) { /* inny rozmiar rekordu */ }
    }
    throw new BoardError('broken');
  }
  function tvwPart(r) {
    const o = { name: r.pstr() }; if (!o.name || !/^[\x21-\x7e ]+$/.test(o.name)) throw new BoardError('broken'); r.skip(24 + 4 + 4 + 4 + 4 + 4);
    const f = r.bool(); o.value = r.pstr(); r.pstr(); r.pstr(); o.desc = r.pstr(); if (f) { r.pstr(); r.skip(4); }
    const n = r.count(17); o.side = r.u32(); r.skip(4); if (o.side > 2) throw new BoardError('broken'); o.pins = []; let ext = 0;
    for (let i = 0; i < n; i++) { const h = r.u32(); if (r.u32() !== 0) throw new BoardError('broken'); r.skip(4); const name = r.pstr(), e = r.u32(); if (e > 1000) throw new BoardError('broken'); ext += e; o.pins.push([h >>> 3, name]); }
    if (ext) { r.skip(8); for (let i = 0; i < ext; i++) { r.skip(12); r.pstr(); } }
    return o;
  }
  function parseTvw(bytes) {
    const r = new Bin(bytes), b = newBoard('TVW'); r.pstr(); r.skip(4); r.pstr();
    if (r.pstr()) throw new BoardError('password'); r.pstr(); r.pstr(); r.pstr(); r.pstr(); r.skip(12); const n = r.u32(); if (!n || n > 400) throw new BoardError('broken');
    const layers = [];
    for (let i = 0; i < n; i++) { const at = r.p; let L = tvwDrill(r); if (!L) { r.p = at; L = tvwLayer(r); } layers.push(L); }
    r.skip(16); const nn = r.count(1); r.want(nn); const nets = []; for (let i = 0; i < nn; i++) nets.push(r.pstr());
    const net = (i) => nets[i] || '', top = layers.find((l) => l.type === 1) || { pads: [] }, bot = layers.find((l) => l.type === 2) || { pads: [] };
    /* między sieciami a elementami są dane przyrządu testowego; elementów szukamy po ich budowie */
    let parts = null;
    for (let p = r.p; p < bytes.length - 60 && !parts; p++) {
      const c = bytes[p] | bytes[p + 1] << 8 | bytes[p + 2] << 16 | bytes[p + 3] << 24, len = bytes[p + 8]; if (c < 1 || c > 100000 || len < 1 || len > 48 || bytes[p + 9] < 33 || bytes[p + 9] > 126) continue;
      try { const q = new Bin(bytes, p + 8), l = []; for (let i = 0; i < c; i++) l.push(tvwPart(q)); if (l.some((x) => x.pins.length)) parts = l; } catch (e) { /* nie tutaj */ }
    }
    if (!parts) throw new BoardError('broken');
    for (const o of parts) {
      const side = o.side === 1 ? TOP : o.side === 2 ? BOTTOM : BOTH, L = side === BOTTOM ? bot : top, p = newPart(o.name, side, { info: [o.value, o.desc].filter(Boolean).join(' · ') });
      for (const [i, name] of o.pins) { const d = L.pads[i]; if (!d) continue; if (d.hole) p.tht = true; addPin(b, p, { num: name, x: d.x, y: d.y, r: d.r, net: net(d.net) }); }
      if (p.tht) { p.side = BOTH; for (const q of p.pins) q.side = BOTH; } b.parts.push(p);
    }
    for (const l of layers) { if (l.type === 11) for (const h of l.holes) b.nails.push({ via: true, x: h[1] / 100, y: h[2] / 100, side: BOTH, net: net(h[0]) }); }
    const edge = layers.find((l) => l.type === 12 && l.lines.length + l.arcs.length); if (edge) edgeOf(b, edge, 100);
    return b;
  }
  function edgeOf(b, l, k) {
    for (const s of l.lines) b.outline.push(s.map((v) => v / k));
    for (const [x, y, rr, a, w] of l.arcs) { const m = Math.max(4, Math.min(60, Math.ceil(Math.abs(w) / 6))), P = (i) => { const t = (a + w * i / m) * Math.PI / 180; return [(x + rr * Math.cos(t)) / k, (y + rr * Math.sin(t)) / k]; }; for (let i = 0; i < m; i++) { const u = P(i), v = P(i + 1); b.outline.push([u[0], u[1], v[0], v[1]]); } }
  }

  /* ---------- XZZ PCB: elementy zaszyfrowane DES, klucz podaje użytkownik ---------- */
  const des = (() => {
    const T = (s) => Uint8Array.from(s.split(' ').map(Number));
    const PC1 = T('57 49 41 33 25 17 9 1 58 50 42 34 26 18 10 2 59 51 43 35 27 19 11 3 60 52 44 36 63 55 47 39 31 23 15 7 62 54 46 38 30 22 14 6 61 53 45 37 29 21 13 5 28 20 12 4'), PC2 = T('14 17 11 24 1 5 3 28 15 6 21 10 23 19 12 4 26 8 16 7 27 20 13 2 41 52 31 37 47 55 30 40 51 45 33 48 44 49 39 56 34 53 46 42 50 36 29 32'), P = T('16 7 20 21 29 12 28 17 1 15 23 26 5 18 31 10 2 8 24 14 32 27 3 9 19 13 30 6 22 11 4 25');
    const S = ['14 4 13 1 2 15 11 8 3 10 6 12 5 9 0 7 0 15 7 4 14 2 13 1 10 6 12 11 9 5 3 8 4 1 14 8 13 6 2 11 15 12 9 7 3 10 5 0 15 12 8 2 4 9 1 7 5 11 3 14 10 0 6 13', '15 1 8 14 6 11 3 4 9 7 2 13 12 0 5 10 3 13 4 7 15 2 8 14 12 0 1 10 6 9 11 5 0 14 7 11 10 4 13 1 5 8 12 6 9 3 2 15 13 8 10 1 3 15 4 2 11 6 7 12 0 5 14 9', '10 0 9 14 6 3 15 5 1 13 12 7 11 4 2 8 13 7 0 9 3 4 6 10 2 8 5 14 12 11 15 1 13 6 4 9 8 15 3 0 11 1 2 12 5 10 14 7 1 10 13 0 6 9 8 7 4 15 14 3 11 5 2 12', '7 13 14 3 0 6 9 10 1 2 8 5 11 12 4 15 13 8 11 5 6 15 0 3 4 7 2 12 1 10 14 9 10 6 9 0 12 11 7 13 15 1 3 14 5 2 8 4 3 15 0 6 10 1 13 8 9 4 5 11 12 7 2 14', '2 12 4 1 7 10 11 6 8 5 3 15 13 0 14 9 14 11 2 12 4 7 13 1 5 0 15 10 3 9 8 6 4 2 1 11 10 13 7 8 15 9 12 5 6 3 0 14 11 8 12 7 1 14 2 13 6 15 0 9 10 4 5 3', '12 1 10 15 9 2 6 8 0 13 3 4 14 7 5 11 10 15 4 2 7 12 9 5 6 1 13 14 0 11 3 8 9 14 15 5 2 8 12 3 7 0 4 10 1 13 11 6 4 3 2 12 9 5 15 10 11 14 1 7 6 0 8 13', '4 11 2 14 15 0 8 13 3 12 9 7 5 10 6 1 13 0 11 7 4 9 1 10 14 3 5 12 2 15 8 6 1 4 11 13 12 3 7 14 10 15 6 8 0 5 9 2 6 11 13 8 1 4 10 7 9 5 0 15 14 2 3 12', '13 2 8 4 6 15 11 1 10 9 3 14 5 0 12 7 1 15 13 8 10 3 7 4 12 5 6 11 0 14 9 2 7 11 4 1 9 12 14 2 0 6 10 13 15 3 5 8 2 1 14 7 4 10 8 13 15 12 9 0 3 5 6 11'].map(T);
    /* S-bloki złączone z permutacją P */
    const SP = S.map((s, k) => { const o = new Uint32Array(64); for (let v = 0; v < 64; v++) { const row = (v >> 4 & 2) | (v & 1), x = s[row * 16 + (v >> 1 & 15)]; let w = 0; for (let j = 0; j < 32; j++) { const bit = P[j] - 1; if ((bit >> 2) === k && (x >> (3 - (bit & 3)) & 1)) w |= 1 << (31 - j); } o[v] = w >>> 0; } return o; });
    function keys(k8) { const bit = (n) => k8[(n - 1) >> 3] >> (7 - ((n - 1) & 7)) & 1; let c = Array.from(PC1, bit); const C = c.slice(0, 28), D = c.slice(28), out = []; for (let i = 0; i < 16; i++) { const n = [0, 1, 8, 15].includes(i) ? 1 : 2; for (let j = 0; j < n; j++) { C.push(C.shift()); D.push(D.shift()); } c = C.concat(D); const sub = new Uint8Array(8); for (let j = 0; j < 48; j++) sub[j / 6 | 0] |= c[PC2[j] - 1] << (5 - j % 6); out.push(sub); } return out; }
    const swap = (a, b, n, m) => { const t = ((a >>> n) ^ b) & m; return [a ^ (t << n), b ^ t]; };
    return function decrypt(src, k8) {
      const K = keys(k8).reverse(), out = src.slice(), v = new DataView(out.buffer, out.byteOffset, out.byteLength);
      for (let p = 0; p + 8 <= out.length; p += 8) {
        let l = v.getInt32(p), r = v.getInt32(p + 4);
        [l, r] = swap(l, r, 4, 0x0f0f0f0f); [l, r] = swap(l, r, 16, 0xffff); [r, l] = swap(r, l, 2, 0x33333333); [r, l] = swap(r, l, 8, 0xff00ff); [l, r] = swap(l, r, 1, 0x55555555);
        for (let i = 0; i < 16; i++) { const k = K[i]; let f = 0; const e = (r << 31) | (r >>> 1); f = SP[0][(e >>> 26 & 63) ^ k[0]] ^ SP[1][(r >>> 23 & 63) ^ k[1]] ^ SP[2][(r >>> 19 & 63) ^ k[2]] ^ SP[3][(r >>> 15 & 63) ^ k[3]] ^ SP[4][(r >>> 11 & 63) ^ k[4]] ^ SP[5][(r >>> 7 & 63) ^ k[5]] ^ SP[6][(r >>> 3 & 63) ^ k[6]] ^ SP[7][((r << 1 | r >>> 31) & 63) ^ k[7]]; const t = l ^ f; l = r; r = t; }
        let a = r, c = l; [a, c] = swap(a, c, 1, 0x55555555); [c, a] = swap(c, a, 8, 0xff00ff); [c, a] = swap(c, a, 2, 0x33333333); [a, c] = swap(a, c, 16, 0xffff); [a, c] = swap(a, c, 4, 0x0f0f0f0f);
        v.setInt32(p, a); v.setInt32(p + 4, c);
      }
      return out;
    };
  })();
  function parseDesKey(s) { const m = /^\s*(?:0x)?([0-9a-f]{16})\s*$/i.exec(String(s || '')); return m ? Uint8Array.from(m[1].match(/../g), (x) => parseInt(x, 16)) : null; }
  function parseXzz(bytes, key) {
    if (!key) throw new BoardError('xzzkey'); bytes = bytes.slice(); let end = bytes.length; const mark = 'v6v6555v6v6'; for (let i = 0; i < bytes.length - 11; i++) if (bytes[i] === 118 && bytes[i + 1] === 54 && latin(bytes, i, i + 11) === mark) { end = i; break; }
    const x = bytes[0x10]; if (x) for (let i = 0; i < end; i++) bytes[i] ^= x;
    const b = newBoard('XZZ'), r = new Bin(bytes, 0x20), main = r.u32() + 0x20; r.skip(4); const np = r.u32() + 0x20, K = 10000, nets = new Map();
    r.p = np; const ne = r.u32() + r.p; while (r.p + 8 <= ne) { const n = r.u32(), id = r.u32(); if (n < 8) break; nets.set(id, r.str(n - 8)); }
    r.p = main; const stop = r.u32() + r.p, edge = { lines: [], arcs: [] }; if (stop > bytes.length) throw new BoardError('broken'); let bad = 0;
    while (r.p + 5 <= stop) {
      const t = r.u8(), n = r.u32(), at = r.p; if (at + n > bytes.length) throw new BoardError('broken');
      if (t === 1 && r.u32() === 28) { const cx = r.i32(), cy = r.i32(), rr = r.i32(), a = r.i32() / K, z = r.i32() / K; edge.arcs.push([cx, cy, rr, a, ((z - a) % 360 + 360) % 360 || 360]); }
      else if (t === 5 && r.u32() === 28) edge.lines.push([r.i32(), r.i32(), r.i32(), r.i32()]);
      else if (t === 7) { try { b.parts.push(xzzPart(b, des(bytes.subarray(at, at + n), key), nets, K)); } catch (e) { bad++; } }
      else if (t === 9) { r.skip(4); const X = r.i32() / K, Y = r.i32() / K; r.skip(8); r.str(r.u32()); r.skip(32); const id = r.p + 4 <= at + n ? r.u32() : 0; b.nails.push({ x: X, y: Y, side: TOP, net: nets.get(id) || '' }); }
      r.p = at + n;
    }
    if (bad > b.parts.length) throw new BoardError('xzzbad'); edgeOf(b, edge, K); foldXzz(b); return b;
  }
  function xzzPart(b, buf, nets, K) {
    const r = new Bin(buf), end = r.u32() + 4; if (end > buf.length) throw new BoardError('broken'); r.skip(18); r.str(r.u32()); if (r.u8() !== 6) throw new BoardError('broken'); r.skip(30);
    const p = newPart(r.str(r.u32()), TOP), pins = []; let val = '';
    while (r.p + 5 <= end) { const t = r.u8(); if (!t) continue; const n = r.u32(), at = r.p; if (at + n > buf.length) throw new BoardError('broken');
      if (t === 9) { r.skip(4); const x = r.i32() / K, y = r.i32() / K, drill = r.u32(); r.skip(4); const num = r.str(r.u32()), w = r.u32() / K, h = r.u32() / K; r.skip(24); const id = r.u32(); if (drill) p.tht = true; pins.push({ num, x, y, r: Math.min(w, h) / 2, net: nets.get(id) || '' }); }
      else if (t === 6 && !val) { r.skip(26); const s = r.str(r.u32()); if (s !== p.name && !/^[A-Za-z]+\d+$/.test(s)) val = s; }
      r.p = at + n; }
    p.info = val; for (const q of pins) addPin(b, p, q); return p;
  }
  /* plik rysuje górę i dół płyty obok siebie; lewa (albo wyższa) połowa to góra – dolną odbijamy na jej miejsce */
  function foldXzz(b) {
    const key = (x, y) => Math.round(x) + ',' + Math.round(y), up = new Map(), find = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; };
    for (const s of b.outline) { const p = key(s[0], s[1]), q = key(s[2], s[3]); if (!up.has(p)) up.set(p, p); if (!up.has(q)) up.set(q, q); up.set(find(p), find(q)); }
    const L = new Map(); for (const s of b.outline) { const k = find(key(s[0], s[1])); if (!L.has(k)) L.set(k, { seg: [], x0: 1e12, y0: 1e12, x1: -1e12, y1: -1e12 }); const o = L.get(k); o.seg.push(s); o.x0 = Math.min(o.x0, s[0], s[2]); o.x1 = Math.max(o.x1, s[0], s[2]); o.y0 = Math.min(o.y0, s[1], s[3]); o.y1 = Math.max(o.y1, s[1], s[3]); }
    const W = (o) => o.x1 - o.x0, H = (o) => o.y1 - o.y0, big = [...L.values()].sort((p, q) => W(q) * H(q) - W(p) * H(p)), A = big[0], Z = big[1]; if (!A || !Z || Math.abs(W(A) - W(Z)) > Math.max(5, W(A) * 0.01) || Math.abs(H(A) - H(Z)) > Math.max(5, H(A) * 0.01)) return;
    const side = Z.x0 >= A.x1 - 1 || A.x0 >= Z.x1 - 1, stack = Z.y0 >= A.y1 - 1 || A.y0 >= Z.y1 - 1; if (!side && !stack) return;
    const t = side ? (A.x0 < Z.x0 ? A : Z) : (A.y0 > Z.y0 ? A : Z), d = t === A ? Z : A, c = side ? (t.x1 + d.x0) / 2 : (t.y0 + d.y1) / 2, low = (x, y) => (side ? x > c : y < c), m = (o) => { if (side) o.x = t.x0 + d.x1 - o.x; else o.y = t.y1 + d.y0 - o.y; };
    const seen = new Set(); for (const p of b.parts) { if (!p.pins.length) continue; const cx = p.pins.reduce((a, q) => a + q.x, 0) / p.pins.length, cy = p.pins.reduce((a, q) => a + q.y, 0) / p.pins.length; if (low(cx, cy)) { p.side = BOTTOM; for (const q of p.pins) { m(q); q.side = BOTTOM; seen.add(q); } } if (p.tht) { p.side = BOTH; for (const q of p.pins) q.side = BOTH; } }
    for (const n of b.nails) if (low(n.x, n.y)) { m(n); n.side = BOTTOM; }
    b.outline = b.outline.filter((s) => !low((s[0] + s[2]) / 2, (s[1] + s[3]) / 2));
  }

  /* ---------- ZIP: pliki z forów zwykle przychodzą spakowane ---------- */
  async function unzip(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let e = bytes.length - 22; while (e >= 0 && e > bytes.length - 65600 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new BoardError('broken');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = [];
    for (let i = 0; i < n && p + 46 <= bytes.length && v.getUint32(p, true) === 0x02014b50; i++) {
      const flag = v.getUint16(p + 8, true), method = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), path = text(bytes.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (/[\\/]$/.test(path)) continue; const name = path.split(/[\\/]/).pop();
      out.push({ name, path, size, locked: !!(flag & 1), bytes: async () => { if (flag & 1) throw new BoardError('ziplocked'); if (size > MAX_INFLATE || (method !== 0 && method !== 8)) throw new BoardError('zipmethod'); const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), d = bytes.subarray(s, s + cs); return method ? inflate(d, 'deflate-raw') : d.slice(); } });
    }
    return out;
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
    if (h.startsWith('PK\x03\x04')) return 'zip';
    if ( h.startsWith('Rar!') || h.startsWith('7z\xbc\xaf')) return 'archive';
    if (ext === 'fz' || ext === 'cae') return 'fz';
    if (ext === 'asc') return 'asc';
    if (h.startsWith('XZZPCB') || (bytes[16] && latin(bytes.slice(0, 6).map((c) => c ^ bytes[16]), 0, 6) === 'XZZPCB')) return 'xzz';
    if (ext === 'tvw') return 'tvw';
    if (h.includes('$HEADER') && /GENCAD/i.test(h)) return 'gencad';
    if (bytes[0] === 0x23 && bytes[1] === 0xe2 && bytes[2] === 0x63 && bytes[3] === 0x28) return 'brd';
    if (h.includes('str_length:') && h.includes('var_data:')) return 'brd';
    if (h.includes('BRDOUT:')) return 'brd2';
    if (h.includes('BVRAW_FORMAT_1')) return 'bvr1';
    if (h.includes('BVRAW_FORMAT_3')) return 'bvr3';
    if (/^\s*dd[ -~]{3,8}r\?-=bb/.test(h) || h.includes('dd:1.3?,r?-=bb') || /<<(format|pins|nails)\.asc>>/i.test(h)) return 'bdv';
    if (h.includes('###Panel Added') || /^\s*C_PIN\s/m.test(h)) return 'fabcad';
    if (ext === 'cst' || h.includes('CPad')) return 'cst';
    if (h.includes('|KIND=Protel_Advanced_PCB') || h.startsWith('\xd0\xcf\x11\xe0')) return 'x-altium';
    if (ext === 'brd' && (bytes[1] <= 0x20 && bytes[3] === 0 || bytes[0] === 0)) return 'x-allegro';
    return '';
  }
  async function parse(name, bytes, opt) {
    const kind = (opt && opt.kind) || detect(name, bytes); let b;
    if (kind.startsWith('x-')) throw new BoardError('unsupported', { f: { 'x-altium': 'Altium', 'x-allegro': 'Cadence Allegro' }[kind] });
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
        case 'tvw': b = parseTvw(bytes); break;
        case 'xzz': b = parseXzz(bytes, opt && opt.xzzKey); break;
        case 'asc': return parseAscSet({ 'pins.asc': bytes });
        default: throw new BoardError('unknown');
      }
    } catch (e) { if (e instanceof BoardError) throw e; throw new BoardError('broken'); }
    return finish(b);
  }
  return { parse, parseAscSet, detect, unzip, parseKey, parseDesKey, BoardError, TOP, BOTTOM, BOTH, _: { rc6, decodeBdv, des } };
});
