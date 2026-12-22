/* Atrapa Google (OAuth + Drive v3) do testów: sprawdza PKCE, zakres i uprawnienia tak jak prawdziwy serwer. */
const crypto = require('crypto');
module.exports = function mock() {
  const M = { files: new Map(), log: [], codes: new Map(), refresh: new Set(), access: new Set(), n: 1, full: false, uploads: new Map() };
  const J = (o, s, h) => new Response(o == null ? null : JSON.stringify(o), { status: s || 200, headers: Object.assign({ 'content-type': 'application/json' }, h) });
  const err = (s, reason) => J({ error: { errors: [{ reason }] } }, s);
  /* użytkownik klika „Zezwól” */
  M.consent = async (url, deny) => { const p = new URL(url).searchParams, code = 'c' + M.n++; M.last = p; M.codes.set(code, p); return fetch(p.get('redirect_uri') + '/?' + new URLSearchParams(Object.assign({ state: p.get('state') }, deny ? { error: 'access_denied' } : { code }))); };
  M.fetch = async (url, opt) => {
    opt = opt || {}; const u = new URL(url), m = opt.method || 'GET'; M.log.push(m + ' ' + u.host + u.pathname); if (M.offline) throw new TypeError('offline');
    if (u.host === 'oauth2.googleapis.com') {
      const b = new URLSearchParams(opt.body); if (u.pathname === '/revoke') { M.refresh.delete(b.get('token')); return J({}); }
      if (b.get('client_secret') !== 'tajne') return J({ error: 'invalid_client' }, 401);
      const at = 'a' + M.n++; let rt;
      if (b.get('grant_type') === 'refresh_token') { if (!M.refresh.has(b.get('refresh_token'))) return J({ error: 'invalid_grant' }, 400); }
      else { const p = M.codes.get(b.get('code')); M.codes.delete(b.get('code')); if (!p || p.get('redirect_uri') !== b.get('redirect_uri') || crypto.createHash('sha256').update(b.get('code_verifier')).digest('base64url') !== p.get('code_challenge')) return J({ error: 'invalid_grant' }, 400); rt = 'r' + M.n++; M.refresh.add(rt); }
      M.access.add(at); return J({ access_token: at, expires_in: 3600, refresh_token: rt, scope: 'https://www.googleapis.com/auth/drive.file' });
    }
    if (u.host === 'drive.google.com' && u.pathname === '/uc') { const f = M.files.get(u.searchParams.get('id')), d = f && M.files.get(f.parents[0]); return f && d.perms.length ? new Response(f.bytes, { headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="x"; filename*=UTF-8''${encodeURIComponent(f.name)}` } }) : new Response('<html>zaloguj się</html>', { headers: { 'content-type': 'text/html; charset=utf-8' } }); }
    const h = new Headers(opt.headers); if (!M.access.has((h.get('authorization') || '').slice(7))) return err(401, 'authError');
    if (u.pathname.startsWith('/upload/')) {
      if (m === 'PUT') { const t = M.uploads.get(u.searchParams.get('upload_id')); if (M.full) return err(403, 'storageQuotaExceeded'); const f = M.files.get(t.id) || Object.assign({ perms: [] }, t); f.bytes = new Uint8Array(opt.body); f.size = String(f.bytes.length); M.files.set(t.id, f); return J({ id: t.id }); }
      const id = u.pathname.split('/files/')[1], k = 'u' + M.n++; M.uploads.set(k, id ? { id } : Object.assign({ id: 'plik' + M.n++ }, JSON.parse(opt.body))); return J(null, 200, { location: u.origin + u.pathname + '?upload_id=' + k });
    }
    const q = u.pathname.replace('/drive/v3', '').split('/').filter(Boolean);
    if (q[0] === 'about') return J({ user: { emailAddress: 'jan@example.com' } });
    if (!q[1]) {
      if (m === 'POST') { const f = Object.assign({ id: 'folder' + M.n++, perms: [], parents: [] }, JSON.parse(opt.body)); M.files.set(f.id, f); return J({ id: f.id }); }
      const s = u.searchParams.get('q'), par = /'([^']+)' in parents/.exec(s), all = [...M.files.values()].filter((f) => (par ? f.parents.includes(par[1]) : f.appProperties && f.appProperties.paker === 'schematics')), at = +(u.searchParams.get('pageToken') || 0);
      return J({ files: all.slice(at, at + 2).map(({ id, name, size }) => ({ id, name, size })), nextPageToken: at + 2 < all.length ? String(at + 2) : undefined });
    }
    const f = M.files.get(q[1]); if (!f) return err(404, 'notFound');
    if (q[2] === 'permissions') { if (m === 'POST') { f.perms.push(Object.assign({ id: 'p' + M.n++ }, JSON.parse(opt.body))); return J({ id: 'p' }); } if (m === 'DELETE') { f.perms = f.perms.filter((p) => p.id !== q[3]); return J(null, 204); } return J({ permissions: [{ id: 'o', type: 'user' }, ...f.perms] }); }
    return new Response(f.bytes, { headers: { 'content-length': f.size } });
  };
  return M;
};
