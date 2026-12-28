/* Schematics by Paker — schemat (PDF) i płyta (boardview) obok siebie. Komputer, Android, strona. */
(function () {
  'use strict';
  const B = window.PakerBoard, RP = window.PakerRepair, RI = window.PakerIdent, I = window.PakerI18n;
  const desktop = !!window.paker, android = !!window.PakerAndroid, gdrive = desktop && window.paker.gdrive;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('paker-schematics-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('paker-schematics-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };
  const LANG = I.pick(store.get('lang', ''), navigator.languages && navigator.languages.length ? navigator.languages : navigator.language);
  const T = I.translator(LANG), NAME = I.APP_NAMES[LANG] || I.APP_NAMES.en;
  document.documentElement.lang = LANG; document.title = NAME;
  if (android && window.PakerAndroid.setLang) window.PakerAndroid.setLang(LANG);
  const MAX_FILE = 300 * 1048576;
  const prefs = Object.assign({ link: true, invert: false, meas: true }, store.get('prefs', {}));
  const savePrefs = () => store.set('prefs', prefs);
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ico = (d) => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { rot: ico('<path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5M20 3.5v5h-5"/>'), inv: ico('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'), copy: ico('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1"/>'), prev: ico('<path d="M14.5 6l-6 6 6 6"/>'), next: ico('<path d="M9.5 6l6 6-6 6"/>') };
  const btn = (id, label, txt, extra) => `<button class="btn sm" id="${id}" title="${esc(label)}" aria-label="${esc(label)}"${extra || ''}>${txt}</button>`;
  $('#app').innerHTML = `
  <header>
    <img class="logo" src="icon.png" alt="">
    <div class="ttl"><h1>${esc(NAME)}</h1><small>${esc(T(I.TAGLINE_KEY))}</small></div>
    <div class="sp"></div>
    <select id="lang" aria-label="${T('Język')}">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? ' selected' : ''}>${I.NAMES[c]}</option>`).join('')}</select>
  </header>
  <div class="tools">
    <button class="btn pri sm" id="bOpen">${T('Otwórz…')}</button>
    <button class="btn sm" id="bLib">${T('Biblioteka')}</button>
    <button class="btn sm" id="bFix" aria-pressed="false">${T('Naprawa')}</button>
    <button class="btn sm" id="bPack">${T('Eksportuj paczkę')}</button>
    <div class="tabs" id="tabs" role="tablist"></div>
    <div class="seg" id="lay" hidden>
      <button data-l="doc">${T('Schemat')}</button><button data-l="split">${T('Obok siebie')}</button><button data-l="board">${T('Płyta')}</button>
    </div>
    <button class="btn sm" id="bSide">${T('Szukaj')}</button>
    <input type="file" id="mIn" hidden accept=".csv,.txt"><input type="file" id="dIn" hidden webkitdirectory><input type="file" id="shIn" hidden multiple><input type="file" id="gdIn" hidden multiple><input type="file" id="pkIn" hidden multiple>
    <input type="file" id="fIn" multiple hidden${android ? '' : ' accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.brd,.brd2,.bdv,.bvr,.bv,.asc,.cad,.gcd,.cst,.fz,.cae,.tvw,.pcb,.zip,.rar,.7z,.schem"'}>
  </div>
  <div id="err" class="err" role="alert" hidden></div>
  <div class="work" id="work">
    <aside class="side help" id="help" hidden aria-label="${T('Naprawa')}"></aside>
    <div class="panes" id="panes">
      <section class="pane" id="pDoc" aria-label="${T('Schemat')}">
        <div class="pbar">
          ${btn('dPrev', T('Poprzednia strona'), IC.prev)}<label class="pg"><input id="dPage" inputmode="numeric" aria-label="${T('Strona')}"><span id="dPages"></span></label>${btn('dNext', T('Następna strona'), IC.next)}
          <span class="sp"></span>
          ${btn('dFit', T('Dopasuj stronę'), T('Dopasuj'))}${btn('dRot', T('Obróć'), IC.rot)}${btn('dInv', T('Ciemny schemat'), IC.inv, ' aria-pressed="false"')}
        </div>
        <div class="stage"><canvas tabindex="0" role="img" aria-label="${T('Schemat')}"></canvas><div class="hud"></div></div>
      </section>
      <div class="split" id="split" role="separator" aria-orientation="vertical"></div>
      <section class="pane" id="pBoard" aria-label="${T('Płyta')}">
        <div class="pbar">
          <div class="seg" id="bSd"><button data-s="1">${T('Góra')}</button><button data-s="2">${T('Dół')}</button><button data-s="0">${T('Obie')}</button></div>
          <span class="sp"></span>
          ${btn('bMeas', T('Pokaż pomiary na płycie'), T('Pomiary'), ' aria-pressed="true"')}${btn('bFit', T('Dopasuj'), T('Dopasuj'))}${btn('bRot', T('Obróć'), IC.rot)}
        </div>
        <div class="stage"><canvas tabindex="0" role="img" aria-label="${T('Płyta')}"></canvas><div class="hud"></div></div>
      </section>
      <section class="lib" id="lib" hidden aria-label="${T('Biblioteka')}">
        <div class="lh"><div class="seg" id="lSrc"><button data-g="0">${T('Komputer')}</button><button data-g="1">GitHub</button><button data-g="2">${T('Linki')}</button>${gdrive ? `<button data-g="3">${T('Dysk Google')}</button>` : ''}</div><input type="search" id="lq" placeholder="${T('Model, numer płyty lub nazwa pliku')}" aria-label="${T('Szukaj w bibliotece')}" autocomplete="off" spellcheck="false"><button class="btn sm" id="lPick">${T('Wybierz folder')}</button><button class="btn sm" id="lRepo">${T('Repozytoria')}</button><button class="btn sm" id="lShare" hidden>${T('Podziel się')}</button><button class="btn sm" id="lLink" hidden>${T('Dodaj link')}</button><button class="btn sm" id="lSend" hidden>${T('Wyślij pliki')}</button><button class="btn sm" id="lOpen" hidden>${T('Udostępnij folder')}</button><button class="btn sm" id="lX">${T('Zamknij')}</button></div>
        <div id="lr" class="lr"></div>
      </section>
      <div class="start" id="start">
        <h2>${T('Otwórz schemat i płytę')}</h2>
        <p>${T('Przeciągnij pliki tutaj albo wybierz je przyciskiem. Schemat i płyta otwarte razem są ze sobą połączone: kliknij element na jednym, a program pokaże go na drugim.')}</p>
        <div class="row"><button class="btn pri" id="sOpen">${T('Wybierz pliki')}</button><button class="btn" id="sDemo">${T('Zobacz przykład')}</button><button class="btn" id="sChip">${T('Zrób zdjęcie układu')}</button></div>
        <dl><dt>${T('Schematy i datasheety')}</dt><dd>PDF, PNG, JPG, WebP</dd><dt>${T('Płyty (boardview)')}</dt><dd>BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW, XZZ</dd><dt>${T('Archiwa')}</dt><dd>ZIP, RAR, 7z</dd></dl>
        <div id="recent"></div>
      </div>
    </div>
    <aside class="side" id="side">
      <div class="find"><input type="search" id="q" placeholder="${T('Element, sieć lub tekst')}" aria-label="${T('Szukaj')}" autocomplete="off" spellcheck="false"></div>
      <div id="res"></div><div id="info"></div><div id="toc"></div>
    </aside>
  </div>
  <div class="foot">${T('Pliki zostają na Twoim urządzeniu, dopóki sam ich nie wyślesz.')} <a href="https://pakersoft.com/" target="_blank" rel="noopener">${T('Program z rodziny Paker')}</a></div>
  <dialog id="dlg"><form method="dialog"><h2></h2><p></p><div class="body"></div><div class="row"><button class="btn pri" value="ok">OK</button><button class="btn" value="" formnovalidate>${T('Anuluj')}</button></div></form></dialog>`;
  $('#lang').onchange = (e) => { store.set('lang', e.target.value); location.reload(); };

  let toastT = 0;
  function toast(m) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
  const showErr = (list) => { const e = $('#err'); e.textContent = list.join('\n'); e.hidden = !list.length; };
  function ask(title, text, field) {
    const d = $('#dlg'); $('h2', d).textContent = title; $('p', d).textContent = text; const b = $('.body', d); b.innerHTML = ''; b.appendChild(field);
    d.returnValue = ''; d.showModal(); field.focus();
    return new Promise((r) => { d.onclose = () => r(d.returnValue === 'ok' ? field.value : null); });
  }
  const light = () => document.documentElement.dataset.theme === 'light';
  function openUrl(u) { if (android) window.PakerAndroid.openUrl(u); else window.open(u, '_blank', 'noopener'); }

  /* ====================== stan ====================== */
  const docs = []; let uid = 1, layout = 'doc', sel = null;
  /* sel: { name, part, net, pin } – wspólne zaznaczenie obu paneli */
  let hits = [], hit = -1; /* trafienia w bieżącym schemacie */

  /* ====================== panel z przesuwaniem i zoomem ====================== */
  class Pane {
    constructor(el) {
      this.el = el; this.stage = $('.stage', el); this.cv = $('canvas', el); this.ctx = this.cv.getContext('2d'); this.hud = $('.hud', el); this.doc = null; this.raf = 0; this.W = this.H = 1; this.dpr = 1; this.anim = 0;
      new ResizeObserver(() => this.resize()).observe(this.stage); this.bind();
    }
    get v() { return this.doc.view; }
    resize() {
      const r = this.stage.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      const W = r.width, H = r.height, dpr = window.devicePixelRatio || 1, d = this.doc;
      if (d && d.view && !d.fresh && (W !== this.W || H !== this.H)) { d.view.ox += (W - this.W) / 2; d.view.oy += (H - this.H) / 2; }
      this.W = W; this.H = H; this.dpr = dpr; this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
      if (d && d.fresh) this.fit(); this.moved(); this.draw();
    }
    redraw() { if (!this.raf) this.raf = requestAnimationFrame(() => this.draw()); }
    draw() { cancelAnimationFrame(this.raf); this.raf = 0; const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); if (this.doc && this.W > 2) this.paint(c); }
    toWorld(x, y) { return [(x - this.v.ox) / this.v.s, (y - this.v.oy) / this.v.s]; }
    fitBox(b, pad) {
      const w = Math.max(b.x1 - b.x0, 1), h = Math.max(b.y1 - b.y0, 1), s = Math.min((this.W - pad * 2) / w, (this.H - pad * 2) / h);
      return { s, ox: this.W / 2 - (b.x0 + b.x1) / 2 * s, oy: this.H / 2 - (b.y0 + b.y1) / 2 * s };
    }
    go(t) {
      cancelAnimationFrame(this.anim); const v = this.v, a = Object.assign({}, v); this.doc.fresh = false;
      if (reduced || !this.visible()) { Object.assign(v, t); this.moved(); this.redraw(); return; }
      const t0 = performance.now(), step = (n) => { const k = Math.min(1, Math.max(0, (n - t0) / 220)), e = 1 - Math.pow(1 - k, 3); v.s = a.s * Math.pow(t.s / a.s, e); const f = t.s === a.s ? e : (v.s - a.s) / (t.s - a.s); v.ox = a.ox + (t.ox - a.ox) * f; v.oy = a.oy + (t.oy - a.oy) * f; this.redraw(); if (k < 1) this.anim = requestAnimationFrame(step); else this.moved(); };
      this.anim = requestAnimationFrame(step);
    }
    visible() { return this.stage.clientWidth > 2; }
    zoomAt(x, y, f) { const v = this.v, [lo, hi] = this.limits(), s = Math.min(hi, Math.max(lo, v.s * f)), w = this.toWorld(x, y); v.s = s; v.ox = x - w[0] * s; v.oy = y - w[1] * s; this.doc.fresh = false; this.moved(); this.redraw(); }
    bind() {
      const cv = this.cv, pts = new Map(); let d = null, pinch = null;
      const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', (e) => { if (!this.doc) return; cancelAnimationFrame(this.anim); cv.setPointerCapture(e.pointerId); const p = rel(e); pts.set(e.pointerId, p); if (pts.size === 1) d = { x: p[0], y: p[1], lx: p[0], ly: p[1], moved: false }; else { pinch = null; d.moved = true; } });
      cv.addEventListener('pointermove', (e) => {
        if (!this.doc) return; const p = rel(e);
        if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') this.hover(p[0], p[1]); return; }
        pts.set(e.pointerId, p); const v = this.v;
        if (pts.size >= 2) { const [a, b] = [...pts.values()], m = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; if (pinch) { v.ox += m.x - pinch.x; v.oy += m.y - pinch.y; this.zoomAt(m.x, m.y, m.d / pinch.d); } pinch = m; return; }
        if (!d) return; if (!d.moved && Math.hypot(p[0] - d.x, p[1] - d.y) > (e.pointerType === 'touch' ? 8 : 4)) { d.moved = true; cv.classList.add('drag'); }
        if (d.moved) { v.ox += p[0] - d.lx; v.oy += p[1] - d.ly; this.doc.fresh = false; this.moved(); this.redraw(); } d.lx = p[0]; d.ly = p[1];
      });
      const up = (e) => { if (!pts.delete(e.pointerId)) return; pinch = null; if (pts.size) { const q = [...pts.values()][0]; d.lx = q[0]; d.ly = q[1]; return; } cv.classList.remove('drag'); if (d && !d.moved && e.type === 'pointerup' && e.button === 0) this.click(...rel(e), e.pointerType === 'touch'); d = null; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.hud.textContent = ''; });
      cv.addEventListener('wheel', (e) => {
        if (!this.doc) return; e.preventDefault(); cancelAnimationFrame(this.anim); const p = rel(e), k = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1;
        if (!e.ctrlKey && !e.metaKey && this.scrolls(e)) { this.v.ox -= (e.shiftKey ? e.deltaY : e.deltaX) * k; this.v.oy -= (e.shiftKey ? 0 : e.deltaY) * k; this.doc.fresh = false; this.moved(); this.redraw(); } else this.zoomAt(p[0], p[1], Math.exp(-e.deltaY * k * (e.ctrlKey ? 0.006 : 0.0016)));
      }, { passive: false });
    }
    scrolls() { return false; } moved() {} hover() {} click() {}
  }

  /* ====================== schemat: PDF i obrazy ====================== */
  let pdfLib = null;
  async function pdfjs() {
    if (!pdfLib) { pdfLib = await import('./pdfjs/pdf.min.js'); pdfLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.js', document.baseURI).href; }
    return pdfLib;
  }
  const mctx = document.createElement('canvas').getContext('2d'); mctx.font = '100px sans-serif';
  const GAP = 14;

  /* Część schematów ma czcionki bez tablicy znaków: litery są przesunięte o 29 (numer kształtu zamiast znaku). Poznajemy je po znakach sterujących w tekście. */
  function unshift(d, items) {
    const n = new Map(); d.shift = d.shift || new Set();
    for (const it of items) { if (!it.str || d.shift.has(it.fontName)) continue; const c = n.get(it.fontName) || [0, 0]; for (let i = 0; i < it.str.length; i++) { const x = it.str.charCodeAt(i); c[1]++; if (x < 32 && x > 2 && x !== 9 && x !== 10 && x !== 13) c[0]++; } n.set(it.fontName, c); }
    for (const [f, c] of n) if (c[0] > 2 && c[0] > c[1] * 0.04) d.shift.add(f);
    if (d.shift.size) for (const it of items) if (it.str && d.shift.has(it.fontName)) it.str = it.str.replace(/[\x03-\x61]/g, (x) => String.fromCharCode(x.charCodeAt(0) + 29));
    return items;
  }
  /* łączy kawałki tekstu PDF w wiersze (wiele schematów zapisuje każdy znak osobno) */
  function linesFrom(items, m) {
    const out = []; let cur = null;
    for (const it of items) {
      if (!it.str || !it.transform) continue;
      const [a, b, c, d, e, f] = it.transform, X = (x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
      const u = X(a, b), up = X(c, d), o = X(e, f), ul = Math.hypot(u[0], u[1]) || 1, h = Math.hypot(up[0], up[1]) || ul, ux = u[0] / ul, uy = u[1] / ul;
      const x = o[0] + m[4], y = o[1] + m[5], vert = it.width === 0 && it.height > 0, w = vert ? it.height : it.width;
      if (cur && Math.abs(cur.ux * ux + cur.uy * uy - 1) < 0.01) {
        const dx = x - cur.ex, dy = y - cur.ey, al = dx * ux + dy * uy, pe = Math.abs(-dx * uy + dy * ux);
        if (pe < h * 0.3 && al > -h * 0.35 && al < h * 0.35) { cur.segs.push({ i: cur.s.length, n: it.str.length, x, y, w, h, str: it.str }); cur.s += it.str; cur.ex = x + ux * w; cur.ey = y + uy * w; continue; }
      }
      cur = { s: it.str, ux, uy, segs: [{ i: 0, n: it.str.length, x, y, w, h, str: it.str }], ex: x + ux * w, ey: y + uy * w }; out.push(cur);
    }
    return out.filter((l) => l.s.trim());
  }
  /* czworokąt znaków [i, j) wiersza */
  function quad(l, i, j) {
    let a = null, z = null, h = 0;
    for (const g of l.segs) {
      const p = Math.max(i, g.i) - g.i, q = Math.min(j, g.i + g.n) - g.i; if (q <= p) continue;
      const full = mctx.measureText(g.str).width || 1, k = g.w / full, x0 = mctx.measureText(g.str.slice(0, p)).width * k, x1 = mctx.measureText(g.str.slice(0, q)).width * k;
      if (!a) a = [g.x + l.ux * x0, g.y + l.uy * x0]; z = [g.x + l.ux * x1, g.y + l.uy * x1]; h = Math.max(h, g.h);
    }
    if (!a) return null; const nx = l.uy, ny = -l.ux, lo = h * 0.22, hi = h * 0.92; /* prostopadle „w górę” litery */
    return [[a[0] - nx * lo, a[1] - ny * lo], [z[0] - nx * lo, z[1] - ny * lo], [z[0] + nx * hi, z[1] + ny * hi], [a[0] + nx * hi, a[1] + ny * hi]];
  }
  const TOK = /[^\s,;|]+/g;
  function tokens(l) {
    if (l.tok) return l.tok; l.tok = []; let m; TOK.lastIndex = 0;
    while ((m = TOK.exec(l.s))) { let i = m.index, j = i + m[0].length; while (i < j && /[([{<"'„:=]/.test(l.s[i])) i++; while (j > i && /[)\]}>"'”:.=]/.test(l.s[j - 1])) j--; if (j > i) l.tok.push({ i, j, s: l.s.slice(i, j), k: l.s.slice(i, j).toUpperCase() }); }
    return l.tok;
  }
  const inside = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c === 0) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };

  class DocPane extends Pane {
    limits() { const f = this.pageFit(this.page()); return [f.s * 0.2, Math.max(f.s * 60, 24)]; }
    scrolls(e) { const p = this.doc.pages[this.page()]; return p.w < p.h * 1.05 || Math.abs(e.deltaX) > Math.abs(e.deltaY); }
    pageBox(i) { const p = this.doc.pages[i]; return { x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h }; }
    pageFit(i) { const p = this.doc.pages[i], b = this.pageBox(i); if (p.w < p.h * 1.05 && this.W > 700) { const s = Math.min((this.W - 24) / p.w, 1.9); return { s, ox: this.W / 2 - (b.x0 + p.w / 2) * s, oy: 8 - b.y0 * s }; } return this.fitBox(b, 8); }
    /* strona najbliżej środka okna */
    page() { const y = (this.H / 2 - this.v.oy) / this.v.s, P = this.doc.pages; let a = 0, z = P.length - 1; while (a < z) { const m = (a + z) >> 1; if (P[m].y + P[m].h + GAP / 2 < y) a = m + 1; else z = m; } return a; }
    fit(i) { if (!this.doc) return; Object.assign(this.v, this.pageFit(i == null ? this.page() : i)); this.moved(); this.redraw(); }
    goPage(i) { const n = Math.max(0, Math.min(this.doc.pages.length - 1, i)); this.go(this.pageFit(n)); }
    range() { const y0 = -this.v.oy / this.v.s, y1 = (this.H - this.v.oy) / this.v.s, P = this.doc.pages, r = []; for (let i = 0; i < P.length; i++) { if (P[i].y > y1) break; if (P[i].y + P[i].h >= y0) r.push(i); } return r; }
    moved() {
      const d = this.doc; if (!d) return; const p = this.page(); if (d.page !== p) d.page = p;
      if (document.activeElement !== $('#dPage')) $('#dPage').value = p + 1; $('#dPages').textContent = '/ ' + d.pages.length;
      if (d.hiTask) { d.hiTask.cancel(); d.hiTask = null; } clearTimeout(d.hiT); if (d.kind === 'pdf') { d.hiT = setTimeout(() => this.sharp(d), 130); this.rough(d); }
    }
    paint(c) {
      const d = this.doc, v = this.v, k = this.dpr, dark = prefs.invert; c.imageSmoothingQuality = 'high';
      const R = this.range(); c.setTransform(v.s * k, 0, 0, v.s * k, v.ox * k, v.oy * k); c.fillStyle = '#fff';
      for (const i of R) { const p = d.pages[i]; c.fillRect(p.x, p.y, p.w, p.h); if (p.lo) c.drawImage(p.lo, p.x, p.y, p.w, p.h); }
      for (const h of d.hi || []) c.drawImage(h.cv, h.x, h.y, h.w, h.h);
      if (dark) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#e4e2de'; for (const i of R) { const p = d.pages[i]; c.fillRect(p.x, p.y, p.w, p.h); } /* odwracamy jasność, a barwy zostawiamy */ c.globalCompositeOperation = 'hue'; for (const i of R) { const p = d.pages[i]; if (p.lo) c.drawImage(p.lo, p.x, p.y, p.w, p.h); } for (const h of d.hi || []) c.drawImage(h.cv, h.x, h.y, h.w, h.h); c.globalCompositeOperation = 'source-over'; }
      const vis = new Set(R);
      hits.forEach((h, n) => {
        if (h.doc !== d || !vis.has(h.p)) return; const q = h.q, o = d.pages[h.p]; c.beginPath(); q.forEach((t, j) => c[j ? 'lineTo' : 'moveTo'](t[0] + o.x, t[1] + o.y)); c.closePath();
        const on = n === hit; c.fillStyle = on ? 'rgba(255,140,20,.3)' : dark ? 'rgba(255,190,60,.14)' : 'rgba(255,190,60,.26)'; c.fill(); c.lineWidth = (on ? 2.4 : 1) / v.s; c.strokeStyle = on ? '#e8650a' : 'rgba(210,130,10,.9)'; c.stroke();
        if (on) { const x = (q[0][0] + q[2][0]) / 2 + o.x, y = (q[0][1] + q[2][1]) / 2 + o.y, r = Math.max(26 / v.s, Math.hypot(q[0][0] - q[2][0], q[0][1] - q[2][1]) * 0.75); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
      });
    }
    /* podgląd całej strony (pamiętamy kilka ostatnich) */
    async rough(d) {
      if (d.roughOn) return; d.roughOn = true;
      try {
        for (;;) {
          if (this.doc !== d) break; const R = this.range(), i = R.find((n) => !d.pages[n].lo && !d.pages[n].bad); if (i === undefined) break;
          const pg = d.pages[i], page = await d.pdf.getPage(i + 1), s = Math.min(3, 1500 / Math.max(pg.w, pg.h)), vp = page.getViewport({ scale: s, rotation: (page.rotate + d.rot) % 360 }), rot = d.rot;
          const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
          try { await page.render({ canvas: cv, viewport: vp }).promise; } catch (e) { pg.bad = true; continue; }
          if (rot !== d.rot || d.closed) continue; pg.lo = cv; d.lru.push(i); if (d.lru.length > 10) { const o = d.lru.shift(); if (!this.range().includes(o) || this.doc !== d) d.pages[o].lo = null; else d.lru.push(o); } this.redraw();
        }
      } catch (e) { /* dokument zamknięty */ } finally { d.roughOn = false; }
    }
    /* ostry obraz tylko widocznego wycinka – działa przy każdym powiększeniu */
    async sharp(d) {
      if (this.doc !== d || d.closed || !this.visible()) return; const v = Object.assign({}, this.v), k = this.dpr, out = [], R = this.range().slice(0, 4); let stop = false, task = null;
      const me = d.hiTask = { cancel() { stop = true; if (task) task.cancel(); } };
      try {
        for (const i of R) {
          const p = d.pages[i], x0 = Math.max(0, Math.floor((p.x * v.s + v.ox) * k)), y0 = Math.max(0, Math.floor((p.y * v.s + v.oy) * k)), x1 = Math.min(this.cv.width, Math.ceil(((p.x + p.w) * v.s + v.ox) * k)), y1 = Math.min(this.cv.height, Math.ceil(((p.y + p.h) * v.s + v.oy) * k));
          if (x1 <= x0 || y1 <= y0) continue; const page = await d.pdf.getPage(i + 1); if (stop) return;
          const cv = document.createElement('canvas'); cv.width = x1 - x0; cv.height = y1 - y0; const vp = page.getViewport({ scale: v.s * k, rotation: (page.rotate + d.rot) % 360 });
          task = page.render({ canvas: cv, viewport: vp, transform: [1, 0, 0, 1, (p.x * v.s + v.ox) * k - x0, (p.y * v.s + v.oy) * k - y0] }); await task.promise; if (stop) return;
          out.push({ cv, x: (x0 / k - v.ox) / v.s, y: (y0 / k - v.oy) / v.s, w: cv.width / k / v.s, h: cv.height / k / v.s });
        }
        d.hi = out; this.redraw();
      } catch (e) { /* przerwane lub uszkodzona strona – zostaje podgląd */ } finally { if (d.hiTask === me) d.hiTask = null; }
    }
    at(x, y) { const [wx, wy] = this.toWorld(x, y), d = this.doc, i = this.range().find((n) => { const p = d.pages[n]; return wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h; }); if (i === undefined || !d.pages[i].lines) return null; const p = d.pages[i], px = wx - p.x, py = wy - p.y; for (const l of p.lines) for (const t of tokens(l)) { const q = t.q || (t.q = quad(l, t.i, t.j)); if (q && inside(q, px, py)) return { t, p: i }; } return null; }
    hover(x, y) { const h = this.at(x, y); this.cv.style.cursor = h ? 'pointer' : ''; }
    click(x, y) { const h = this.at(x, y); if (!h) { if (sel) select(null); return; } select(h.t.s, { from: 'doc', page: h.p, q: h.t.q }); }
  }

  function layoutPages(d) { let y = 0; const W = Math.max.apply(null, d.pages.map((p) => p.w)); for (const p of d.pages) { p.x = (W - p.w) / 2; p.y = y; y += p.h + GAP; } }
  async function openPdf(name, bytes) {
    const lib = await pdfjs(), base = new URL('pdfjs/', document.baseURI).href;
    const task = lib.getDocument({ data: bytes, cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/', wasmUrl: base + 'wasm/', iccUrl: base + 'iccs/', useWorkerFetch: !android, enableXfa: false, stopAtErrors: false });
    let gaveUp = false;
    task.onPassword = async (set, why) => { const f = document.createElement('input'); f.type = 'password'; f.autocomplete = 'off'; const v = await ask(name, why === 2 ? T('Hasło jest nieprawidłowe. Spróbuj ponownie.') : T('Ten plik jest zabezpieczony hasłem.'), f); if (v == null) { gaveUp = true; task.destroy(); } else set(v); };
    let pdf; try { pdf = await task.promise; } catch (e) { if (gaveUp) return null; throw e; }
    const p1 = await pdf.getPage(1), vp = p1.getViewport({ scale: 1 }), d = { kind: 'pdf', name, pdf, task, rot: 0, lru: [], hi: [], pages: [], view: { s: 1, ox: 0, oy: 0 }, fresh: true, done: 0 };
    for (let i = 0; i < pdf.numPages; i++) d.pages.push({ w: vp.width, h: vp.height, lines: null }); layoutPages(d);
    pdf.getOutline().then((o) => { d.outline = o; if (doc.doc === d) renderToc(); }).catch(() => {});
    return d;
  }
  /* rozmiary i teksty wszystkich stron, po kolei w tle */
  async function indexPdf(d) {
    const run = d.run = (d.run || 0) + 1; d.done = 0; d.chars = 0;
    for (let i = 0; i < d.pages.length; i++) {
      if (d.closed || d.run !== run) return;
      try {
        const page = await d.pdf.getPage(i + 1), vp = page.getViewport({ scale: 1, rotation: (page.rotate + d.rot) % 360 }), p = d.pages[i];
        if (Math.abs(p.w - vp.width) > 0.5 || Math.abs(p.h - vp.height) > 0.5) {
          const act = doc.doc === d, a = act ? doc.page() : 0, oy = d.pages[a].y, ox = d.pages[a].x; p.w = vp.width; p.h = vp.height; layoutPages(d); if (act) { d.view.oy -= (d.pages[a].y - oy) * d.view.s; d.view.ox -= (d.pages[a].x - ox) * d.view.s; d.hi = []; if (d.fresh) doc.fit(0); else { doc.moved(); doc.redraw(); } }
        }
        const tc = await page.getTextContent({ disableNormalization: true }); if (d.run !== run) return; p.lines = linesFrom(unshift(d, tc.items), vp.transform); for (const l of p.lines) d.chars += l.s.length;
        if (i > 12) page.cleanup();
      } catch (e) { d.pages[i].lines = d.pages[i].lines || []; }
      d.done = i + 1; if (i % 8 === 7 || i === d.pages.length - 1) { onIndexed(d); if (doc.doc === d) fix.refresh(); await new Promise((r) => setTimeout(r, 0)); }
    }
  }
  let idxT = 0;
  function onIndexed(d) { if (doc.doc !== d) return; clearTimeout(idxT); idxT = setTimeout(() => { if (doc.doc !== d) return; if (sel) { const keep = hits[hit]; sel.seek(); hit = keep ? hits.findIndex((h) => h.p === keep.p && near(h.q, keep.q)) : -1; if (hit < 0 && hits.length && sel.jump) showHit(0); doc.redraw(); renderInfo(); } if (!$('#res').hidden) search(); }, d.done === d.pages.length ? 0 : 120); }
  const near = (a, b) => a && b && Math.abs(a[0][0] - b[0][0]) < 1 && Math.abs(a[0][1] - b[0][1]) < 1;

  /* ====================== płyta ====================== */
  const PAL = () => (light() ? { bg: '#e9edf4', fill: '#fbfcfe', edge: '#5b6b86', part: '#8a99b3', pin: '#b98a2c', gnd: '#aeb8c9', nc: '#d5dbe6', nail: '#7f9b88', txt: '#26324a', sel: '#1556a5', net: '#e0620a', on: '#fff' } : { bg: '#0b0f18', fill: '#121a29', edge: '#7f8fb0', part: '#4a5a7c', pin: '#c79a45', gnd: '#46536e', nc: '#28324a', nail: '#4d7a62', txt: '#d5deef', sel: '#3b9eff', net: '#ff9f1a', on: '#0b0f18' });
  /* ---------- pomiary: dioda, napięcie, rezystancja + wzorzec z dobrej płyty; zapis przy nazwie pliku płyty ---------- */
  const MK = ['d', 'v', 'r'], MC = { ok: () => (light() ? '#0c7a4d' : '#34c98b'), bad: () => (light() ? '#c2273f' : '#ff5f73'), set: (C) => C.sel };
  function rec(d) { if (!d) return {}; if (!d.rec) { d.rec = store.get('rec:' + d.name, null); if (!d.rec) { d.rec = {}; const old = store.get('notes:' + d.name, {}); for (const k in old) d.rec[k] = { n: old[k] }; } } return d.rec; }
  function saveRec(d) { d.mo = null; if (!store.set('rec:' + d.name, d.rec)) toast(T('Nie udało się zapisać pliku')); brd.redraw(); }
  const measured = (m) => MK.some((k) => m[k]), measOf = (d) => { if (!d.mo) d.mo = Object.entries(rec(d)).filter(([, m]) => measured(m)).map(([k, m]) => [k.toUpperCase(), m]); return d.mo; };
  /* „0,452”, „452 mV”, „4.7k”, „OL” -> liczba; dioda zawsze w mV */
  function val(x, k) { const t = String(x || '').trim().replace(',', '.'); if (/^o\.?l\.?$|^∞$/i.test(t)) return Infinity; const m = /^(-?\d*\.?\d+)\s*(m|k|M)?/.exec(t); if (!m) return null; let n = parseFloat(m[1]); if (k === 'd') return m[2] === 'm' || Math.abs(n) > 5 ? n : n * 1000; if (m[2] === 'm') n /= k === 'r' && /^M/.test(m[2]) ? 1 : 1000; if (m[2] === 'k') n *= 1e3; if (m[2] === 'M') n *= 1e6; return n; }
  function cmp(a, b, k) { const x = val(a, k), y = val(b, k); if (x == null || y == null) return ''; if (x === y) return 'ok'; if (!isFinite(x) || !isFinite(y)) return 'bad'; return Math.abs(x - y) <= Math.max({ d: 30, v: 0.05, r: 1 }[k], Math.abs(y) * (k === 'v' ? 0.05 : 0.1)) ? 'ok' : 'bad'; }
  function judge(m) { const r = MK.map((k) => cmp(m[k], m['w' + k], k)); return r.includes('bad') ? 'bad' : r.includes('ok') ? 'ok' : 'set'; }
  const pretty = (m, k) => { const n = val(m[k], k); return n === Infinity ? 'OL' : k === 'd' && n != null ? Math.round(n) + ' mV' : m[k] + (/^-?[\d.,]+$/.test(m[k]) ? { v: ' V', r: ' Ω' }[k] || '' : ''); };
  const measShort = (d, net) => { const k = net.toUpperCase(), e = measOf(d).find((x) => x[0] === k); if (!e) return ''; const q = MK.find((c) => e[1][c]); return pretty(e[1], q); };
  class BoardPane extends Pane {
    limits() { return [this.base * 0.3, Math.max(this.base * 400, 6)]; }
    get base() { return this.fitBox(this.whole(), 16).s; }
    /* pokazywane strony: jedna albo obie obok siebie (dół w odbiciu, na prawo od góry) */
    sides() { const d = this.doc; if (!d.dual) return [[d.side, 0]]; const w = this.with(B.TOP, 0, () => this.turned(d.b.bb)), v = this.with(B.BOTTOM, 0, () => this.turned(d.b.bb)); return [[B.TOP, 0], [B.BOTTOM, w.x1 - v.x0 + (w.x1 - w.x0) * 0.04]]; }
    with(side, dx, fn) { const a = this.cs, b = this.dx; this.cs = side; this.dx = dx; try { return fn(); } finally { this.cs = a; this.dx = b; } }
    whole() { const r = this.sides().map(([s, dx]) => this.with(s, dx, () => this.turned(this.doc.b.bb))); return { x0: Math.min(...r.map((q) => q.x0)), y0: Math.min(...r.map((q) => q.y0)), x1: Math.max(...r.map((q) => q.x1)), y1: Math.max(...r.map((q) => q.y1)) }; }
    get side() { return this.cs || this.doc.side; }
    /* płyta -> układ widoku: odbicie dla dołu, potem obrót co 90° */
    mat() { const d = this.doc, f = this.side === B.BOTTOM ? -1 : 1, q = d.rot; return q === 0 ? [f, 0, 0, -1] : q === 1 ? [0, f, 1, 0] : q === 2 ? [-f, 0, 0, 1] : [0, -f, -1, 0]; }
    fwd(x, y) { const m = this.mat(); return [m[0] * x + m[2] * y + (this.dx || 0), m[1] * x + m[3] * y]; }
    inv(X, Y) { X -= this.dx || 0; const m = this.mat(), k = m[0] * m[3] - m[1] * m[2]; return [(m[3] * X - m[2] * Y) / k, (-m[1] * X + m[0] * Y) / k]; }
    turned(b) { const p = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map((q) => this.fwd(q[0], q[1])), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; }
    fit() { if (this.doc) { Object.assign(this.v, this.fitBox(this.whole(), 16)); this.redraw(); } }
    moved() {}
    turn(fn) { const c = this.toWorld(this.W / 2, this.H / 2), b = this.inv(c[0], c[1]); fn(); const f = this.fwd(b[0], b[1]); if (this.doc.fresh) this.fit(); else { this.v.ox = this.W / 2 - f[0] * this.v.s; this.v.oy = this.H / 2 - f[1] * this.v.s; } syncSide(); this.redraw(); }
    setSide(s) { if (this.doc && this.doc.dual) this.setDual(false); if (this.doc && this.doc.side !== s) this.turn(() => { this.doc.side = s; }); }
    setDual(on) { const d = this.doc; if (!d || !!d.dual === on) return; d.dual = on; syncSide(); this.fit(); d.fresh = true; }
    on(o) { return o.side === B.BOTH || o.side === this.side; }
    cache() {
      const d = this.doc, key = 'c' + this.side; if (d[key]) return d[key]; const o = d[key] = { part: new Path2D(), pin: new Path2D(), gnd: new Path2D(), nc: new Path2D(), nail: new Path2D() };
      for (const p of d.b.parts) if (this.on(p) && p.poly) { p.poly.forEach((q, i) => o.part[i ? 'lineTo' : 'moveTo'](q[0], q[1])); o.part.closePath(); }
      for (const p of d.b.pins) if (this.on(p)) this.pinPath(p.nc ? o.nc : p.gnd ? o.gnd : o.pin, p, 0);
      for (const n of d.b.nails) if (this.on(n)) { const r = n.via ? 5 : 9; o.nail.moveTo(n.x + r, n.y); o.nail.arc(n.x, n.y, r, 0, 7); }
      if (!d.edge) { d.edge = new Path2D(); let lx, ly; for (const s of d.b.outline) { if (s[0] !== lx || s[1] !== ly) d.edge.moveTo(s[0], s[1]); d.edge.lineTo(s[2], s[3]); lx = s[2]; ly = s[3]; } }
      return o;
    }
    pinPath(path, p, g) {
      const r = p.r + g, P = p.part;
      if (P && P.pins.length === 2) { const [a, b] = P.pins, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L * r, uy = (b.y - a.y) / L * r; path.moveTo(p.x - ux + uy, p.y - uy - ux); path.lineTo(p.x + ux + uy, p.y + uy - ux); path.lineTo(p.x + ux - uy, p.y + uy + ux); path.lineTo(p.x - ux - uy, p.y - uy + ux); path.closePath(); } else { path.moveTo(p.x + r, p.y); path.arc(p.x, p.y, r, 0, 7); }
    }
    paint(c) { c.fillStyle = PAL().bg; c.fillRect(0, 0, this.cv.width, this.cv.height); for (const [side, dx] of this.sides()) this.with(side, dx, () => this.half(c)); }
    half(c) {
      const d = this.doc, b = d.b, v = this.v, k = this.dpr, C = PAL(), m = this.mat(), o = this.cache(), S = sel && sel.board === d ? sel : null, px = 1 / v.s;
      c.setTransform(m[0] * v.s * k, m[1] * v.s * k, m[2] * v.s * k, m[3] * v.s * k, (v.ox + (this.dx || 0) * v.s) * k, v.oy * k); c.lineJoin = 'round';
      if (!b.notes.includes('outline')) { c.fillStyle = C.fill; c.fill(d.edge, 'evenodd'); }
      c.strokeStyle = C.edge; c.lineWidth = 1.6 * px; c.stroke(d.edge);
      if (S && (S.part || S.net)) c.globalAlpha = 0.5;
      c.fillStyle = C.nail; c.fill(o.nail); c.fillStyle = C.nc; c.fill(o.nc); c.fillStyle = C.gnd; c.fill(o.gnd); c.fillStyle = C.pin; c.fill(o.pin); c.strokeStyle = C.part; c.lineWidth = px; c.stroke(o.part); c.globalAlpha = 1;
      if (S) {
        if (S.part && S.part.poly && this.on(S.part)) { const P = new Path2D(); S.part.poly.forEach((q, i) => P[i ? 'lineTo' : 'moveTo'](q[0], q[1])); P.closePath(); c.globalAlpha = 0.16; c.fillStyle = C.sel; c.fill(P); c.globalAlpha = 1; c.strokeStyle = C.sel; c.lineWidth = 2.6 * px; c.stroke(P); const Q = new Path2D(); for (const p of S.part.pins) if (this.on(p)) this.pinPath(Q, p, 0); c.fill(Q); }
        if (S.net) {
          const near1 = S.net.pins.filter((p) => this.on(p)), Q = new Path2D(), g = Math.max(0, 2.5 * px - 1);
          if (S.pin && !S.net.gnd && near1.length < 80) { c.strokeStyle = C.net; c.globalAlpha = 0.4; c.lineWidth = px; c.beginPath(); for (const p of near1) if (p !== S.pin) { c.moveTo(S.pin.x, S.pin.y); c.lineTo(p.x, p.y); } c.stroke(); c.globalAlpha = 1; }
          for (const p of near1) this.pinPath(Q, p, g); for (const n of S.net.nails) if (this.on(n)) { const r = Math.max(n.via ? 6 : 10, 2.5 * px); Q.moveTo(n.x + r, n.y); Q.arc(n.x, n.y, r, 0, 7); } c.fillStyle = C.net; c.fill(Q);
        }
        if (S.pin && this.on(S.pin)) { c.strokeStyle = C.sel; c.lineWidth = 2.4 * px; c.beginPath(); c.arc(S.pin.x, S.pin.y, S.pin.r + 5 * px, 0, 7); c.stroke(); }
      }
      /* sieci z pomiarem: obwódka zielona (zgodne ze wzorcem), czerwona (odbiega) albo niebieska (sam pomiar) */
      if (prefs.meas) { const by = { ok: new Path2D(), bad: new Path2D(), set: new Path2D() }, any = {}; for (const [k, m] of measOf(d)) { const n = b.nets.get(k); if (!n) continue; const st = judge(m); any[st] = 1; for (const p of n.pins) if (this.on(p)) { const r = p.r + 1.6 * px; by[st].moveTo(p.x + r, p.y); by[st].arc(p.x, p.y, r, 0, 7); } } c.lineWidth = 2.2 * px; for (const st of ['set', 'ok', 'bad']) if (any[st]) { c.strokeStyle = MC[st](C); c.stroke(by[st]); } }
      this.labels(c, C, S);
    }
    labels(c, C, S) {
      const d = this.doc, v = this.v, k = this.dpr; c.setTransform(k, 0, 0, k, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
      const F = (n) => `600 ${n}px "Segoe UI",system-ui,Roboto,sans-serif`; let left = 1500;
      for (const p of d.b.parts) {
        if (!p.bb || !this.on(p)) continue; const t = this.turned(p.bb), x0 = t.x0 * v.s + v.ox, x1 = t.x1 * v.s + v.ox, y0 = t.y0 * v.s + v.oy, y1 = t.y1 * v.s + v.oy, w = x1 - x0, h = y1 - y0; if (x1 < 0 || y1 < 0 || x0 > this.W || y0 > this.H) continue;
        const me = S && S.part === p, up = h > w * 1.4, L = up ? h : w, D = up ? w : h, big = p.pins.length > 2;
        if (big && v.s * p.pins[0].r > 5) {
          for (const n of p.pins) {
            if (!this.on(n) || left <= 0) continue; const q = this.fwd(n.x, n.y), X = q[0] * v.s + v.ox, Y = q[1] * v.s + v.oy; if (X < -20 || Y < -20 || X > this.W + 20 || Y > this.H + 20) continue; left--;
            const r = n.r * v.s, hot = S && (S.net && n.net.toUpperCase() === S.net.name.toUpperCase() || me); c.fillStyle = hot ? C.on : n.nc || n.gnd ? C.txt : C.on; const two = r > 15 && !n.nc, mv = prefs.meas && !n.nc ? measShort(d, n.net) : '';
            let f = Math.min(r * (two ? 0.62 : 0.95), 2 * r / Math.max(1, n.num.length) * 1.35, 20); if (f >= 6) { c.font = F(f); c.fillText(n.num, X, Y - (two ? r * 0.3 : 0)); }
            if (two) { const lab = mv || n.net; f = Math.min(r * 0.5, 2 * r / lab.length * 1.45, 15); if (f >= 5) { c.font = F(f); c.fillText(lab, X, Y + r * 0.32); } }
          }
        }
        let f = Math.min(L / p.name.length * 1.35, D * 0.62, big ? 26 : 14); if (me) f = Math.max(f, 13); if (f < 6.5) continue;
        c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2); if (up) c.rotate(-Math.PI / 2); c.font = F(f); c.lineWidth = 3.5; c.strokeStyle = C.bg; c.globalAlpha = 0.85; c.strokeText(p.name, 0, 0); c.globalAlpha = 1; c.fillStyle = me ? C.sel : C.txt; c.fillText(p.name, 0, 0); c.restore();
      }
    }
    at(x, y, touch) { let r = null; for (const [side, dx] of this.sides()) { r = this.with(side, dx, () => this.pick(x, y, touch)); if (r.pin || r.part || r.nail) break; } return r; }
    pick(x, y, touch) {
      const w = this.toWorld(x, y), [bx, by] = this.inv(w[0], w[1]), tol = (touch ? 12 : 4) / this.v.s; let pin = null, pd = Infinity, part = null, pa = Infinity;
      for (const p of this.doc.b.pins) { if (!this.on(p)) continue; const e = Math.hypot(p.x - bx, p.y - by); if (e < p.r + tol && e < pd) { pd = e; pin = p; } }
      for (const p of this.doc.b.parts) { if (!p.poly || !this.on(p)) continue; const g = p.bb; if (bx < g.x0 - tol || bx > g.x1 + tol || by < g.y0 - tol || by > g.y1 + tol || !inside(p.poly, bx, by)) continue; const a = (g.x1 - g.x0) * (g.y1 - g.y0); if (a < pa) { pa = a; part = p; } }
      let nail = null; if (!pin && !part) for (const n of this.doc.b.nails) if (this.on(n) && n.net && Math.hypot(n.x - bx, n.y - by) < 10 + tol) { nail = n; break; }
      return { pin, part: part || (pin && pin.part), nail };
    }
    hover(x, y) { const h = this.at(x, y); this.cv.style.cursor = h.pin || h.part || h.nail ? 'pointer' : ''; this.hud.textContent = h.pin ? [h.pin.part ? h.pin.part.name + '.' + h.pin.num : '', h.pin.name, h.pin.net || 'NC'].filter(Boolean).join('  ·  ') : h.part ? h.part.name + (h.part.info ? '  ·  ' + h.part.info : '') : h.nail ? h.nail.net : ''; }
    /* z daleka klik wybiera element, z bliska – nóżkę i jej sieć */
    click(x, y, touch) {
      const h = this.at(x, y, touch), far = h.part && h.pin && h.pin.r * this.v.s < (touch ? 9 : 5);
      if (h.pin && !h.pin.nc && !far) select(h.pin.net, { from: 'board', pin: h.pin, as: 'net' }); else if (h.part) select(h.part.name, { from: 'board', part: h.part, pin: h.pin && !far ? h.pin : null, as: 'part' }); else if (h.nail) select(h.nail.net, { from: 'board', as: 'net' }); else if (sel) select(null);
    }
    show(o) {
      if (this.doc.dual) { const list = this.sides(), hit = list.find(([s, dx]) => this.with(s, dx, () => (o.part ? this.on(o.part) : o.net && o.net.pins.some((p) => this.on(p))))) || list[0]; if (o.net && !o.part) { this.go(this.fitBox(this.whole(), 16)); return; } this.with(hit[0], hit[1], () => this.reveal(o)); } else this.reveal(o);
    }
    reveal(o) {
      const d = this.doc; let box = null;
      if (o.part && o.part.bb) { if (!d.dual && !this.on(o.part)) this.setSide(o.part.side); box = o.part.bb; } else if (o.net) {
        if (!d.dual && !o.net.pins.some((p) => this.on(p)) && o.net.pins.length) this.setSide(d.side === B.TOP ? B.BOTTOM : B.TOP); const P = o.net.pins.concat(o.net.nails).filter((p) => this.on(p)); if (!P.length) return; box = { x0: Math.min(...P.map((p) => p.x)), x1: Math.max(...P.map((p) => p.x)), y0: Math.min(...P.map((p) => p.y)), y1: Math.max(...P.map((p) => p.y)) };
      }
      if (!box) return; const t = this.turned(box), w = t.x1 - t.x0, h = t.y1 - t.y0, room = Math.max(o.part ? Math.max(w, h) * 2.2 : 120, 700), cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, need = this.fitBox({ x0: cx - Math.max(w * 0.6, room / 2), x1: cx + Math.max(w * 0.6, room / 2), y0: cy - Math.max(h * 0.6, room / 2), y1: cy + Math.max(h * 0.6, room / 2) }, 20), v = this.v;
      const s = o.net ? Math.min(need.s, Math.max(v.s, this.base)) : Math.max(v.s, need.s) > need.s * 4 ? need.s : Math.max(v.s, need.s); this.go({ s, ox: this.W / 2 - cx * s, oy: this.H / 2 - cy * s });
    }
  }
  const doc = new DocPane($('#pDoc')), brd = new BoardPane($('#pBoard'));
  const syncSide = () => { for (const b of $('#bSd').children) { const on = brd.doc && (brd.doc.dual ? b.dataset.s === '0' : +b.dataset.s === brd.doc.side); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); } };

  /* ====================== zaznaczenie łączące oba panele ====================== */
  function findExact(name) { hits = []; const d = doc.doc, k = (name || '').toUpperCase(); if (!d || !k || d.kind !== 'pdf') return; d.pages.forEach((p, i) => { for (const l of p.lines || []) { if (!l.up) l.up = l.s.toUpperCase(); if (!l.up.includes(k)) continue; for (const t of tokens(l)) if (t.k === k) { if (!t.q) t.q = quad(l, t.i, t.j); if (t.q) hits.push({ doc: d, p: i, q: t.q, l }); } } }); }
  function showHit(i) {
    if (!hits.length) return; hit = (i + hits.length) % hits.length; const h = hits[hit], d = doc.doc, o = d.pages[h.p], x = (h.q[0][0] + h.q[2][0]) / 2 + o.x, y = (h.q[0][1] + h.q[2][1]) / 2 + o.y, f = doc.pageFit(h.p), th = Math.hypot(h.q[0][0] - h.q[3][0], h.q[0][1] - h.q[3][1]) || 6;
    const s = Math.min(Math.max(d.view.s, f.s, Math.min(13 / th, f.s * 4)), f.s * 12); doc.go({ s, ox: doc.W / 2 - x * s, oy: doc.H / 2 - y * s }); renderInfo();
  }
  /* „/URTS1” na płycie i „URTS1” na schemacie to ta sama sieć (ścieżka arkusza przed nazwą) */
  const leaf = (k) => k.slice(k.lastIndexOf('/') + 1);
  function netOf(b, k) { const n = b.nets.get(k); if (n) return n; if (!b.leaf) { b.leaf = new Map(); for (const [q, v] of b.nets) { const l = leaf(q); if (l && l !== q) b.leaf.set(l, b.leaf.has(l) ? null : v); } } return b.leaf.get(k) || null; }
  function select(name, o) {
    o = o || {}; showSearch(false);
    if (!name) { doc.hud.textContent = brd.hud.textContent = ''; sel = null; hits = []; hit = -1; doc.redraw(); brd.redraw(); renderInfo(); return; }
    const b = brd.doc && brd.doc.b, k = name.toUpperCase(); sel = { name, board: brd.doc, part: null, net: null, pin: null };
    if (b) { sel.part = o.part || (o.as === 'net' ? null : b.partMap.get(k)) || null; sel.net = sel.part ? null : netOf(b, k); sel.pin = o.pin || null; if (sel.pin && sel.part && !sel.pin.nc) sel.net = b.nets.get(sel.pin.net.toUpperCase()) || null; }
    const seek = () => { findExact(name); if (!hits.length && leaf(k) && leaf(k) !== k) findExact(leaf(k)); }; sel.seek = seek; seek(); hit = -1; const link = prefs.link || o.from === 'list';
    if (o.from === 'doc') { hit = hits.findIndex((h) => h.p === o.page && h.q === o.q); if (link && b && (sel.part || sel.net)) brd.show(sel); } else { if (o.from !== 'board' && b) brd.show(sel); if (link) { sel.jump = true; if (hits.length) showHit(0); } }
    doc.redraw(); brd.redraw(); renderInfo();
    /* na telefonie panel boczny jest schowany, więc skrót pokazujemy na rysunku */
    if (matchMedia('(max-width:760px)').matches) { const p = sel.pin, x = [p && p.part ? p.part.name + '.' + p.num : '', name, sel.part ? sel.part.info || T('Nóżki: {n}', { n: sel.part.pins.length }) : sel.net ? T('Nóżki: {n}', { n: sel.net.pins.length }) : ''].filter(Boolean).join('  ·  '); setTimeout(() => { brd.hud.textContent = doc.hud.textContent = x; }); }
    if (matchMedia('(max-width:760px)').matches && o.from === 'list') $('#side').classList.remove('open');
  }

  /* ====================== wyszukiwarka i panel boczny ====================== */
  let found = [], cursor = -1, sT = 0;
  const showSearch = (on) => { $('#res').hidden = !on; $('#info').hidden = on; $('#toc').hidden = on || !!sel; };
  function search() {
    const q = $('#q').value.trim().toUpperCase(); found = []; cursor = -1; if (!q) { showSearch(false); return; } const b = brd.doc && brd.doc.b, out = [], rank = (s) => (s === q ? 0 : s.startsWith(q) ? 1 : 2), nat = (a, c) => rank(a.toUpperCase()) - rank(c.toUpperCase()) || a.localeCompare(c, undefined, { numeric: true });
    if (b) {
      const P = b.parts.filter((p) => p.name.toUpperCase().includes(q) || q.length > 2 && p.info.toUpperCase().includes(q)).sort((x, y) => nat(x.name, y.name)), N = [...b.nets.values()].filter((n) => n.name.toUpperCase().includes(q)).sort((x, y) => nat(x.name, y.name));
      if (P.length) out.push([T('Elementy'), P.length, P.slice(0, 40).map((p) => ({ t: p.name, d: p.info || T('Nóżki: {n}', { n: p.pins.length }), go: () => select(p.name, { from: 'list', part: p, as: 'part' }) }))]);
      if (N.length) out.push([T('Sieci'), N.length, N.slice(0, 40).map((n) => ({ t: n.name, d: T('Nóżki: {n}', { n: n.pins.length }), go: () => select(n.name, { from: 'list', as: 'net' }) }))]);
    }
    const d = doc.doc; let n = 0; const H = [];
    if (d && d.kind === 'pdf') { d.pages.forEach((p, i) => { for (const l of p.lines || []) { if (!l.up) l.up = l.s.toUpperCase(); let j = -1; while ((j = l.up.indexOf(q, j + 1)) >= 0) { n++; if (H.length < 400) H.push({ doc: d, p: i, l, i: j, j: j + q.length }); } } }); }
    if (n) { for (const h of H) h.q = quad(h.l, h.i, h.j); const ok = H.filter((h) => h.q); out.push([T('W dokumencie'), n, ok.slice(0, 200).map((h, i) => ({ t: h.l.s.length > 60 ? '…' + h.l.s.slice(Math.max(0, h.i - 20), h.j + 30) + '…' : h.l.s, d: T('Strona') + ' ' + (h.p + 1), go: () => { sel = null; hits = ok; showHit(i); brd.redraw(); } }))]); }
    renderRes(out); showSearch(true);
  }
  function renderRes(out) {
    const r = $('#res'); r.innerHTML = ''; found = [];
    for (const [title, n, list] of out) { const h = document.createElement('h3'); h.innerHTML = `${esc(title)} <small>${n}</small>`; r.appendChild(h); for (const it of list) { const e = document.createElement('button'); e.className = 'it'; e.innerHTML = `<b>${esc(it.t)}</b><small>${esc(it.d)}</small>`; const i = found.length; e.onclick = () => { mark(i); it.go(); }; it.e = e; found.push(it); r.appendChild(e); } }
    const d = doc.doc, p = document.createElement('p'); p.className = 'note'; p.textContent = d && d.kind === 'pdf' && d.done < d.pages.length ? T('Czytam strony: {a} z {b}', { a: d.done, b: d.pages.length }) : !out.length && $('#q').value.trim() ? (d && d.kind === 'pdf' && !d.chars ? T('Ten schemat to skan bez tekstu, więc nie da się w nim szukać.') : T('Nic nie znaleziono.')) : ''; if (p.textContent) r.appendChild(p);
  }
  function mark(i) { if (found[cursor] && found[cursor].e) found[cursor].e.classList.remove('on'); cursor = i; if (found[i]) { found[i].e.classList.add('on'); found[i].e.scrollIntoView({ block: 'nearest' }); } }
  $('#q').oninput = () => { clearTimeout(sT); sT = setTimeout(search, 140); };
  $('#q').onfocus = () => { if ($('#q').value.trim()) showSearch(true); };
  $('#q').onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); clearTimeout(sT); if (!found.length) search(); if (!found.length) return; const n = (cursor + (e.key === 'ArrowUp' || e.shiftKey ? -1 : 1) + found.length) % found.length; mark(n); if (e.key === 'Enter') { found[n].go(); showSearch(true); } } else if (e.key === 'Escape') { e.target.value = ''; showSearch(false); e.target.blur(); } };

  /* co wisi na sieci: kondensatory do masy, układy i elementy szeregowe prowadzące dalej */
  function around(net) {
    const ics = new Set(), next = [], seen = new Set(); let caps = 0;
    for (const p of net.pins) { const P = p.part; if (!P || seen.has(P)) continue; seen.add(P); if (P.pins.length > 4 && !/^P?(J|CN|TP|CON)/i.test(P.name)) { ics.add(P); continue; } if (P.pins.length !== 2) continue; const o = P.pins[0] === p ? P.pins[1] : P.pins[0]; if (o.gnd) { if (/^P?E?C\d/i.test(P.name)) caps++; } else if (!o.nc && o.net !== p.net && /^P?(R|L|F|FB|B|D|JP|PJP|RS|RP|XW|W|PL)\w*\d/i.test(P.name)) next.push({ p: P, net: o.net }); }
    return { ics: [...ics].sort((a, b) => b.pins.length - a.pins.length), next, caps };
  }
  function renderInfo() {
    const h = $('#info'); $('#toc').hidden = !!sel; if (!sel) {
      const rd = brd.doc || doc.doc, all = rec(rd), ks = Object.keys(all), b = brd.doc && brd.doc.b; h.innerHTML = docs.length ? `<p class="note">${T('Kliknij element, nóżkę albo nazwę sieci, żeby zobaczyć szczegóły.')}</p>` : '';
      const list = (title, items) => { if (!items.length) return; const t = document.createElement('h3'); t.textContent = title; h.appendChild(t); for (const [k, txt, cl] of items) { const e = document.createElement('button'); e.className = 'it'; e.innerHTML = `<b>${esc(k)}</b><small class="${cl || ''}">${esc(txt)}</small>`; e.onclick = () => select(k, { from: 'list' }); h.appendChild(e); } };
      list(T('Pomiary i notatki'), ks.map((k) => { const m = all[k]; return [k, MK.filter((q) => m[q]).map((q) => pretty(m, q)).concat(m.n || []).join(' · ') || T('Dobra płyta'), measured(m) ? judge(m) : '']; }));
      if (rd) { const w = document.createElement('div'); w.className = 'row mt'; const mk = (t, fn, off) => { const e = document.createElement('button'); e.className = 'btn sm'; e.textContent = t; e.disabled = !!off; e.onclick = fn; w.appendChild(e); }; mk(T('Zapisz do pliku'), () => exportRec(rd), !ks.length); mk(T('Wczytaj z pliku'), () => { $('#mIn').value = ''; $('#mIn').click(); }); if (ks.some((k) => measured(all[k]))) mk(T('Ustaw jako wzorzec'), () => { for (const k in all) for (const q of MK) if (all[k][q]) { all[k]['w' + q] = all[k][q]; delete all[k][q]; } saveRec(rd); renderInfo(); toast(T('Pomiary są teraz wzorcem dobrej płyty.')); }); h.appendChild(w); }
      if (b) list(T('Zasilania'), [...b.nets.values()].filter((n) => !n.gnd && n.pins.length > 1 && /^(\+|PP|VCC|VDD|VBAT|VIN|VCORE|B\+|AC_?IN|DC_?IN|\d+V)/i.test(n.name) && !/[_.-]?(FB|EN|PG|PGOOD|PWROK|ON|OFF|SENSE|SNS)\d*#?$/i.test(n.name)).sort((x, y) => y.pins.length - x.pins.length).slice(0, 24).map((n) => [n.name, T('Nóżki: {n}', { n: n.pins.length })]));
      renderToc(); return;
    }
    const { part, net, pin } = sel, d = doc.doc, side = (s) => (s === B.TOP ? T('Góra') : s === B.BOTTOM ? T('Dół') : T('Obie strony')); let x = `<div class="sh"><b>${esc(sel.name)}</b>${btn('iCopy', T('Kopiuj'), IC.copy)}</div>`;
    if (part) { x += `<p class="meta">${T('Element')} · ${side(part.side)}${part.info ? ' · ' + esc(part.info) : ''}</p>`; const ir = brd.doc && RI.role(part, brd.doc.b); if (ir) x += `<p class="role">${esc(ir.r[LANG === 'pl' ? 0 : 1])}${ir.chips.length ? ` · <small>${LANG === 'pl' ? 'typowo' : 'typical'}: ${esc(ir.chips.slice(0, 3).join(', '))}</small>` : ''}</p>`; } else if (net) x += `<p class="meta">${T('Sieć')} · ${T('Nóżki: {n}', { n: net.pins.length })}${net.nails.length ? ' · ' + T('Punkty pomiarowe: {n}', { n: net.nails.length }) : ''}</p>`; else if (brd.doc) x += `<p class="meta">${T('Nie ma tego na płycie.')}</p>`;
    if (!part) { const m = RP.explain(sel.name); if (m) x += `<p class="mean">${esc(m.t ? m.t[LANG === 'pl' ? 0 : 1] : [m.v ? String(m.v).replace('.', LANG === 'en' || LANG === 'zh' ? '.' : ',') + ' V' : '', { main: T('Główna gałąź zasilania'), rtc: 'RTC', s5: T('Zawsze obecne (S5)'), s3: T('Także w uśpieniu (S3)'), s0: T('Tylko po włączeniu (S0)') }[m.s] || ''].filter(Boolean).join(' · '))}</p>`; }
    if (d && d.kind === 'pdf') x += `<div class="hits"><span>${hits.length ? T('W schemacie: {n}', { n: (hit >= 0 ? hit + 1 + ' / ' : '') + hits.length }) + (hit >= 0 ? ` <small>${T('Strona')} ${hits[hit].p + 1}</small>` : '') : d.done < d.pages.length ? T('Czytam strony: {a} z {b}', { a: d.done, b: d.pages.length }) : d.chars ? T('Nie ma tego w schemacie.') : T('Ten schemat to skan bez tekstu, więc nie da się w nim szukać.')}</span>${hits.length ? btn('hP', T('Poprzednie'), IC.prev) + btn('hN', T('Następne'), IC.next) : ''}</div>`;
    const dev = part ? part.info.split(' · ')[0] : !net && /[A-Z]/i.test(sel.name) && /\d/.test(sel.name) && sel.name.length > 4 ? sel.name : ''; if (dev) x += `<button class="btn sm" id="iDs">${T('Szukaj datasheetu w internecie')}</button>`;
    if (net && brd.doc && net.pins.length < 600) { const q = around(net); if (q.next.length) x += `<div class="ar"><span>${T('Dalej przez')}</span>${q.next.slice(0, 12).map((e) => `<button class="lk" data-go="${esc(e.p.name)}" data-as="part">${esc(e.p.name)}</button> → <button class="lk" data-go="${esc(e.net)}" data-as="net">${esc(e.net)}</button>`).join('<br>')}</div>`; if (q.ics.length) x += `<div class="ar"><span>${T('Układy')}</span>${q.ics.slice(0, 16).map((p) => `<button class="lk" data-go="${esc(p.name)}" data-as="part">${esc(p.name)}</button>`).join(' ')}</div>`; if (q.caps) x += `<div class="ar"><span>${T('Kondensatory do masy: {n}', { n: q.caps })}</span></div>`; }
    const rd = brd.doc || d, kn = !part && net ? net.name : sel.name, M = (rec(rd) || {})[kn] || {}, inp = (k, l) => `<input data-m="${k}" value="${esc(M[k] || '')}" aria-label="${esc(l)}" maxlength="16" autocomplete="off">`;
    if (net) x += `<div class="ms"><span></span><b>${T('Pomiar')}</b><b>${T('Dobra płyta')}</b>${[['d', T('Dioda (mV)')], ['v', T('Napięcie (V)')], ['r', T('Rezystancja (Ω)')]].map(([k, l]) => `<label>${l}</label><i class="${cmp(M[k], M['w' + k], k)}">${inp(k, l + ', ' + T('Pomiar'))}</i>${inp('w' + k, l + ', ' + T('Dobra płyta'))}`).join('')}</div>`;
    x += `<label class="nt">${T('Notatka')}<textarea id="iNote" rows="2" maxlength="2000">${esc(M.n || '')}</textarea></label>`;
    if (part && part.pins.length) x += `<table><thead><tr><th>${T('Nóżka')}</th><th>${T('Sieć')}</th></tr></thead><tbody>${part.pins.slice(0, 3000).map((p) => `<tr data-pin="${p.id}" tabindex="0"${pin === p ? ' class="on"' : ''}><td>${esc(p.num)}${p.name ? ` <small>${esc(p.name)}</small>` : ''}</td><td class="${p.nc ? 'nc' : ''}">${esc(p.nc ? p.net || 'NC' : p.net)}</td></tr>`).join('')}</tbody></table>`;
    else if (net) x += `<table><thead><tr><th>${T('Element')}</th><th>${T('Nóżka')}</th></tr></thead><tbody>${net.pins.slice(0, 1500).map((p) => `<tr data-part="${p.part ? p.part.id : -1}" tabindex="0"${pin === p ? ' class="on"' : ''}><td>${esc(p.part ? p.part.name : '–')}${p.side && (brd.doc.dual || p.side !== brd.doc.side) ? ` <small>${side(p.side)}</small>` : ''}</td><td>${esc(p.num)}${p.name ? ` <small>${esc(p.name)}</small>` : ''}</td></tr>`).join('')}</tbody></table>`;
    h.innerHTML = x;
    $('#iCopy').onclick = async () => { try { if (android) window.PakerAndroid.copyText(sel.name); else await navigator.clipboard.writeText(sel.name); toast(T('Skopiowano')); } catch (e) { /* brak zgody na schowek */ } };
    if (hits.length && $('#hP')) { $('#hP').onclick = () => showHit(hit < 0 ? hits.length - 1 : hit - 1); $('#hN').onclick = () => showHit(hit + 1); }
    if ($('#iDs')) $('#iDs').onclick = () => openUrl('https://www.google.com/search?q=' + encodeURIComponent(dev + ' datasheet pdf'));
    const key = kn, put = (k, v) => { const o = rec(rd), m = o[key] || {}; v = v.trim(); if (v) m[k] = v; else delete m[k]; if (Object.keys(m).length) o[key] = m; else delete o[key]; saveRec(rd); };
    $('#iNote').onchange = (e) => put('n', e.target.value);
    for (const e of h.querySelectorAll('[data-m]')) { e.onchange = () => { put(e.dataset.m, e.value); const k = e.dataset.m.slice(-1), m = rec(rd)[key] || {}, i = h.querySelector(`[data-m="${k}"]`).parentNode; i.className = cmp(m[k], m['w' + k], k); }; e.onkeydown = (ev) => { if (ev.key === 'Enter') { const all = [...h.querySelectorAll('[data-m]')], q = all[all.indexOf(e) + 1]; e.blur(); if (q) q.focus(); } }; }
    for (const e of h.querySelectorAll('[data-go]')) e.onclick = () => select(e.dataset.go, { from: 'list', as: e.dataset.as });
    const row = (t) => { const r = t.closest('tr[data-pin],tr[data-part]'); if (!r) return; const b = brd.doc.b; if (r.dataset.pin) { const p = b.pins[r.dataset.pin]; if (p && !p.nc) select(p.net, { from: 'list', as: 'net', pin: p }); } else { const p = b.parts[r.dataset.part]; if (p) select(p.name, { from: 'list', as: 'part', part: p }); } };
    const tb = $('table', h); if (tb) { tb.onclick = (e) => row(e.target); tb.onkeydown = (e) => { if (e.key === 'Enter') row(e.target); }; }
  }
  function renderToc() {
    const h = $('#toc'), d = doc.doc; h.innerHTML = ''; h.hidden = !!sel; if (!d || !d.outline || !d.outline.length) return; h.innerHTML = `<h3>${T('Spis treści')}</h3>`; let n = 0;
    const add = (list, lv) => { for (const o of list) { if (n++ > 600) return; const e = document.createElement('button'); e.className = 'it'; e.style.paddingLeft = 12 + lv * 12 + 'px'; e.textContent = o.title; e.onclick = async () => { try { const D = typeof o.dest === 'string' ? await d.pdf.getDestination(o.dest) : o.dest; if (D) doc.goPage(typeof D[0] === 'number' ? D[0] : await d.pdf.getPageIndex(D[0])); } catch (x) { /* uszkodzona zakładka */ } }; h.appendChild(e); if (o.items && lv < 3) add(o.items, lv + 1); } }; add(d.outline, 0);
  }

  const COLS = ['name', 'diode', 'voltage', 'resistance', 'good_diode', 'good_voltage', 'good_resistance', 'note'], KEYS = ['d', 'v', 'r', 'wd', 'wv', 'wr', 'n'];
  function exportRec(d) {
    const q = (v) => (/[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v), o = rec(d), txt = '\ufeff' + [COLS.join(';')].concat(Object.keys(o).map((k) => [k].concat(KEYS.map((c) => o[k][c] || '')).map(q).join(';'))).join('\r\n') + '\r\n', name = d.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_ ().-]/gu, '_').slice(0, 80) + '-pomiary.csv', bytes = new TextEncoder().encode(txt);
    if (android) { let s = ''; for (const c of bytes) s += String.fromCharCode(c); window.PakerAndroid.saveFile(btoa(s), name, 'text/plain'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function importRec(d, txt) {
    const rows = []; let row = [''], q = false; txt = txt.replace(/^\ufeff/, ''); const sep = txt.split('\n')[0].includes(';') ? ';' : txt.split('\n')[0].includes('\t') ? '\t' : ',';
    for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c === '"') { if (txt[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else q = false; } else row[row.length - 1] += c; } else if (c === '"') q = true; else if (c === sep) row.push(''); else if (c === '\n') { rows.push(row); row = ['']; } else if (c !== '\r') row[row.length - 1] += c; } rows.push(row);
    const head = rows.shift().map((x) => x.trim().toLowerCase()); if (head[0] !== 'name') return -1; const o = rec(d); let n = 0;
    for (const r of rows) { const k = r[0].trim(); if (!k || k === '__proto__') continue; const m = o[k] || {}; KEYS.forEach((c, i) => { const j = head.indexOf(COLS[i + 1]), v = j < 0 ? '' : (r[j] || '').trim(); if (v) m[c] = v.slice(0, c === 'n' ? 2000 : 16); }); if (Object.keys(m).length) { o[k] = m; n++; } }
    saveRec(d); return n;
  }
  $('#mIn').onchange = async (e) => { const f = e.target.files[0], d = brd.doc || doc.doc; if (!f || !d) return; const n = importRec(d, await f.text()); renderInfo(); toast(n < 0 ? T('To nie jest plik z pomiarami.') : T('Wczytano: {n}', { n })); };

  /* ====================== pliki, karty, układ ====================== */
  function setLayout(l) { const has = { d: !!doc.doc, b: !!brd.doc }; if (l !== 'board' && !has.d) l = 'board'; if (l !== 'doc' && !has.b) l = 'doc'; layout = l; const p = $('#panes'); p.dataset.l = docs.length ? l : 'none'; $('#lay').hidden = !(has.d && has.b); for (const b of $('#lay').children) { b.classList.toggle('on', b.dataset.l === l); b.setAttribute('aria-pressed', b.dataset.l === l); } $('#start').hidden = !!docs.length || !$('#lib').hidden; if (!docs.length) renderRecent(); $('#side').hidden = $('#bSide').hidden = !docs.length; }
  function renderTabs() {
    const t = $('#tabs'); t.innerHTML = ''; for (const d of docs) { const on = doc.doc === d || brd.doc === d, e = document.createElement('div'); e.className = 'tab' + (on ? ' on' : ''); e.innerHTML = `<button role="tab" aria-selected="${on}" title="${esc(d.name)}"><i class="${d.kind === 'board' ? 'kb' : 'kd'}"></i><span>${esc(d.name)}</span></button><button class="x" aria-label="${esc(T('Zamknij'))}: ${esc(d.name)}">×</button>`; e.children[0].onclick = () => activate(d, true); e.children[1].onclick = () => closeDoc(d); t.appendChild(e); }
  }
  function activate(d, show) { const M = d.mate; if (M && docs.includes(M)) { const q = M.kind === 'board' ? brd : doc; if (q.doc !== M) { q.doc = M; sel = null; hits = []; hit = -1; q.resize(); q.redraw(); } } const p = d.kind === 'board' ? brd : doc; if (p.doc !== d) { p.doc = d; sel = null; hits = []; hit = -1; } if (show) setLayout(layout === 'split' && doc.doc && brd.doc ? 'split' : d.kind === 'board' ? 'board' : 'doc'); renderTabs(); syncSide(); $('#dInv').setAttribute('aria-pressed', prefs.invert); p.resize(); p.redraw(); renderInfo(); if (!$('#res').hidden) search(); }
  function closeDoc(d) { const i = docs.indexOf(d); if (i < 0) return; docs.splice(i, 1); d.closed = true; d.run = -1; if (d.hiTask) d.hiTask.cancel(); if (d.task) d.task.destroy(); const p = d.kind === 'board' ? brd : doc; if (p.doc === d) { p.doc = null; sel = null; hits = []; hit = -1; const n = docs.filter((o) => (o.kind === 'board') === (d.kind === 'board')).pop(); if (n) p.doc = n; } setLayout(layout); renderTabs(); syncSide(); doc.resize(); brd.resize(); doc.redraw(); brd.redraw(); showSearch(false); renderInfo(); }

  const why = (e, name) => { const c = e && e.code, i = (e && e.info) || {}; return name + ': ' + (c === 'unsupported' ? T('Format {f} nie jest jeszcze obsługiwany.', i) : c === 'unknown' ? T('Nieznany format pliku.') : c === 'asc' ? T('Brakuje pliku pins.asc. Zaznacz razem format.asc, pins.asc i nails.asc.') : c === 'password' || c === 'ziplocked' ? T('Ten plik jest zabezpieczony hasłem.') : c === 'net' ? T('Nie udało się pobrać pliku z GitHuba. Sprawdź połączenie i token.') : c === 'big' ? T('Plik jest za duży (limit {s}).', { s: '300 MB' }) : c === 'empty' ? T('W pliku nie ma żadnych elementów.') : T('Nie udało się odczytać pliku')); };
  const KEYS_ = { fz: ['fzkey', 44, (v) => B.parseKey(v), () => T('Ten plik FZ jest zaszyfrowany. Program nie zawiera klucza. Jeśli masz własny, wklej go tutaj (44 liczby szesnastkowe).')], xzz: ['xzzkey', 8, (v) => B.parseDesKey(v), () => T('Ten plik XZZ jest zaszyfrowany. Program nie zawiera klucza. Jeśli masz własny, wklej go tutaj (16 znaków szesnastkowych).')] };
  async function openBoard(name, bytes) {
    const K = { fz: B.parseKey(store.get('fzkey', '')), xzz: B.parseDesKey(store.get('xzzkey', '')) };
    for (;;) {
      try { return await B.parse(name, bytes, { fzKey: K.fz, xzzKey: K.xzz }); } catch (e) {
        const m = /^(fz|xzz)(key|bad)$/.exec(e.code || ''); if (!m) throw e; const [slot, len, parse, msg] = KEYS_[m[1]], bad = m[2] === 'bad', f = document.createElement('textarea'); f.rows = 4; f.spellcheck = false; f.value = bad ? store.get(slot, '') : '';
        const v = await ask(name, (bad ? T('Klucz nie pasuje do tego pliku.') + ' ' : '') + msg(), f); if (v == null) return null; K[m[1]] = parse(v); if (K[m[1]]) store.set(slot, v.trim()); else K[m[1]] = m[1] === 'fz' ? new Array(len).fill(0) : new Uint8Array(len);
      }
    }
  }
  async function unrar(name, bytes) {
    const { Archive } = await import('./libarchive/libarchive.js'); Archive.init({ workerUrl: new URL('libarchive/worker-bundle.js', document.baseURI).href }); const a = await Archive.open(new File([bytes], name)), out = []; let sum = 0;
    try { if (await a.hasEncryptedData()) throw { code: 'password' }; for (const { file, path } of await a.getFilesArray()) { if (!OPENS.test(file.name) || (sum += file.size) > MAX_FILE * 2) continue; const x = await file.extract(); out.push({ name: file.name, path: path + file.name, size: x.size, bytes: async () => new Uint8Array(await x.arrayBuffer()) }); } } finally { a.close(); }
    return out;
  }
  let busy = Promise.resolve();
  /* files: [{ name, size, bytes() }] – pliki otwierane po kolei, żeby okna z pytaniami się nie nakładały */
  const addFiles = (files) => (busy = busy.then(() => addNow(files)).catch(() => {}));
  async function addNow(files) {
    const errs = [], asc = {}; files = files.slice(); let lastD = null, lastB = null; document.body.classList.add('busy');
    for (let fi = 0; fi < files.length; fi++) {
      const f = files[fi]; try {
        if (f.size > MAX_FILE) throw { code: 'big' }; const bytes = await f.bytes(), kind = B.detect(f.name, bytes), low = f.name.toLowerCase(); let d = null;
        const rawCopy = (bytes.length <= 100 * 1024 * 1024 && kind !== 'zip' && kind !== 'archive' && kind !== 'asc') ? (kind === 'pdf' ? bytes.slice() : bytes) : null;
        if (kind === 'asc') { const k = /(format|pins|nails|parts|nets)\.asc$/.exec(low); asc[k ? k[1] + '.asc' : 'pins.asc'] = bytes; asc.name = asc.name || f.name; continue; }
        if (kind === 'zip' || kind === 'archive') { const l = (await (kind === 'zip' ? B.unzip(bytes) : unrar(f.name, bytes))).filter((x) => OPENS.test(x.name) && !/^\._/.test(x.name) && !/__MACOSX/.test(x.path)); if (!l.length) throw { code: 'unknown' }; const S = l.filter((x) => !/\.(zip|rar|7z)$/i.test(x.name)); if (S.length > 6) { lib = S.map((x) => ({ name: x.name, dir: x.path.slice(0, -x.name.length), size: x.size, bytes: x.bytes })); libFrom = f.name; openLib(true); } else files.push(...S); continue; }
        if (kind === 'pdf') d = await openPdf(f.name, bytes);
        else if (kind === 'image') { const bmp = await createImageBitmap(new Blob([bytes])); d = { kind: 'image', name: f.name, pages: [{ x: 0, y: 0, w: bmp.width, h: bmp.height, lo: bmp, lines: [] }], view: { s: 1, ox: 0, oy: 0 }, fresh: true }; }
        else { const b = await openBoard(f.name, bytes); if (b) d = mkBoard(f.name, b); }
        if (!d) continue; if (rawCopy) { d.raw = rawCopy; d.fname = f.name; } d.id = uid++; docs.push(d); if (d.kind === 'board') lastB = d; else lastD = d;
      } catch (e) { errs.push(why(e, f.name)); }
    }
    if (asc.name) try { const d = mkBoard(/^(format|pins|nails)\.asc$/i.test(asc.name) ? 'ASC' : asc.name, B.parseAscSet(asc)); d.id = uid++; docs.push(d); lastB = d; } catch (e) { errs.push(why(e, asc.name)); }
    document.body.classList.remove('busy'); showErr(errs); if (!lastD && !lastB) return;
    if (lastD && lastB) { lastD.mate = lastB; lastB.mate = lastD; }
    if (lastD) { doc.doc = lastD; } if (lastB) brd.doc = lastB; sel = null; hits = []; hit = -1;
    const narrow = matchMedia('(max-width:760px)').matches; openLib(false); setLayout(doc.doc && brd.doc && !narrow ? 'split' : lastB && !lastD ? 'board' : 'doc');
    renderTabs(); syncSide(); $('#dInv').setAttribute('aria-pressed', prefs.invert); doc.resize(); brd.resize(); renderInfo(); fix.refresh();
    for (const d of docs) if (d.kind === 'pdf' && !d.run) indexPdf(d);
  }
  function mkBoard(name, b) { const top = b.parts.filter((p) => p.side === B.TOP).length, bot = b.parts.filter((p) => p.side === B.BOTTOM).length; return { kind: 'board', name, b, side: bot > top * 3 ? B.BOTTOM : B.TOP, rot: 0, view: { s: 1, ox: 0, oy: 0 }, fresh: true }; }
  const wrap = (fs) => [...fs].map((f) => ({ name: f.name, size: f.size, bytes: async () => new Uint8Array(await f.arrayBuffer()) }));

  /* ====================== biblioteka: folder ze schematami i płytami ====================== */
  const OPENS = /\.(pdf|png|jpe?g|webp|brd2?|bdv|bvr?|asc|cad|gcd|cst|fz|cae|tvw|pcb|zip|rar|7z)$/i, isDoc = (n) => /\.(pdf|png|jpe?g|webp)$/i.test(n);
  let lib = null, libFrom = '', groups = null, src = 0, disk = null;
  /* GitHub: publiczny katalog otwartych projektów i repozytoria użytkownika. Pliki czytamy do pamięci, nic nie trafia na dysk. */
  const secret = { get: async () => { try { return JSON.parse(desktop ? await window.paker.secret() || '[]' : (android ? localStorage : sessionStorage).getItem('paker-schematics-gh') || '[]'); } catch (e) { return []; } }, set: async (v) => { const s = JSON.stringify(v); if (desktop) await window.paker.secret(s); else (android ? localStorage : sessionStorage).setItem('paker-schematics-gh', s); } };
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/'), auth = (t, a) => Object.assign({ Accept: a }, t ? { Authorization: 'Bearer ' + t } : {});
  async function pull(url, headers) { let r; try { r = await fetch(url, { headers: headers || {}, cache: 'no-store', referrerPolicy: 'no-referrer' }); } catch (e) { throw { code: 'net' }; } if (!r.ok) throw { code: 'net', status: r.status }; return new Uint8Array(await r.arrayBuffer()); }
  const ghFile = (g, path) => { const i = path.lastIndexOf('/'); return { name: path.slice(i + 1), dir: g.repo + (i > 0 ? '/' + path.slice(0, i) : ''), size: 0, bytes: () => pull(`https://api.github.com/repos/${enc(g.repo)}/contents/${enc(path)}`, auth(g.token, 'application/vnd.github.raw+json')) }; };
  async function repoFiles(g) {
    /* jeśli repo ma index.json (z tools/build-index.js) – bierzemy listę stamtąd: unosi duże repo i pozwala wybrać pliki */
    try { const m = await fetch(`https://api.github.com/repos/${enc(g.repo)}/contents/index.json`, { headers: auth(g.token, 'application/vnd.github.raw+json'), cache: 'no-store', referrerPolicy: 'no-referrer' }); if (m.ok) { const j = JSON.parse(await m.text()); if (j && Array.isArray(j.files)) return j.files.filter((f) => f && typeof f.path === 'string' && OPENS.test(f.path)).map((f) => ghFile(g, f.path)); } } catch (e) { /* brak indeksu albo zły JSON – użyjemy drzewa repo */ }
    const r = await fetch(`https://api.github.com/repos/${enc(g.repo)}/git/trees/HEAD?recursive=1`, { headers: auth(g.token, 'application/vnd.github+json'), cache: 'no-store', referrerPolicy: 'no-referrer' }).catch(() => ({ ok: false, status: 0 })); if (!r.ok) throw { status: r.status }; const j = await r.json();
    return j.tree.filter((f) => f.type === 'blob' && OPENS.test(f.path)).map((f) => { const i = f.path.lastIndexOf('/'); return { name: f.path.slice(i + 1), dir: g.repo + (i > 0 ? '/' + f.path.slice(0, i) : ''), size: f.size, bytes: () => pull(`https://api.github.com/repos/${enc(g.repo)}/git/blobs/${f.sha}`, auth(g.token, 'application/vnd.github.raw+json')) }; });
  }
  async function openGit() {
    const out = [], bad = [], mine = await secret.get(); lib = []; libFrom = 'GitHub'; groups = null; $('#lr').innerHTML = `<p class="note">${T('Pobieram listę…')}</p>`;
    for (const g of mine) try { out.push(...await repoFiles(g)); } catch (e) { bad.push(g.repo + ': ' + (e.status === 401 ? T('Token jest nieprawidłowy lub wygasł.') : e.status === 404 ? T('Nie ma takiego repozytorium albo token nie ma do niego dostępu.') : e.status === 403 || e.status === 429 ? T('GitHub ograniczył liczbę zapytań. Spróbuj za godzinę albo dodaj token.') : T('Brak połączenia z GitHubem.'))); }
    try { for (const c of await (await fetch('catalog.json')).json()) for (const [name, p] of c.files) out.push({ name, dir: c.repo + ' · ' + c.license, size: 0, bytes: () => pull(`https://raw.githubusercontent.com/${enc(c.repo)}/${c.ref}/${enc(p)}`) }); } catch (e) { /* katalog jest dodatkiem */ }
    if (src !== 1) return; lib = out; groups = null; showErr(bad); renderLib();
  }
  async function repoDlg() {
    const l = await secret.get(), f = document.createElement('div'); f.tabIndex = -1; f.className = 'rp'; const draw = () => { f.innerHTML = l.map((g, i) => `<div class="rr"><b>${esc(g.repo)}</b>${g.token ? '<small>token</small>' : ''}<button type="button" class="lk" data-c="${i}">${T('Kopiuj adres')}</button><button type="button" class="lk" data-i="${i}">${T('Usuń')}</button></div>`).join('') + `<label>${T('Repozytorium (właściciel/nazwa)')}<input id="rN" autocomplete="off" spellcheck="false" placeholder="jan/schematy"></label><label>${T('Token – tylko dla prywatnego')}<input id="rT" type="password" autocomplete="off"></label><p class="note">${T('Token utwórz na GitHubie jako „fine-grained”, z odczytem (Contents: Read-only) tylko tego jednego repozytorium. Do dzielenia się własnymi schematami daj temu repozytorium zapis (Contents: Read and write).')}</p>`; };
    draw(); f.onclick = (e) => { const d = e.target.dataset; if (d.c) copyText('https://github.com/' + l[+d.c].repo); else if (d.i) { l.splice(+d.i, 1); draw(); } };
    Object.defineProperty(f, 'value', { get: () => [$('#rN', f).value, $('#rT', f).value] }); const v = await ask(T('Repozytoria'), T('Program pokaże schematy i płyty z tych repozytoriów. Pliki są czytane prosto z GitHuba i znikają po zamknięciu.'), f); if (v == null) return;
    const repo = v[0].trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$|\/+$/g, ''); if (repo) { if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast(T('Wpisz nazwę w postaci właściciel/nazwa.')); return; } const i = l.findIndex((g) => g.repo.toLowerCase() === repo.toLowerCase()), g = { repo, token: v[1].trim() }; if (i < 0) l.push(g); else l[i] = g; } await secret.set(l); setSrc(1);
  }
  function b64(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  /* paczka „.schem": zwykły ZIP bez kompresji (store) z parą schemat+płyta w środku; program i tak otwiera go po zawartości */
  function crc32(u) { let c = ~0; for (let i = 0; i < u.length; i++) { c ^= u[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return (~c) >>> 0; }
  function zipStore(entries) {
    const enc = new TextEncoder(), u16 = (n) => [n & 255, (n >> 8) & 255], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    const parts = [], central = []; let off = 0;
    for (const e of entries) {
      const nm = enc.encode(e.name), sz = e.bytes.length, crc = crc32(e.bytes);
      const lh = Uint8Array.from([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0)]);
      parts.push(lh, nm, e.bytes);
      central.push(Uint8Array.from([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
      off += lh.length + nm.length + sz;
    }
    let cLen = 0; for (const c of central) cLen += c.length;
    const eocd = Uint8Array.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length), ...u32(cLen), ...u32(off), ...u16(0)]);
    const all = parts.concat(central, [eocd]); let total = 0; for (const a of all) total += a.length;
    const out = new Uint8Array(total); let p = 0; for (const a of all) { out.set(a, p); p += a.length; } return out;
  }
  const saveBytes = (name, bytes) => { if (android) { window.PakerAndroid.saveFile(b64(bytes), name, 'application/octet-stream'); return; } const u = document.createElement('a'); u.href = URL.createObjectURL(new Blob([bytes])); u.download = name; document.body.appendChild(u); u.click(); u.remove(); setTimeout(() => URL.revokeObjectURL(u.href), 4000); };
  async function ghApi(url, g, body, method) {
    const h = auth(g.token, 'application/vnd.github+json'); if (body) h['Content-Type'] = 'application/json';
    let r; try { r = await fetch(url, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', referrerPolicy: 'no-referrer' }); } catch (e) { throw { status: 0 }; }
    if (!r.ok) { let m; try { m = (await r.json()).message; } catch (e) { /* bez treści */ } throw { status: r.status, message: m }; }
    return r.json();
  }
  /* wysyłka do WŁASNEGO repozytorium użytkownika (Git Data API: blob → tree → commit → ref) */
  async function ghUpload(g, files, folder) {
    const base = 'https://api.github.com/repos/' + enc(g.repo), pre = folder ? folder.replace(/^\/+|\/+$/g, '') + '/' : '';
    const repo = await ghApi(base, g), br = repo.default_branch || 'main';
    const ref = await ghApi(base + '/git/ref/heads/' + enc(br), g), parent = ref.object.sha;
    const head = await ghApi(base + '/git/commits/' + parent, g), tree = [];
    for (const f of files) { const bl = await ghApi(base + '/git/blobs', g, { content: b64(f.bytes), encoding: 'base64' }); tree.push({ path: pre + f.name, mode: '100644', type: 'blob', sha: bl.sha }); }
    try { const r = await fetch(base + '/contents/index.json', { headers: auth(g.token, 'application/vnd.github.raw+json'), cache: 'no-store', referrerPolicy: 'no-referrer' }); if (r.ok) { const j = JSON.parse(await r.text()); if (j && Array.isArray(j.files)) { const have = new Set(j.files.map((x) => x.path)); let add = 0; for (const f of files) { const p = pre + f.name; if (!have.has(p)) { j.files.push({ path: p }); add++; } } if (add) { const bl = await ghApi(base + '/git/blobs', g, { content: b64(new TextEncoder().encode(JSON.stringify(j, null, 1) + '\n')), encoding: 'base64' }); tree.push({ path: 'index.json', mode: '100644', type: 'blob', sha: bl.sha }); } } } } catch (e) { /* bez index.json biblioteka i tak znajdzie pliki po drzewie */ }
    const nt = await ghApi(base + '/git/trees', g, { base_tree: head.tree.sha, tree });
    const nc = await ghApi(base + '/git/commits', g, { message: T('Dodano schematy przez Schematy by Paker'), tree: nt.sha, parents: [parent] });
    await ghApi(base + '/git/refs/heads/' + enc(br), g, { sha: nc.sha }, 'PATCH');
    return 'https://github.com/' + g.repo;
  }
  async function shareDlg(files) {
    const l = (await secret.get()).filter((g) => g.token); if (!l.length) { toast(T('Najpierw dodaj swoje repozytorium z tokenem do zapisu (Repozytoria).')); return repoDlg(); }
    const f = document.createElement('div'); f.className = 'rp';
    f.innerHTML = `<label>${T('Repozytorium')}<select id="sR">${l.map((g, i) => `<option value="${i}">${esc(g.repo)}</option>`).join('')}</select></label><label>${T('Folder (opcjonalnie)')}<input id="sF" autocomplete="off" spellcheck="false"></label><div class="rr" style="display:block">${files.map((x) => esc(x.name)).join('<br>')}</div><p class="note">${T('Pliki trafią do Twojego repozytorium na GitHubie. Token musi mieć prawo zapisu (Contents: Read and write). Odpowiadasz za prawa do tego, co udostępniasz.')}</p>`;
    $('#sF', f).value = (files.find((x) => isDoc(x.name)) || files[0]).name.replace(/\.[^.]+$/, '');
    Object.defineProperty(f, 'value', { get: () => [+$('#sR', f).value, $('#sF', f).value.trim()] });
    const v = await ask(T('Podziel się schematem'), T('Wyślij wybrane pliki do swojego repozytorium, żeby inni mieli do nich wgląd.'), f); if (v == null) return;
    const g = l[v[0]]; toast(T('Wysyłam na GitHub…'));
    try { await ghUpload(g, files, v[1]); toast(T('Wysłano do {r}', { r: g.repo })); if (src === 1) openGit(); }
    catch (e) { toast(e.status === 401 || e.status === 403 ? T('Token nie ma prawa zapisu do tego repozytorium.') : e.status === 404 ? T('Nie ma takiego repozytorium albo token nie ma do niego dostępu.') : e.status === 409 || e.status === 422 ? T('GitHub odrzucił wysyłkę. Spróbuj ponownie.') : T('Nie udało się wysłać na GitHub.')); }
  }
  /* ====================== biblioteka: dowolny publiczny link ====================== */
  const links = { get: async () => { try { return JSON.parse(localStorage.getItem('paker-schematics-links') || '[]'); } catch (e) { return []; } }, set: async (v) => { try { localStorage.setItem('paker-schematics-links', JSON.stringify(v)); } catch (e) { /* prywatny tryb przeglądarki */ } } };
  /* zamiana „linku do udostępniania" na bezpośredni plik */
  function toDirect(u) {
    try { const x = new URL(u);
      if (/(^|\.)drive\.google\.com$/.test(x.hostname)) { const m = x.pathname.match(/\/file\/d\/([^/]+)/); const id = (m && m[1]) || x.searchParams.get('id'); if (id) return 'https://drive.google.com/uc?export=download&id=' + id; }
      if (/(^|\.)docs\.google\.com$/.test(x.hostname)) { const m = x.pathname.match(/\/d\/([^/]+)/); const id = (m && m[1]) || x.searchParams.get('id'); if (id) return 'https://drive.google.com/uc?export=download&id=' + id; }
      if (/(^|\.)dropbox\.com$/.test(x.hostname)) { x.searchParams.set('dl', '1'); return x.href; }
      if (x.hostname === 'github.com') { const m = x.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/); if (m) return 'https://raw.githubusercontent.com/' + m[1] + '/' + m[2] + '/' + m[3]; }
      return u;
    } catch (e) { return u; }
  }
  const urlName = (u) => { try { const p = new URL(u).pathname.replace(/\/+$/, ''), n = decodeURIComponent(p.slice(p.lastIndexOf('/') + 1)); return /\.[a-z0-9]+$/i.test(n) ? n : ''; } catch (e) { return ''; } };
  const urlHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'link'; } };
  /* na komputerze pobiera główny proces (bez CORS), w przeglądarce/Androidzie zwykły fetch */
  async function fetchUrl(u) { if (desktop && window.paker.net) { const r = await window.paker.net(u); if (!r || r.status !== 200 || !r.bytes) throw { code: 'net', status: r && r.status }; const b = r.bytes instanceof Uint8Array ? r.bytes : new Uint8Array(r.bytes); b.sent = r.name || ''; return b; } return pull(u); }
  async function openLinks() {
    const list = await links.get(), out = [], bad = []; lib = []; libFrom = T('Linki'); groups = null; $('#lr').innerHTML = `<p class="note">${T('Pobieram listę…')}</p>`;
    for (const it of list) { const url = it.url; try {
      const bytes = await fetchUrl(url), isJson = /\.json($|[?#])/i.test(url) || bytes[0] === 0x7b; let man = null;
      if (isJson) try { man = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { man = null; }
      if (man && Array.isArray(man.files)) { for (const f of man.files) { const raw = f && (f.path || f.url); if (typeof raw !== 'string') continue; const fu = /^https?:/i.test(raw) ? toDirect(raw) : new URL(raw, url).href, nm = (typeof f.name === 'string' && f.name) || urlName(fu) || raw.split('/').pop(); if (!OPENS.test(nm)) continue; out.push({ name: nm, dir: man.title || urlHost(url), size: 0, bytes: () => fetchUrl(fu) }); } }
      else { const nm = urlName(url) || bytes.sent; if (!nm || !OPENS.test(nm)) { bad.push(urlHost(url) + ': ' + T('Pod tym adresem nie ma schematu ani płyty.')); continue; } out.push({ name: nm, dir: urlHost(url), size: bytes.length, bytes: async () => bytes }); }
    } catch (e) { bad.push(urlHost(url) + ': ' + (e.status === 404 ? T('Nie ma takiego pliku pod tym adresem.') : T('Nie udało się pobrać spod adresu: {u}', { u: urlHost(url) }))); } }
    if (src !== 2) return; lib = out; groups = null; showErr(bad); renderLib();
  }
  async function linkDlg() {
    const l = await links.get(), f = document.createElement('div'); f.tabIndex = -1; f.className = 'rp';
    const draw = () => { f.innerHTML = l.map((g, i) => `<div class="rr"><b>${esc(g.url)}</b><button type="button" class="lk" data-i="${i}">${T('Usuń')}</button></div>`).join('') + `<label>${T('Adres pliku lub index.json')}<input id="kU" autocomplete="off" spellcheck="false" placeholder="https://…/index.json"></label><p class="note">${T('Program pokaże schematy i płyty spod tych adresów. Podaj bezpośredni link do pliku albo do index.json ze spisem. Publiczne linki Dysku Google i Dropbox działają najlepiej w aplikacji na komputer.')}</p>`; };
    draw(); f.onclick = (e) => { if (e.target.dataset.i) { l.splice(+e.target.dataset.i, 1); draw(); } };
    Object.defineProperty(f, 'value', { get: () => $('#kU', f).value });
    const v = await ask(T('Publiczne linki'), T('Dodaj adresy, spod których program ma czytać schematy. Pliki nie są kopiowane — czytane są wprost z sieci.'), f); if (v == null) return;
    const raw = (v || '').trim(); if (raw) { if (!/^https?:\/\//i.test(raw)) { toast(T('To nie jest poprawny adres.')); return; } const url = toDirect(raw); if (!l.some((g) => g.url === url)) l.push({ url }); } await links.set(l); setSrc(2);
  }
  /* ====================== biblioteka: Dysk Google (tylko komputer) ====================== */
  let gdUser = '', gdState = 'load';
  const gdWhy = (c) => (c === 'client' ? T('Google nie rozpoznaje tego identyfikatora klienta.') : c === 'auth' ? T('Sesja Google wygasła. Zaloguj się ponownie.') : c === 'login' ? T('Nie udało się zalogować do Google.') : c === 'full' ? T('Brak miejsca na Dysku Google.') : T('Nie udało się połączyć z Dyskiem Google.'));
  async function gd(...a) { const r = await gdrive(...a); if (r.error) throw { code: r.error }; return r.ok; }
  function drawDrive(r) {
    const p = (t) => { const e = document.createElement('p'); e.className = 'note'; e.textContent = t; r.appendChild(e); return e; }, b = (t, f, c) => { const e = document.createElement('button'); e.className = c || 'btn pri sm'; e.textContent = t; e.onclick = f; return e; };
    if (gdState === 'load') { p(T('Pobieram listę…')); return; }
    if (gdState === 'wait') { p(T('Dokończ logowanie w przeglądarce…')).append(' ', b(T('Anuluj'), () => gdrive('cancel'), 'lk')); return; }
    if (gdState === 'net') { p('').append(b(T('Spróbuj ponownie'), openDrive)); return; }
    p(T('Program założy na Twoim Dysku folder „{n}” i będzie w nim trzymał wysłane schematy. Ma dostęp tylko do plików, które sam tam wysłał.', { n: NAME }));
    if (gdState === 'client') { p(T('Potrzebny jest identyfikator klienta z Google Cloud: typ „Aplikacja na komputer”, włączone Google Drive API.')); p('').append(b(T('Wpisz identyfikator klienta'), clientDlg)); return; }
    p('').append(b(T('Zaloguj się do Google'), loginDrive), ...(gdState === 'own' ? [' ', b(T('Wpisz identyfikator klienta'), clientDlg, 'btn sm')] : []));
  }
  async function openDrive() {
    gdUser = ''; gdState = 'load'; lib = []; libFrom = T('Dysk Google'); groups = null; $('#lSend').hidden = $('#lOpen').hidden = true; showErr([]); renderLib();
    let out = [], user = '', state = 'login', bad = [];
    try { const s = await gd('status'); if (!s.client) state = 'client'; else if (!s.user) state = s.builtin ? 'login' : 'own'; else { out = (await gd('list')).filter((f) => OPENS.test(f.name)).map((f) => ({ name: f.name, dir: '', size: f.size, bytes: () => gd('read', f.id) })); user = s.user; } } catch (e) { state = e.code === 'auth' ? 'login' : e.code === 'client' ? 'client' : 'net'; bad = [gdWhy(e.code)]; }
    if (src !== 3) return; gdUser = user; gdState = state; lib = out; groups = null; $('#lSend').hidden = $('#lOpen').hidden = !user; showErr(bad); renderLib();
  }
  async function loginDrive() {
    gdState = 'wait'; showErr([]); renderLib(); let bad = '';
    try { await gd('login', T('Zalogowano. Możesz wrócić do programu.')); } catch (e) { if (e.code !== 'cancel') bad = gdWhy(e.code); }
    if (src === 3) { await openDrive(); if (bad && src === 3) showErr([bad]); }
  }
  async function clientDlg() {
    const f = document.createElement('div'); f.tabIndex = -1; f.className = 'rp'; f.innerHTML = '<label>Client ID<input id="gI" autocomplete="off" spellcheck="false" placeholder="….apps.googleusercontent.com"></label><label>Client secret<input id="gS" type="password" autocomplete="off"></label>';
    Object.defineProperty(f, 'value', { get: () => [$('#gI', f).value, $('#gS', f).value] });
    const v = await ask(T('Identyfikator klienta Google'), T('Potrzebny jest identyfikator klienta z Google Cloud: typ „Aplikacja na komputer”, włączone Google Drive API.'), f); if (v == null) return;
    try { await gd('client', v[0], v[1]); openDrive(); } catch (e) { toast(T('To nie jest poprawny identyfikator klienta.')); }
  }
  async function sendDrive(files) { toast(T('Wysyłam na Dysk Google…')); $('#lSend').disabled = true; try { await gd('send', files, NAME); toast(T('Wysłano na Dysk Google')); if (src === 3) await openDrive(); } catch (e) { if (src === 3) { if (e.code === 'auth') await openDrive(); showErr([gdWhy(e.code)]); } else toast(gdWhy(e.code)); } $('#lSend').disabled = false; }
  async function shareDrive() {
    const warn = T('Każdy, kto dostanie link, zobaczy wszystkie pliki z tego folderu, także wysłane później. Odpowiadasz za prawa do tego, co udostępniasz.'), b = $('#lOpen'); b.disabled = true;
    try {
      let a = await gd('shared');
      if (!a) { const f = document.createElement('div'); f.tabIndex = -1; f.className = 'rp'; if (await ask(T('Udostępnij folder'), warn, Object.assign(f, { value: 1 })) == null) return; a = await gd('share', NAME); }
      const f = document.createElement('div'); f.tabIndex = -1; f.className = 'rp'; f.value = 1;
      f.innerHTML = [['index', T('Adres dla programu – do wklejenia w „Linki”')], ['folder', T('Folder w przeglądarce')]].map(([k, t]) => `<p class="note">${t}</p><div class="rr"><b>${esc(a[k])}</b><button type="button" class="lk" data-c="${k}">${T('Kopiuj adres')}</button></div>`).join('') + `<p class="note"><button type="button" class="lk" data-x="1">${T('Przestań udostępniać')}</button></p>`;
      let stop = false; f.onclick = (e) => { const d = e.target.dataset; if (d.c) copyText(a[d.c]); else if (d.x) { stop = true; $('#dlg').close(); } };
      await ask(T('Udostępnij folder'), warn, f); if (stop) { await gd('unshare'); toast(T('Folder nie jest już udostępniony.')); }
    } catch (e) { if (e.code === 'auth') await openDrive(); showErr([gdWhy(e.code)]); } finally { b.disabled = false; }
  }
  function setSrc(n) { if (src === 0 && n !== 0) disk = [lib, libFrom]; src = n; for (const b of $('#lSrc').children) { b.classList.toggle('on', +b.dataset.g === n); b.setAttribute('aria-pressed', +b.dataset.g === n); } $('#lPick').hidden = n !== 0; $('#lRepo').hidden = n !== 1; $('#lShare').hidden = n !== 1; $('#lLink').hidden = n !== 2; $('#lSend').hidden = $('#lOpen').hidden = true; if (gdrive && n !== 3) gdrive('cancel'); showErr([]); if (n === 1) openGit(); else if (n === 2) openLinks(); else if (n === 3) openDrive(); else { [lib, libFrom] = disk || [null, '']; groups = null; renderLib(); } }
  /* wspólny rdzeń nazwy: „NM-B601 boardview.brd” i „NM-B601_Schematic.pdf” to para */
  const stem = (n) => n.toLowerCase().replace(/\.[^.]+$/, '').replace(/board\s*-?_?view|schematics?|schemat|schem|sch(?![a-z])|\bbrd\b|diagram/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
  function group() {
    const m = new Map(), dirs = new Map(); for (const f of lib) { const k = stem(f.name) || f.name.toLowerCase(), g = m.get(k) || { k, doc: [], brd: [], name: f.name.replace(/\.[^.]+$/, ''), dir: f.dir }; (isDoc(f.name) ? g.doc : g.brd).push(f); m.set(k, g); if (!dirs.has(f.dir)) dirs.set(f.dir, []); dirs.get(f.dir).push(f); }
    /* folder z dokładnie jedną płytą i jednym schematem też jest parą */
    for (const l of dirs.values()) { const a = l.filter((f) => isDoc(f.name)), b = l.filter((f) => !isDoc(f.name) && !/\.(asc|zip|rar|7z)$/i.test(f.name)); if (l[0].dir && a.length === 1 && b.length === 1) { const x = m.get(stem(b[0].name)), y = m.get(stem(a[0].name)); if (x && y && x !== y && !x.doc.length && y.doc.length === 1 && !y.brd.length) { x.doc.push(a[0]); m.delete(y.k); } } }
    groups = [...m.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); for (const g of groups) g.s = (g.doc.concat(g.brd).map((f) => f.dir + f.name).join(' ')).toLowerCase();
  }
  function openGroup(g) { const asc = g.brd.filter((f) => /\.asc$/i.test(f.name)), b = asc.length ? lib.filter((f) => f.dir === asc[0].dir && /\.asc$/i.test(f.name)) : g.brd.slice(0, 1), d = g.doc.slice().sort((x, y) => y.size - x.size).slice(0, 1); addFiles(d.concat(b)); }
  function openLib(on) { $('#lib').hidden = !on; $('#bLib').setAttribute('aria-pressed', on); $('#start').hidden = on || !!docs.length; if (on) { groups = null; renderLib(); if (lib) $('#lq').focus(); } }
  function renderLib() {
    const r = $('#lr'); r.innerHTML = ''; if (src === 3 && !gdUser) { drawDrive(r); return; } if (!lib) { r.innerHTML = `<p class="note">${T('Wskaż folder ze schematami i płytami. Program znajdzie pliki także w podfolderach i połączy schemat z płytą po nazwie.')}</p>`; return; } if (!groups) group();
    const q = $('#lq').value.trim().toLowerCase().split(/\s+/).filter(Boolean), hit = groups.filter((g) => q.every((w) => g.s.includes(w))), info = document.createElement('p'); info.className = 'note'; info.textContent = (libFrom ? libFrom + ' · ' : '') + T('Pozycje: {n}', { n: hit.length }); r.appendChild(info);
    if (src === 3) { const b = document.createElement('button'); b.className = 'lk'; b.textContent = T('Wyloguj'); b.onclick = async () => { await gdrive('logout'); if (src === 3) openDrive(); }; info.append(' · ', T('Zalogowano: {u}', { u: gdUser }), ' · ', b); if (!lib.length) { const e = document.createElement('p'); e.className = 'note'; e.textContent = T('Na Dysku nie ma jeszcze schematów. Użyj „Wyślij pliki”.'); r.appendChild(e); } }
    for (const g of hit.slice(0, 300)) { const e = document.createElement('button'); e.className = 'it'; e.innerHTML = `<span><b>${esc(g.name)}</b><small class="path">${esc(g.dir || '')}</small></span><span class="kinds">${g.doc.length ? `<i class="kd"></i>${T('Schemat')}` : ''} ${g.brd.length ? `<i class="kb"></i>${T('Płyta')}` : ''}</span>`; e.onclick = () => openGroup(g); r.appendChild(e); }
    if (hit.length > 300) { const m = document.createElement('p'); m.className = 'note'; m.textContent = T('Wpisz więcej, żeby zawęzić listę.'); r.appendChild(m); }
  }
  const fromDesk = (l) => l.map((f) => ({ name: f.name, dir: f.dir, size: f.size, bytes: async () => { const x = await window.paker.read(f.id); if (!x) throw { code: 'gone' }; return new Uint8Array(x); } }));
  const setDesk = (o) => { if (!o || src) return; lib = fromDesk(o.files); libFrom = o.name; groups = null; if (!$('#lib').hidden) renderLib(); };
  $('#bLib').onclick = async () => { const on = $('#lib').hidden; openLib(on); if (on && !lib && !src && desktop) setDesk(await window.paker.library(false)); };
  $('#lSrc').onclick = (e) => { const g = e.target.dataset.g; if (g != null && +g !== src) setSrc(+g); }; $('#lRepo').onclick = repoDlg; $('#lLink').onclick = linkDlg; $('#lOpen').onclick = shareDrive; $('#lSend').onclick = () => { $('#gdIn').value = ''; $('#gdIn').click(); }; setSrc(0);
  $('#gdIn').onchange = async (e) => { const l = [...e.target.files].filter((f) => OPENS.test(f.name) && f.size <= MAX_FILE), files = []; if (!l.length) { if (e.target.files.length) toast(T('Można wysłać tylko schematy i płyty.')); return; } for (const f of l) files.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); sendDrive(files); };
  $('#lX').onclick = () => openLib(false); let lT = 0; $('#lq').oninput = () => { clearTimeout(lT); lT = setTimeout(renderLib, 90); };
  $('#lPick').onclick = async () => { if (desktop) setDesk(await window.paker.library(true)); else $('#dIn').click(); };
  $('#lShare').onclick = () => { $('#shIn').value = ''; $('#shIn').click(); };
  $('#shIn').onchange = async (e) => { const l = [...e.target.files].filter((f) => OPENS.test(f.name)); if (!l.length) { if (e.target.files.length) toast(T('Można wysłać tylko schematy i płyty.')); return; } const files = []; for (const f of l) files.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); shareDlg(files); };
  $('#dIn').onchange = (e) => { const l = [...e.target.files].filter((f) => OPENS.test(f.name)); if (!l.length) { if (e.target.files.length) toast(T('Nic nie znaleziono.')); return; } libFrom = l[0].webkitRelativePath.split('/')[0]; lib = l.map((f) => ({ name: f.name, dir: f.webkitRelativePath.split('/').slice(1, -1).join('/'), size: f.size, bytes: async () => new Uint8Array(await f.arrayBuffer()) })); groups = null; renderLib(); };
  if (android) $('#bLib').hidden = true;

  /* ostatnio otwierane (program na komputer): 3 pozycje, reszta pod „Pokaż więcej” */
  let more = false;
  async function renderRecent() { if (!desktop || !window.paker.recent) return; const l = await window.paker.recent(), h = $('#recent'); h.innerHTML = l.length ? `<h3>${T('Ostatnio otwierane')}</h3>` : ''; for (const f of l.slice(0, more ? 20 : 3)) { const e = document.createElement('button'); e.className = 'it'; e.innerHTML = `<b>${esc(f.name)}</b><small>${esc(f.dir)}</small>`; e.onclick = () => addFiles(fromDesk([f])); h.appendChild(e); } if (l.length > 3) { const e = document.createElement('button'); e.className = 'lk'; e.textContent = more ? T('Pokaż mniej') : T('Pokaż więcej'); e.onclick = () => { more = !more; renderRecent(); }; h.appendChild(e); } }
  renderRecent();

  $('#bOpen').onclick = $('#sOpen').onclick = () => $('#fIn').click();
  $('#fIn').onchange = (e) => { const l = [...e.target.files]; e.target.value = ''; openPicked(l); };
  const packStem = () => { const n = (doc.doc && (doc.doc.fname || doc.doc.name)) || (brd.doc && (brd.doc.fname || brd.doc.name)) || 'schemat'; return n.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} _.-]+/gu, '').trim() || 'schemat'; };
  const packSave = (items, stem) => { if (!items.length) { toast(T('Można wysłać tylko schematy i płyty.')); return; } saveBytes((stem || 'schemat') + '.schem', zipStore(items)); toast(T('Zapisano paczkę')); };
  function exportPack() { const items = [], seen = new Set(); for (const d of [doc.doc, brd.doc]) if (d && d.raw && d.fname && !seen.has(d.fname)) { seen.add(d.fname); items.push({ name: d.fname, bytes: d.raw }); } if (items.length) packSave(items, packStem()); else { $('#pkIn').value = ''; $('#pkIn').click(); } }
  $('#bPack').onclick = exportPack;
  $('#pkIn').onchange = async (e) => { const l = [...e.target.files].filter((f) => OPENS.test(f.name)); e.target.value = ''; if (!l.length) { if (e.target.files.length) toast(T('Można wysłać tylko schematy i płyty.')); return; } const items = []; for (const f of l) items.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); packSave(items, (items.find((x) => isDoc(x.name)) || items[0]).name.replace(/\.[^.]+$/, '')); };
  /* na komputerze program dobiera drugi plik z pary (płyta ↔ schemat) leżący w tym samym folderze */
  async function openPicked(l) { if (!l.length) return; const f = wrap(l); if (desktop) { const mate = await window.paker.opened(l); if (mate && !docs.some((d) => d.name === mate.name)) f.push(...fromDesk([mate])); } addFiles(f); }
  $('#sDemo').onclick = () => addFiles(['sample-schematic.pdf', 'sample-board.brd'].map((n) => ({ name: n, size: 0, bytes: async () => new Uint8Array(await (await fetch(n)).arrayBuffer()) })));
  window.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); $('#panes').classList.add('over'); } });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('#panes').classList.remove('over'); });
  window.addEventListener('drop', (e) => { $('#panes').classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); openPicked([...e.dataTransfer.files]); } });
  $('#lay').onclick = (e) => { const l = e.target.dataset.l; if (l) { setLayout(l); doc.resize(); brd.resize(); } };
  $('#bSide').onclick = () => { const o = $('#side').classList.toggle('open'); if (o) $('#q').focus(); };
  $('#dPrev').onclick = () => doc.goPage(doc.page() - 1); $('#dNext').onclick = () => doc.goPage(doc.page() + 1);
  $('#dPage').onchange = (e) => { const n = parseInt(e.target.value, 10); if (n) doc.goPage(n - 1); e.target.blur(); doc.moved(); };
  $('#dPage').onfocus = (e) => e.target.select();
  $('#dFit').onclick = () => doc.go(doc.pageFit(doc.page()));
  $('#dRot').onclick = async () => { const d = doc.doc; if (!d) return; const i = doc.page(); if (d.kind === 'image') { const p = d.pages[0], c = document.createElement('canvas'); c.width = p.h; c.height = p.w; const x = c.getContext('2d'); x.translate(p.h, 0); x.rotate(Math.PI / 2); x.drawImage(p.lo, 0, 0); d.pages = [{ x: 0, y: 0, w: c.width, h: c.height, lo: c, lines: [] }]; } else { d.rot = (d.rot + 90) % 360; d.hi = []; d.lru = []; hits = []; hit = -1; for (const p of d.pages) { [p.w, p.h] = [p.h, p.w]; p.lo = null; p.lines = null; } layoutPages(d); indexPdf(d); } doc.fit(i); };
  $('#dInv').onclick = (e) => { prefs.invert = !prefs.invert; savePrefs(); e.currentTarget.setAttribute('aria-pressed', prefs.invert); doc.redraw(); };
  $('#bSd').onclick = (e) => { if (e.target.dataset.s === '0') { brd.setDual(true); brd.redraw(); } else if (e.target.dataset.s) brd.setSide(+e.target.dataset.s); };
  $('#bMeas').setAttribute('aria-pressed', prefs.meas); $('#bMeas').onclick = (e) => { prefs.meas = !prefs.meas; savePrefs(); e.currentTarget.setAttribute('aria-pressed', prefs.meas); brd.redraw(); };
  $('#bRot').onclick = () => { if (brd.doc) brd.turn(() => { brd.doc.rot = (brd.doc.rot + 1) % 4; }); };
  $('#bFit').onclick = () => { if (brd.doc) brd.go(brd.fitBox(brd.whole(), 16)); };
  /* przesuwany podział paneli */
  { const s = $('#split'); s.onpointerdown = (e) => { s.setPointerCapture(e.pointerId); s.onpointermove = (m) => { const r = $('#panes').getBoundingClientRect(); const f = Math.min(0.8, Math.max(0.2, (m.clientX - r.left) / r.width)); $('#panes').style.setProperty('--a', f); $('#panes').style.setProperty('--b', 1 - f); }; }; s.onpointerup = s.onpointercancel = () => { s.onpointermove = null; }; }
  window.addEventListener('keydown', (e) => {
    if ($('#dlg').open) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); if (docs.length) { $('#side').classList.add('open'); $('#q').focus(); $('#q').select(); } return; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); $('#fIn').click(); return; }
    if (e.key === 'F3') { e.preventDefault(); showHit(hit + (e.shiftKey ? -1 : 1)); return; }
    if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return; const onBtn = /BUTTON|TR/.test((e.target || {}).tagName || ''), k = e.key.toLowerCase();
    if (e.key === 'PageDown' && doc.doc) { e.preventDefault(); doc.goPage(doc.page() + 1); } else if (e.key === 'PageUp' && doc.doc) { e.preventDefault(); doc.goPage(doc.page() - 1); } else if (e.key === ' ' && !onBtn && brd.doc) { e.preventDefault(); brd.setSide(brd.doc.side === B.TOP ? B.BOTTOM : B.TOP); } else if (k === 'r' && brd.doc) $('#bRot').click(); else if (k === 'b' && brd.doc) { brd.setDual(!brd.doc.dual); brd.redraw(); } else if (k === 'f') { if (doc.doc) $('#dFit').click(); if (brd.doc) $('#bFit').click(); } else if (k === 'n') showHit(hit + 1); else if (e.key === 'Escape') { if (!$('#lib').hidden) { openLib(false); return; } if (!$('#help').hidden && !sel) { openFix(false); return; } $('#side').classList.remove('open'); select(null); } else if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
  });
  new MutationObserver(() => { brd.redraw(); doc.redraw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.pakerPause = () => { const n = $('#iNote'); if (n && n === document.activeElement) n.blur(); };
  window.pakerBack = () => { if (photo.close()) return true; if (!$('#help').hidden) { if (!fix.back()) openFix(false); return true; } if (!$('#lib').hidden) { openLib(false); return true; } if ($('#side').classList.contains('open')) { $('#side').classList.remove('open'); return true; } if (sel) { select(null); return true; } return false; };
  if (desktop && window.paker.onFiles) window.paker.onFiles((l) => addFiles(l.map((f) => ({ name: f.name, size: f.data.byteLength, bytes: async () => new Uint8Array(f.data) }))));
  /* ====================== naprawa ====================== */
  function names(d) { if (d.nm && d.nmDone === d.done) return d.nm; const m = new Map(); for (const p of d.pages) for (const l of p.lines || []) for (const t of tokens(l)) m.set(t.k, (m.get(t.k) || 0) + 1); d.nm = m; d.nmDone = d.done; return m; }
  function findNets(ids) {
    const rs = ids.map((i) => RP.N[i]), b = brd.doc && brd.doc.b, d = doc.doc, all = new Map(); if (d && d.kind === 'pdf') for (const [k, n] of names(d)) all.set(k, n); if (b) for (const n of b.nets.values()) { const k = n.name.toUpperCase(); all.set(k, 1000 + n.pins.length); }
    const out = []; for (const r of rs) out.push(...[...all].filter(([k]) => r.test(k) || r.test(leaf(k))).sort((x, y) => y[1] - x[1]).slice(0, Math.max(3, Math.floor(9 / rs.length))).map((x) => x[0])); return [...new Set(out)];
  }
  const copyText = async (s) => { try { if (android) window.PakerAndroid.copyText(s); else await navigator.clipboard.writeText(s); toast(T('Skopiowano')); } catch (e) { /* brak zgody na schowek */ } };
  const photo = window.PakerPhoto({ LANG, T, esc, android, openUrl }); $('#sChip').onclick = () => photo.open();
  const fix = window.PakerHelp({ photo: () => photo.open(), LANG, T, esc, store, toast, el: $('#help'), copy: copyText, find: findNets, key: () => (brd.doc || doc.doc || {}).name, winkey: desktop && window.paker.winkey, save: saveBytes, close: () => openFix(false), select: (k) => { if (matchMedia('(max-width:760px)').matches) openFix(false); select(k, { from: 'list', as: 'net' }); } });
  function openFix(on) { $('#help').hidden = !on; $('#bFix').setAttribute('aria-pressed', on); document.body.classList.toggle('fixing', on); if (on) { openLib(false); fix.render(); } }
  $('#bFix').onclick = () => openFix($('#help').hidden);
  setLayout('doc'); showSearch(false);
})();
