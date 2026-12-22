/* Dysk Google: logowanie w przeglądarce systemowej (OAuth, PKCE, powrót na 127.0.0.1) i jeden folder programu na Dysku użytkownika.
   Zakres drive.file: program widzi tylko to, co sam na Dysk wysłał. Tokeny zostają w głównym procesie, strona ich nie dostaje. */
const http = require('http'), crypto = require('crypto');
const SCOPE = 'https://www.googleapis.com/auth/drive.file', FOLDER = 'application/vnd.google-apps.folder', INDEX = 'index.json';
const URLS = { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', revoke: 'https://oauth2.googleapis.com/revoke', api: 'https://www.googleapis.com/drive/v3', upload: 'https://www.googleapis.com/upload/drive/v3' };
const fail = (code) => Object.assign(new Error(code), { code });
const ID = /^[\w-]{5,200}$/, CLIENT = /^[\w.-]+\.apps\.googleusercontent\.com$/;
const html = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');

/* o: { fetch, open(url), load(), save(obiekt), client: {id, secret}|null, max, urls?, wait? } */
module.exports = function drive(o) {
  const U = Object.assign({}, URLS, o.urls), wait = o.wait || 300000;
  let st = Object.assign({}, o.load()), access = null, busy = null, folder = null, fresh = null;
  const save = () => o.save(st);
  const client = () => (o.client && CLIENT.test(o.client.id || '') ? o.client : st.client && CLIENT.test(st.client.id || '') ? st.client : null);
  const forget = () => { access = null; folder = null; delete st.refresh; save(); };

  async function token(body) {
    const c = client(); let r, j = {};
    try { r = await o.fetch(U.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ client_id: c.id, client_secret: c.secret || '' }, body)).toString() }); } catch { throw fail('net'); }
    try { j = await r.json(); } catch { /* bez treści */ }
    if (!r.ok) throw fail(j.error === 'invalid_client' || j.error === 'unauthorized_client' ? 'client' : j.error === 'invalid_grant' ? 'auth' : r.status >= 500 ? 'net' : 'login');
    access = { t: j.access_token, until: Date.now() + ((j.expires_in || 3600) - 60) * 1000 };
    return j;
  }
  async function bearer() {
    if (access && access.until > Date.now()) return access.t;
    if (!st.refresh || !client()) throw fail('auth');
    fresh = fresh || token({ grant_type: 'refresh_token', refresh_token: st.refresh }).finally(() => { fresh = null; });
    try { await fresh; } catch (e) { if (e.code === 'auth') forget(); throw e; }
    return access.t;
  }
  async function call(url, opt, again) {
    const t = await bearer(); let r;
    try { r = await o.fetch(url, Object.assign({}, opt, { headers: Object.assign({}, opt && opt.headers, { Authorization: 'Bearer ' + t }) })); } catch { throw fail('net'); }
    if (r.status === 401 && !again) { access = null; return call(url, opt, true); }
    if (!r.ok) { let why = ''; try { why = (await r.json()).error.errors[0].reason; } catch { /* bez treści */ } throw fail(r.status === 401 ? 'auth' : why === 'storageQuotaExceeded' ? 'full' : r.status === 404 ? 'gone' : 'net'); }
    return r;
  }
  const json = async (url, opt) => (await call(url, opt)).json();
  const send = (method, body) => ({ method, headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(body) });

  async function query(q, fields) {
    const out = []; let page = '';
    do { const j = await json(U.api + '/files?' + new URLSearchParams(Object.assign({ q, pageSize: '1000', orderBy: 'createdTime', fields: 'nextPageToken,files(' + fields + ')' }, page && { pageToken: page }))); out.push(...(j.files || [])); page = j.nextPageToken || ''; } while (page && out.length < 50000);
    return out;
  }
  /* folder rozpoznajemy po znaczniku, nie po nazwie – użytkownik może go na Dysku przemianować */
  async function find() {
    if (folder) return folder;
    const l = await query(`mimeType='${FOLDER}' and trashed=false and appProperties has { key='paker' and value='schematics' }`, 'id'); folder = l.length ? l[0].id : null; return folder;
  }
  const make = async (name) => (await find()) || (folder = (await json(U.api + '/files?fields=id', send('POST', { name, mimeType: FOLDER, appProperties: { paker: 'schematics' } }))).id);
  const inside = async () => ((await find()) ? query(`'${folder}' in parents and trashed=false and mimeType!='${FOLDER}'`, 'id,name,size') : []);
  const open = async () => ((await find()) ? ((await json(`${U.api}/files/${folder}/permissions?fields=permissions(id,type)`)).permissions || []).filter((p) => p.type === 'anyone') : []);

  /* wysyłka „resumable”: najpierw opis, potem treść pod adres z nagłówka Location */
  async function put(name, bytes, have) {
    const r = await call(`${U.upload}/files${have ? '/' + have : ''}?uploadType=resumable&fields=id`, send(have ? 'PATCH' : 'POST', have ? {} : { name, parents: [folder] }));
    const to = r.headers.get('location'); if (!to || new URL(to).origin !== new URL(U.upload).origin) throw fail('net');
    return (await json(to, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes })).id;
  }
  /* index.json w folderze: dzięki niemu jeden link daje innym całą listę w źródle „Linki” */
  async function reindex(title) {
    const l = await inside(), old = l.find((f) => f.name === INDEX), files = l.filter((f) => f.name !== INDEX).map((f) => ({ name: f.name, path: 'https://drive.google.com/uc?export=download&id=' + f.id }));
    return put(INDEX, Buffer.from(JSON.stringify({ title, files }, null, 1) + '\n'), old && old.id);
  }
  const addresses = (index) => ({ index: `https://drive.google.com/file/d/${index}/view`, folder: 'https://drive.google.com/drive/folders/' + folder });

  /* jednorazowy serwer tylko na 127.0.0.1, z losowym portem i znacznikiem state */
  function consent(done) {
    if (busy) busy(fail('cancel'));
    return new Promise((resolve, reject) => {
      const verifier = crypto.randomBytes(48).toString('base64url'), state = crypto.randomBytes(24).toString('base64url'); let back = '', timer = 0;
      const end = (e, v) => { if (busy !== end) return; busy = null; clearTimeout(timer); srv.close(); srv.closeIdleConnections(); if (e) reject(e); else resolve(v); };
      const srv = http.createServer((req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1'), p = u.searchParams;
        if (req.method !== 'GET' || u.pathname !== '/' || p.get('state') !== state || !(p.get('code') || p.get('error'))) { res.writeHead(404, { Connection: 'close' }); res.end(); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", Connection: 'close' });
        res.end(`<!doctype html><meta charset="utf-8"><title>Paker</title><body style="font:18px system-ui;background:#0f1420;color:#e8ecf4;display:grid;place-items:center;height:90vh"><p>${html(done)}</p>`);
        if (p.get('error')) end(fail('cancel')); else end(null, { code: p.get('code'), verifier, back });
      });
      busy = end; srv.on('error', () => end(fail('login')));
      srv.listen(0, '127.0.0.1', () => {
        back = 'http://127.0.0.1:' + srv.address().port; timer = setTimeout(() => end(fail('cancel')), wait);
        Promise.resolve(o.open(U.auth + '?' + new URLSearchParams({ client_id: client().id, redirect_uri: back, response_type: 'code', scope: SCOPE, code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state, access_type: 'offline', prompt: 'consent' }))).catch(() => end(fail('login')));
      });
    });
  }

  return {
    async status() {
      if (!client()) return { client: false }; if (!st.refresh) return { client: true, builtin: client() === o.client };
      const j = await json(U.api + '/about?fields=user(displayName,emailAddress)'); return { client: true, user: (j.user && (j.user.emailAddress || j.user.displayName)) || 'Google' };
    },
    client(id, secret) { id = String(id).trim(); secret = String(secret).trim(); if (!CLIENT.test(id) || !secret || id.length + secret.length > 500) throw fail('client'); forget(); st.client = { id, secret }; save(); },
    async login(done) {
      if (!client()) throw fail('client');
      const c = await consent(done); access = null; folder = null; let j;
      try { j = await token({ grant_type: 'authorization_code', code: c.code, code_verifier: c.verifier, redirect_uri: c.back }); } catch (e) { throw e.code === 'auth' ? fail('login') : e; }
      if (!j.refresh_token || !String(j.scope || '').split(' ').includes(SCOPE)) { access = null; throw fail('login'); }
      st.refresh = j.refresh_token; save();
    },
    cancel() { if (busy) busy(fail('cancel')); },
    async logout() { const t = st.refresh; forget(); if (t) try { await o.fetch(U.revoke, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: t }).toString() }); } catch { /* bez sieci: token i tak usunięty z komputera */ } },
    async list() { return (await inside()).filter((f) => f.name !== INDEX).map((f) => ({ id: f.id, name: f.name, size: +f.size || 0 })); },
    async read(id) {
      if (!ID.test(id)) throw fail('gone'); const r = await call(`${U.api}/files/${id}?alt=media`);
      if (+r.headers.get('content-length') > o.max) throw fail('big'); const b = new Uint8Array(await r.arrayBuffer()); if (b.byteLength > o.max) throw fail('big'); return b;
    },
    /* plik o tej samej nazwie zostaje podmieniony (Dysk trzyma poprzednią wersję w historii) */
    async send(files, name) { await make(name); const have = new Map((await inside()).map((f) => [f.name, f.id])); for (const f of files) have.set(f.name, await put(f.name, f.bytes, have.get(f.name))); if ((await open()).length) await reindex(name); },
    async shared() { if (!(await open()).length) return null; const i = (await inside()).find((f) => f.name === INDEX); return i ? addresses(i.id) : null; },
    async share(name) { await make(name); const i = await reindex(name); if (!(await open()).length) await json(`${U.api}/files/${folder}/permissions?fields=id`, send('POST', { type: 'anyone', role: 'reader' })); return addresses(i); },
    async unshare() { for (const p of await open()) await call(`${U.api}/files/${folder}/permissions/${p.id}`, { method: 'DELETE' }); },
  };
};
