/* Rozpoznanie układu ze zdjęcia: kadr, obrót i kontrast, odczyt napisu na urządzeniu (Tesseract), a potem podpowiedzi z chipdb.js. Zdjęcie nigdzie nie jest wysyłane. */
window.PakerPhoto = function (A) {
  'use strict';
  const C = window.PakerChip, { T, esc, android } = A, $ = (s) => dlg.querySelector(s), abs = (u) => new URL(u, location.href).href;
  let dlg = null, src = null, view = null, turn = 0, tilt = 0, box = null, worker = null, run = 0;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  /* ---------- obraz ---------- */
  async function load(file) {
    const b = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(b.width, b.height)), c = canvas(b.width * k, b.height * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
  }
  function rotated(c, deg) { if (!(deg % 360)) return c; const r = deg * Math.PI / 180, s = Math.abs(Math.sin(r)), k = Math.abs(Math.cos(r)), o = canvas(c.width * k + c.height * s, c.width * s + c.height * k), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(o.width / 2, o.height / 2); x.rotate(r); x.drawImage(c, -c.width / 2, -c.height / 2); return o; }
  const blurRow = (a, w, h, r) => { /* średnia z okna (2r+1)² z obrazu całkowego */ const S = new Float64Array((w + 1) * (h + 1)), o = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += a[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + s; } } for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1); o[y * w + x] = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)); } } return o; };
  /* jasny napis na ciemnej obudowie → ciemny na białym, bez cieni i odblasków; hard = czarno-biały */
  function clear(c, hard) {
    const k = Math.min(1100 / c.width, 700 / c.height), z = canvas(c.width * k, c.height * k), x = z.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, z.width, z.height);
    const w = z.width, h = z.height, d = x.getImageData(0, 0, w, h), n = w * h, g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = 0.3 * d.data[i * 4] + 0.59 * d.data[i * 4 + 1] + 0.11 * d.data[i * 4 + 2];
    const soft = blurRow(g, w, h, Math.max(1, Math.round(w / 700))), back = blurRow(g, w, h, Math.round(Math.max(w, h) / 9)); let m = 0; for (let i = 0; i < n; i++) { soft[i] -= back[i]; m += soft[i]; } m /= n; let s2 = 0, s3 = 0; for (let i = 0; i < n; i++) { const e = soft[i] - m; s2 += e * e; s3 += e * e * e; }
    const light = s3 > 0, sd = Math.sqrt(s2 / n) || 1, lo = light ? m + sd * 0.3 : m - sd * 0.3, hi = light ? m + sd * 2.6 : m - sd * 2.6;
    for (let i = 0; i < n; i++) { let v = (soft[i] - lo) / (hi - lo); v = Math.min(1, Math.max(0, v)); if (hard) v = v > 0.36 ? 1 : 0; const p = 255 - Math.round(v * 255); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = p; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); const o = canvas(w + 60, h + 60), y = o.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, o.width, o.height); y.drawImage(z, 30, 30); return o;
  }
  const crop = () => { const q = box || { x: 0, y: 0, w: view.width, h: view.height }, c = canvas(q.w, q.h); c.getContext('2d').drawImage(view, q.x, q.y, q.w, q.h, 0, 0, c.width, c.height); return c; };
  /* ---------- odczyt ---------- */
  const script = (u) => new Promise((ok, no) => { if (window.Tesseract) return ok(); const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('tess')); document.head.append(s); });
  async function engine() {
    if (worker) return worker; await script('tess/tesseract.min.js');
    const w = await window.Tesseract.createWorker('eng', 1, { workerPath: abs('tess/worker.min.js'), corePath: abs('tess/'), workerBlobURL: false, langPath: abs('tess'), gzip: false, cacheMethod: 'none' });
    await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-', tessedit_pageseg_mode: '6', user_defined_dpi: '200' }); return (worker = w);
  }
  const tidy = (t) => String(t || '').toUpperCase().split('\n').map((l) => l.replace(/[^A-Z0-9 -]/g, '').replace(/\s+/g, ' ').trim()).filter((l) => l.replace(/[^A-Z0-9]/g, '').length >= 3).slice(0, 6).join('\n');
  async function read(c) {
    const w = await engine(); let best = { s: -1, text: '', deg: 0 };
    const one = async (deg, hard, lean = 0) => { const { data } = await w.recognize(clear(rotated(c, deg + lean), hard)), text = tidy(data.text), g = text ? C.guess(text, opt()).list[0] : null, s = text ? (data.confidence || 0) / 100 + (g ? g.s : 0) - (deg ? 0.15 : 0) : 0; if (s > best.s) best = { s, text, deg, conf: data.confidence, g: g ? g.s : 0 }; };
    for (const deg of [0, 180, 90, 270]) {
      for (const hard of [false, true]) await one(deg, hard);
      if (best.s > 1.15 || (deg === 0 && best.conf > 80 && best.text)) break;
    }
    if (best.text && best.g < 0.8) for (const lean of [-4, 4]) await one(best.deg, false, lean); // lekko przekrzywione zdjęcie
    return best;
  }
  /* ---------- okno ---------- */
  const opt = () => ({ logo: $('#pcLogo').value, pins: $('#pcPins').value });
  function draw() {
    const c = $('#pcCv'), W = $('.pcv').clientWidth || 400, H = Math.max(180, Math.min(innerHeight * 0.42, 420)), k = Math.min(W / view.width, H / view.height), r = devicePixelRatio || 1; c.style.width = view.width * k + 'px'; c.style.height = view.height * k + 'px'; c.width = view.width * k * r; c.height = view.height * k * r; const x = c.getContext('2d'); x.scale(k * r, k * r); x.drawImage(view, 0, 0);
    if (box) { x.fillStyle = 'rgba(5,8,14,.55)'; x.beginPath(); x.rect(0, 0, view.width, view.height); x.rect(box.x, box.y, box.w, box.h); x.fill('evenodd'); x.lineWidth = 3 / k; x.strokeStyle = '#ff9a3c'; x.strokeRect(box.x, box.y, box.w, box.h); } c._k = k;
  }
  function remake() { view = rotated(src, turn + tilt); box = null; draw(); }
  function drag(c) {
    let a = null; const at = (e) => { const r = c.getBoundingClientRect(), k = c._k; return { x: Math.min(view.width, Math.max(0, (e.clientX - r.left) / k)), y: Math.min(view.height, Math.max(0, (e.clientY - r.top) / k)) }; };
    c.onpointerdown = (e) => { a = at(e); c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (!a) return; const b = at(e), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y); if (w * c._k > 12 && h * c._k > 8) { box = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w, h }; draw(); } };
    c.onpointerup = c.onpointercancel = () => { a = null; };
  }
  const WHY = { full: 'pełny numer na obudowie', logo: 'skrót numeru i logo producenta', code: 'skrót numeru', near: 'jeden znak odczytany inaczej, sprawdź go', family: 'początek numeru wskazuje producenta', rule: 'nazwa ułożona według zasady oznaczeń producenta', hint: 'podobne oznaczenie, tylko podpowiedź', pins: 'liczba nóżek się nie zgadza' }, LEVEL = ['Mała pewność', 'Średnia pewność', 'Duża pewność'];
  const num = (x) => Number(x).toLocaleString(A.LANG, { maximumFractionDigits: 2 }), pair = (x, u) => (Array.isArray(x) ? `Q1: ${num(x[0])} ${u}, Q2: ${num(x[1])} ${u}` : `${num(x)} ${u}`);
  /* nóżka 1 i numeracja: widok z góry, dalej przeciwnie do ruchu wskazówek zegara */
  function legs(e, n) {
    if (n !== 8 && n !== 3) return ''; const f = n === 8 && e && (e.k === 'n' || e.k === 'p') && /^(SO-8|DFN5x6|DFN3x3)$/.test(e.c) ? ['S', 'S', 'S', 'G', 'D', 'D', 'D', 'D'] : n === 3 && e && (e.k === 'n' || e.k === 'p') ? ['G', 'S', 'D'] : [], t = (x, y, i, a) => `<text x="${x}" y="${y}" text-anchor="${a}">${i + 1}${f[i] ? ' ' + f[i] : ''}</text>`;
    if (n === 3) return `<svg class="lg" viewBox="0 0 150 84" role="img" aria-label="${esc(T('Nóżka 1'))}"><rect x="35" y="26" width="80" height="32" rx="4"/><path d="M52 58v8M98 58v8M75 26v-8"/>${t(52, 79, 0, 'middle')}${t(98, 79, 1, 'middle')}${t(75, 14, 2, 'middle')}</svg>`;
    let s = ''; for (let i = 0; i < 4; i++) { const y = 18 + i * 16; s += `<path d="M42 ${y}h-8M108 ${y}h8"/>` + t(30, y + 4, i, 'end') + t(120, y + 4, 7 - i, 'start'); } return `<svg class="lg" viewBox="0 0 150 84" role="img" aria-label="${esc(T('Nóżka 1'))}"><rect x="42" y="8" width="66" height="68" rx="4"/><circle cx="51" cy="18" r="3.500"/>${s}</svg>`;
  }
  function card(c) {
    const e = c.e, rows = [], add = (k, v) => { if (v) rows.push(`<dt>${esc(T(k))}</dt><dd>${v}</dd>`); };
    if (c.hint) return `<article class="pc"><h3>${esc(c.p)} <span class="lv l${c.level}">${esc(T(LEVEL[c.level]))}</span></h3><p>${esc(A.LANG === 'pl' ? c.hint[0] : c.hint[1])}${c.tip ? '. ' + esc(A.LANG === 'pl' ? c.tip[0] : c.tip[1]) : ''}</p><p class="why">${esc(T(WHY.hint))}</p></article>`;
    add('Producent', esc(C.MAKERS[c.m] || '')); add('Typ', c.k && esc(T(C.KIND[c.k])) + (e && e.x ? ' (' + esc(A.LANG === 'pl' ? e.x : e.x.replace(/(\d),(\d)/g, '$1.$2')) + ')' : '')); add('Obudowa', e && e.c && esc(e.c));
    if (e && e.u) { add('Napięcie dren-źródło', e.v && pair(e.v, 'V')); add('Prąd (25 °C)', e.i && pair(e.i, 'A')); add('Napięcie bramki', e.g && '± ' + pair(e.g, 'V').replace(/(Q2: )/, '$1± ').replace(/^(Q1: )/, '$1')); for (const [g, m] of e.r || []) rows.push(`<dt>R<sub>DS(on)</sub> (${num(g)} V)</dt><dd>≤ ${pair(m, 'mΩ')}</dd>`); }
    const url = e && e.u; return `<article class="pc"><h3>${esc(c.p)} <span class="lv l${c.level}">${esc(T(LEVEL[c.level]))}</span></h3><p class="why">${c.why.map((w) => esc(T(WHY[w]))).join(', ')}</p><div class="pcb"><dl>${rows.join('')}</dl>${legs(e, c.n)}</div>`
      + (url ? `<p class="ok">${esc(T('Parametry z noty lub strony producenta.'))}</p>` : e && e.old ? `<p class="hint">${esc(T('Noty producenta nie znaleźliśmy. Według sprzedawców to podwójny tranzystor MOSFET 30 V. Prądu i rezystancji nie podajemy, bo nie da się ich potwierdzić.'))}</p>` : `<p class="hint">${esc(T('Tego układu nie ma w bazie. Parametry sprawdź w nocie katalogowej.'))}</p>`)
      + (e && e.new ? `<p>${esc(T('Następca według producenta: {n}', { n: e.new }))}</p>` : '') + (c.like.length ? `<p>${esc(T('Podobne, nie gorsze parametry: {n}. Przed wymianą porównaj układ nóżek w notach.', { n: c.like.join(', ') }))}</p>` : '')
      + `<div class="row"><button type="button" class="btn sm" data-u="${esc(url || 'https://www.google.com/search?q=' + encodeURIComponent(c.p + ' ' + (C.MAKERS[c.m] || '') + ' datasheet pdf'))}">${esc(T(url ? 'Nota katalogowa' : 'Szukaj datasheetu w internecie'))}</button></div></article>`;
  }
  function show() {
    const text = $('#pcTx').value, o = opt(), g = C.guess(text, o), out = $('#pcOut'); if (!text.trim()) { out.innerHTML = ''; return; }
    out.innerHTML = (g.list.length ? g.list.map(card).join('') : `<p class="hint">${esc(T('Nie znam tego oznaczenia. Sprawdź, czy napis jest odczytany dobrze, i wybierz logo.'))}</p>`) + g.lots.map((l) => `<p class="note">${esc(T('{t} to kod produkcji, nie nazwa układu: rok {y}, tydzień {w}, partia {l}.', { t: l.t, y: l.year, w: l.week, l: l.lot }))}</p>`).join('') + (!o.logo && g.list.some((c) => c.why[0] === 'code') ? `<p class="note">${esc(T('Te same cyfry mogą mieć układy różnych firm. Wybierz logo, a wynik będzie pewniejszy.'))}</p>` : '') + (g.list.length ? `<p class="note">${esc(T('Kropka lub wcięcie oznacza nóżkę 1. Patrząc z góry, kolejne nóżki liczy się przeciwnie do ruchu wskazówek zegara.'))} ${esc(T('To podpowiedź. Przed wymianą porównaj układ z notą.'))}</p>` : '');
  }
  const status = (t) => { $('#pcSt').textContent = t; };
  async function go() {
    const n = ++run, b = $('#pcGo'); b.disabled = true; status(T('Odczytuję napis…'));
    try { const r = await read(crop()); if (n !== run || !dlg.open) return; if (r.deg) { turn = (turn + r.deg) % 360; remake(); } $('#pcTx').value = r.text; status(r.text ? T('Sprawdź odczytany napis i popraw go, jeśli trzeba.') : T('Nie widzę napisu. Zaznacz go na zdjęciu albo wpisz ręcznie.')); show(); if (r.text) $('#pcSt').scrollIntoView({ block: 'start' }); } catch (e) { if (n === run) status(T('Nie udało się odczytać napisu. Wpisz go ręcznie.')); } finally { if (n === run) b.disabled = false; }
  }
  async function take(f) { if (!f) return; if (f.size > 60e6) return status(T('Nie mogę otworzyć tego zdjęcia.')); try { src = await load(f); } catch (e) { return status(T('Nie mogę otworzyć tego zdjęcia.')); } turn = tilt = 0; $('#pcTilt').value = 0; $('#pcPic').hidden = false; remake(); status(T('Zaznacz palcem lub myszą sam napis i naciśnij „Odczytaj napis”.')); $('#pcGo').focus(); }
  function build() {
    dlg = document.createElement('dialog'); dlg.id = 'pcDlg'; const cam = android || matchMedia('(pointer:coarse)').matches;
    dlg.innerHTML = `<div class="pch"><h2>${esc(T('Rozpoznaj układ ze zdjęcia'))}</h2><button type="button" class="btn sm" id="pcX">${esc(T('Zamknij'))}</button></div><p>${esc(T('Zdjęcie zostaje na tym urządzeniu. Zrób je z bliska, ostro i bez odblasku na napisie.'))}</p>
      <div class="row">${cam ? `<button type="button" class="btn pri" id="pcCam">${esc(T('Zrób zdjęcie'))}</button>` : ''}<button type="button" class="btn${cam ? '' : ' pri'}" id="pcFile">${esc(T('Wybierz zdjęcie'))}</button></div><input type="file" id="pcIn" accept="image/*" hidden><input type="file" id="pcInC" accept="image/*" capture="environment" hidden>
      <div id="pcPic" hidden><div class="pcv"><canvas id="pcCv" aria-label="${esc(T('Zdjęcie układu'))}"></canvas></div><div class="row"><button type="button" class="btn sm" id="pcL">⟲ 90°</button><button type="button" class="btn sm" id="pcR">⟳ 90°</button><label class="pct">${esc(T('Wyprostuj'))}<input type="range" id="pcTilt" min="-30" max="30" step="1" value="0"></label><button type="button" class="btn sm pri" id="pcGo">${esc(T('Odczytaj napis'))}</button></div></div>
      <p id="pcSt" class="note" role="status"></p><div class="pcf"><label>${esc(T('Napis z układu, każdy wiersz osobno'))}<textarea id="pcTx" rows="3" spellcheck="false" autocomplete="off" autocapitalize="characters" placeholder="6962&#10;GA0T15"></textarea></label><label>${esc(T('Logo producenta'))}<select id="pcLogo"><option value="">${esc(T('Nie wiem'))}</option>${Object.entries(C.MAKERS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label><label>${esc(T('Liczba nóżek'))}<select id="pcPins"><option value="">${esc(T('Nie wiem'))}</option>${[3, 5, 6, 8, 10, 14, 16, 20, 24, 28, 32, 48, 128].map((n) => `<option>${n}</option>`).join('')}</select></label></div><div id="pcOut"></div>`;
    document.body.append(dlg); drag($('#pcCv')); $('#pcX').onclick = () => dlg.close(); dlg.onclose = () => { run++; if (worker) { worker.terminate().catch(() => {}); worker = null; } src = view = box = null; };
    if (cam) $('#pcCam').onclick = () => { $('#pcInC').value = ''; $('#pcInC').click(); }; $('#pcFile').onclick = () => { $('#pcIn').value = ''; $('#pcIn').click(); }; for (const i of ['#pcIn', '#pcInC']) $(i).onchange = (e) => take(e.target.files[0]);
    $('#pcL').onclick = () => { turn = (turn + 270) % 360; remake(); }; $('#pcR').onclick = () => { turn = (turn + 90) % 360; remake(); }; $('#pcTilt').oninput = (e) => { tilt = +e.target.value; remake(); }; $('#pcGo').onclick = go; $('#pcTx').oninput = $('#pcLogo').onchange = $('#pcPins').onchange = show;
    $('#pcOut').onclick = (e) => { const u = e.target.dataset.u; if (u) A.openUrl(u); }; addEventListener('resize', () => { if (dlg.open && view) draw(); });
  }
  return { open() { if (!dlg) build(); $('#pcPic').hidden = true; $('#pcGo').disabled = false; $('#pcTx').value = ''; $('#pcOut').innerHTML = ''; status(''); dlg.showModal(); }, close() { if (dlg && dlg.open) { dlg.close(); return true; } return false; }, take, isOpen: () => !!dlg && dlg.open };
};
