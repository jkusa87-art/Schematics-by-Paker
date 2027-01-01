/* Praca bez internetu: pliki programu są pamiętane od razu, duże dodatki pdf.js (mapy znaków, czcionki) przy pierwszym użyciu. */
const C = 'paker-schematics-v19', F = ['./', 'app.js', 'board.js', 'catalog.json', 'helper.js', 'idchip.js', 'chipdb.js', 'photochip.js', 'repair.js', 'i18n.js', 'index.html', 'paker-ads.js', 'paker-theme.js', 'register-sw.js', 'style.css', 'icon.png', 'manifest.webmanifest', 'sample-board.brd', 'sample-schematic.pdf', 'pdfjs/pdf.min.js', 'pdfjs/pdf.worker.min.js'];
const abs = f => new URL(f, self.registration.scope).href, urls = new Set(F.map(abs)), extra = [abs('pdfjs/'), abs('libarchive/'), abs('tess/')];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^paker-schematics-v\d+$/.test(k) && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  const lazy = extra.some(x => u.href.startsWith(x));
  if (!urls.has(u.href) && !lazy) return;
  e.respondWith(caches.open(C).then(async c => {
    const cached = await c.match(u.href); if (cached) return cached;
    const r = await fetch(e.request); if (lazy && r.ok) c.put(u.href, r.clone()).catch(() => {}); return r;
  }));
});
