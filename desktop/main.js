const { app, BrowserWindow, ipcMain, Menu, shell, dialog, session, protocol, net, safeStorage } = require('electron');
require('./starsze.js'); // Electron 22 w wydaniu dla starszych Windows
require('./menu-pol.js'); // Wklej pod prawym przyciskiem
const { execFile } = require('child_process');
const path = require('path');
const saveDir = require('./paker-folder')('Schematy', 'Schematics'); // Pulpit/Paker/<nazwa>, do zmiany w ustawieniach
const fs = require('fs');
const { pathToFileURL } = require('url');
const gdrive = require('./gdrive.js');

/* Interfejs działa pod własnym adresem app://paker/ (nie file://), żeby moduły i wątek pdf.js miały zwykłe zasady bezpieczeństwa strony. */
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const ROOT = path.join(__dirname, 'app'), APP_URL = 'app://paker/index.html';
let win = null;
const trusted = e => win && !win.isDestroyed() && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url === APP_URL;

/* pliki podane przy uruchomieniu („Otwórz za pomocą”, przeciągnięcie na ikonę) */
const EXT = /\.(pdf|png|jpe?g|webp|gif|bmp|brd2?|bdv|bvr?|asc|cad|gcd|cst|fz|cae|tvw|pcb|zip|rar|7z)$/i, MAX = 300 * 1024 * 1024;
let waiting = [], ready = false;
const fromArgs = (argv, cwd) => argv.slice(1).filter(a => !a.startsWith('-') && EXT.test(a)).slice(0, 20).map(a => path.resolve(cwd || process.cwd(), a));
async function deliver(paths) {
  waiting.push(...paths); if (!ready || !win || !waiting.length) return;
  const list = waiting.splice(0), out = []; remember(list);
  if (list.length === 1) { const m = await mateOf(list[0]); if (m) list.push(m); }
  for (const p of list) try { const st = await fs.promises.stat(p); if (st.isFile() && st.size <= MAX) out.push({ name: path.basename(p), data: new Uint8Array(await fs.promises.readFile(p)) }); } catch { /* pliku już nie ma */ }
  if (out.length && !win.isDestroyed()) win.webContents.send('files', out);
}

/* Biblioteka i ostatnio otwierane: strona zna tylko numer pliku, nigdy ścieżkę – odczytać może wyłącznie to, co wskazał użytkownik. */
const files = new Map(); let nextId = 1, ram = null;
const give = (p) => { let id = [...files].find(([, q]) => q === p); id = id ? id[0] : nextId++; files.set(id, p); return { id, name: path.basename(p), dir: path.dirname(p) }; };
const conf = n => path.join(app.getPath('userData'), n);
const readConf = (n, d) => { try { return JSON.parse(fs.readFileSync(conf(n), 'utf8')); } catch { return d; } };
const writeConf = (n, v) => { try { fs.writeFileSync(conf(n), JSON.stringify(v)); } catch { /* brak miejsca */ } };
const recentList = () => { const l = readConf('recent.json', []); return Array.isArray(l) ? l.filter(p => typeof p === 'string') : []; };
function remember(list) { writeConf('recent.json', [...new Set(list.concat(recentList()))].slice(0, 20)); }
const DOC = /\.(pdf|png|jpe?g|webp|gif|bmp)$/i;
async function scan(root) {
  const out = [], q = [[root, 0]];
  while (q.length && out.length < 100000) {
    const [dir, d] = q.shift(); let l; try { l = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of l) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (d < 12 && !e.name.startsWith('.') && e.name !== '$RECYCLE.BIN') q.push([p, d + 1]); continue; }
      if (!e.isFile() || !EXT.test(e.name)) continue;
      try { const { size } = await fs.promises.stat(p), id = nextId++; files.set(id, p); out.push({ id, name: e.name, dir: path.relative(root, dir), size }); } catch { /* znikł w trakcie */ }
    }
  }
  return out;
}
/* ten sam rdzeń nazwy co w bibliotece (shared/app.js) */
const stem = n => n.toLowerCase().replace(/\.[^.]+$/, '').replace(/board\s*-?_?view|schematics?|schemat|schem|sch(?![a-z])|\bbrd\b|diagram/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
async function mateOf(p) {
  const doc = DOC.test(p), k = stem(path.basename(p)); if (!k) return null;
  let l; try { l = await fs.promises.readdir(path.dirname(p)); } catch { return null; }
  const m = l.find(n => EXT.test(n) && !/\.(zip|rar|7z|asc)$/i.test(n) && DOC.test(n) !== doc && stem(n) === k);
  return m ? path.join(path.dirname(p), m) : null;
}

/* nazwa pliku z nagłówka Content-Disposition (link z Dysku nie ma jej w adresie) */
function sentName(h) {
  const x = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(h || ''); if (x) try { return decodeURIComponent(x[1].trim()); } catch { /* zły zapis */ }
  const m = /filename\s*=\s*"([^"]*)"/i.exec(h || '') || /filename\s*=\s*([^;]+)/i.exec(h || ''); return m ? Buffer.from(m[1].trim(), 'latin1').toString('utf8') : '';
}
/* identyfikator programu w Google: wkładany przy budowaniu wydania (sekrety repozytorium); bez niego wpisuje go użytkownik */
const builtinClient = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'google-client.json'), 'utf8')); } catch { return null; } };

/* tytuł okna w języku systemu (14 języków, inaczej angielski) – strona i tak ustawia go po wybraniu języka */
function appTitle() {
  try { const I = require(path.join(__dirname, 'app', 'i18n.js')); return I.APP_NAMES[I.pick('', [app.getLocale()])]; }
  catch { return 'Schematics by Paker'; }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 860, minWidth: 700, minHeight: 520, backgroundColor: '#0b101b',
    title: appTitle(), icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadURL(APP_URL);
  win.webContents.setWindowOpenHandler(({ url }) => { try { const u = new URL(url); if (['http:', 'https:'].includes(u.protocol) && u.hostname && !u.username && !u.password) shell.openExternal(u.href).catch(() => {}); } catch (e) { /* zły adres */ } return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url !== APP_URL) e.preventDefault(); });
}

Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (e, argv, cwd) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } deliver(fromArgs(argv, cwd)); });
  ipcMain.on('ready', (e) => { if (!trusted(e)) return; ready = true; deliver([]); });

  ipcMain.handle('read', async (e, id) => {
    const p = trusted(e) && files.get(id); if (!p) return null;
    try { const st = await fs.promises.stat(p); if (st.size > MAX) return null; const d = await fs.promises.readFile(p); remember([p]); return new Uint8Array(d); } catch { return null; }
  });
  ipcMain.handle('recent', (e) => (trusted(e) ? recentList().filter(p => fs.existsSync(p)).map(give) : []));
  ipcMain.handle('opened', async (e, list) => {
    if (!trusted(e) || !Array.isArray(list)) return null;
    const l = list.filter(p => typeof p === 'string' && path.isAbsolute(p) && EXT.test(p)); remember(l);
    const m = l.length === 1 ? await mateOf(l[0]) : null; return m ? give(m) : null;
  });
  /* lista repozytoriów z tokenami: na dysku tylko zaszyfrowana kluczem konta Windows (DPAPI) lub systemowym magazynem haseł */
  ipcMain.handle('secret', (e, v) => {
    if (!trusted(e)) return null; const ok = safeStorage.isEncryptionAvailable();
    if (typeof v === 'string') { if (v.length > 100000) return null; ram = v; if (ok) try { fs.writeFileSync(conf('github.bin'), safeStorage.encryptString(v)); } catch { /* zostaje do zamknięcia programu */ } return null; }
    if (ram == null && ok) try { ram = safeStorage.decryptString(fs.readFileSync(conf('github.bin'))); } catch { /* jeszcze nic nie zapisano */ }
    return ram;
  });
  /* klucz Windows zapisany przez producenta w BIOS-ie tego komputera (tabela MSDM) – tylko odczyt */
  ipcMain.handle('winkey', (e) => new Promise((done) => {
    if (!trusted(e) || process.platform !== 'win32') { done(''); return; }
    execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance -ClassName SoftwareLicensingService).OA3xOriginalProductKey'], { windowsHide: true, timeout: 30000 }, (err, out) => { const m = /[A-Z0-9]{5}(-[A-Z0-9]{5}){4}/.exec(String(out || '')); done(m ? m[0] : ''); });
  }));
  /* pobieranie z publicznego adresu w głównym procesie — bez ograniczeń CORS przeglądarki (tylko https, z limitem rozmiaru) */
  ipcMain.handle('net', async (e, url) => {
    if (!trusted(e) || typeof url !== 'string' || !/^https:\/\//i.test(url)) return { status: 0 };
    const page = (r) => /^text\/html/i.test(r.headers.get('content-type') || '');
    try {
      let r = await net.fetch(url, { redirect: 'follow' });
      /* duży plik na Dysku Google: zamiast pliku przychodzi strona „nie sprawdzono pod kątem wirusów” */
      const u = new URL(url), id = u.hostname === 'drive.google.com' && u.pathname === '/uc' && u.searchParams.get('id');
      if (r.ok && id && page(r)) r = await net.fetch('https://drive.usercontent.google.com/download?' + new URLSearchParams({ id, export: 'download', confirm: 't' }), { redirect: 'follow' });
      if (!r.ok) return { status: r.status }; if (page(r)) return { status: 415 }; /* strona logowania albo podglądu, nie plik */
      if (+r.headers.get('content-length') > MAX) return { status: 413 };
      const ab = await r.arrayBuffer(); if (ab.byteLength > MAX) return { status: 413 }; return { status: 200, name: sentName(r.headers.get('content-disposition')), bytes: new Uint8Array(ab) };
    } catch { return { status: 0 }; }
  });
  /* Dysk Google – strona dostaje tylko wynik albo kod błędu, nigdy token */
  let gd = null;
  const drive = () => gd || (gd = gdrive({ fetch: (u, i) => net.fetch(u, i), open: (u) => shell.openExternal(u), client: builtinClient(), max: MAX, load: () => { try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(conf('gdrive.bin')))); } catch { return {}; } }, save: (v) => { if (safeStorage.isEncryptionAvailable()) try { fs.writeFileSync(conf('gdrive.bin'), safeStorage.encryptString(JSON.stringify(v))); } catch { /* zostaje do zamknięcia programu */ } } }));
  const text = (v, n) => typeof v === 'string' && v.length <= n;
  const GD = {
    status: () => drive().status(), cancel: () => drive().cancel(), logout: () => drive().logout(), list: () => drive().list(), shared: () => drive().shared(), unshare: () => drive().unshare(),
    client: (id, key) => text(id, 300) && text(key, 300) && drive().client(id, key),
    login: async (done) => { await drive().login(text(done, 300) ? done : 'OK'); if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.focus(); } },
    read: (id) => drive().read(String(id)), share: (name) => drive().share(text(name, 100) ? name : 'Schematics by Paker'),
    send: (list, name) => { const l = (Array.isArray(list) ? list : []).filter((f) => f && text(f.name, 200) && EXT.test(f.name) && f.bytes instanceof Uint8Array && f.bytes.length <= MAX).slice(0, 200).map((f) => ({ name: path.basename(f.name), bytes: f.bytes })); return drive().send(l, text(name, 100) ? name : 'Schematics by Paker'); },
  };
  ipcMain.handle('gdrive', async (e, what, ...a) => {
    if (!trusted(e) || !Object.hasOwn(GD, what)) return { error: 'net' };
    try { return { ok: await GD[what](...a) }; } catch (x) { return { error: x.code || 'net' }; }
  });
  ipcMain.handle('library', async (e, pick) => {
    if (!trusted(e)) return null; let root = readConf('library.json', {}).root;
    if (pick) { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] }); if (r.canceled) return null; root = r.filePaths[0]; writeConf('library.json', { root }); }
    if (typeof root !== 'string' || !fs.existsSync(root)) return null;
    return { name: path.basename(root) || root, files: await scan(root) };
  });

  app.whenReady().then(() => {
    saveDir.downloads(session.defaultSession);
    protocol.handle('app', (req) => {
      const u = new URL(req.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname)));
      if (u.host !== 'paker' || !f.startsWith(ROOT + path.sep)) return new Response('', { status: 404 });
      return net.fetch(pathToFileURL(f).href);
    });
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'clipboard-sanitized-write'));
    session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === 'clipboard-sanitized-write');
    waiting.push(...fromArgs(process.argv));
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
