const { app, BrowserWindow, ipcMain, Menu, shell, session, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

/* Interfejs działa pod własnym adresem app://paker/ (nie file://), żeby moduły i wątek pdf.js miały zwykłe zasady bezpieczeństwa strony. */
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const ROOT = path.join(__dirname, 'app'), APP_URL = 'app://paker/index.html';
let win = null;
const trusted = e => win && !win.isDestroyed() && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url === APP_URL;

/* pliki podane przy uruchomieniu („Otwórz za pomocą”, przeciągnięcie na ikonę) */
const EXT = /\.(pdf|png|jpe?g|webp|gif|bmp|brd2?|bdv|bvr?|asc|cad|gcd|cst|fz)$/i, MAX = 300 * 1024 * 1024;
let waiting = [], ready = false;
const fromArgs = (argv, cwd) => argv.slice(1).filter(a => !a.startsWith('-') && EXT.test(a)).slice(0, 20).map(a => path.resolve(cwd || process.cwd(), a));
async function deliver(paths) {
  waiting.push(...paths); if (!ready || !win || !waiting.length) return;
  const list = waiting.splice(0), out = [];
  for (const p of list) try { const st = await fs.promises.stat(p); if (st.isFile() && st.size <= MAX) out.push({ name: path.basename(p), data: new Uint8Array(await fs.promises.readFile(p)) }); } catch { /* pliku już nie ma */ }
  if (out.length && !win.isDestroyed()) win.webContents.send('files', out);
}

/* tytuł okna w języku systemu (14 języków, inaczej angielski) – strona i tak ustawia go po wybraniu języka */
function appTitle() {
  try { const I = require(path.join(__dirname, 'app', 'i18n.js')); return I.APP_NAMES[I.pick('', [app.getLocale()])]; }
  catch { return 'Schematics by Paker'; }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 860, minWidth: 700, minHeight: 520, backgroundColor: '#0f1420',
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

  app.whenReady().then(() => {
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
