/* Dysk Google bez sieci: cała droga od logowania do udostępnienia, na atrapie Google. */
const assert = require('assert'), http = require('http'), gdrive = require('../desktop/gdrive.js'), mock = require('./gdrive-mock.js');
(async () => {
  const M = mock(); let disk = {}, opened = '', how = (u) => M.consent(u); const make = (x) => gdrive(Object.assign({ fetch: M.fetch, open: async (u) => { opened = u; how(u); }, load: () => JSON.parse(JSON.stringify(disk)), save: (v) => { disk = JSON.parse(JSON.stringify(v)); }, client: null, max: 1000, wait: 3000 }, x));
  const code = (c) => (e) => e.code === c, B = (s) => new TextEncoder().encode(s); let d = make();
  assert.deepStrictEqual(await d.status(), { client: false }); await assert.rejects(d.login('ok'), code('client')); assert.throws(() => d.client('zły', 'x'), code('client'));
  d.client(' 1-a.apps.googleusercontent.com ', 'złe'); await assert.rejects(d.login('ok'), code('client')); d.client('1-a.apps.googleusercontent.com', 'tajne'); assert.deepStrictEqual(await d.status(), { client: true, builtin: false });
  /* odmowa, brak reakcji, obcy state */
  how = (u) => M.consent(u, true); await assert.rejects(d.login('ok'), code('cancel')); how = () => {}; await assert.rejects(d.login('ok'), code('cancel'));
  how = (u) => { const p = new URL(u).searchParams; http.get(p.get('redirect_uri') + '/?state=obcy&code=x', (r) => { assert.strictEqual(r.statusCode, 404); r.resume(); M.consent(u); }); }; await d.login('<b>');
  const a = new URL(opened).searchParams; assert.strictEqual(a.get('scope'), 'https://www.googleapis.com/auth/drive.file'); assert.strictEqual(a.get('code_challenge_method'), 'S256'); assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(a.get('redirect_uri'))); assert.ok(!opened.includes('tajne'));
  await assert.rejects(fetch(a.get('redirect_uri'))); assert.strictEqual((await d.status()).user, 'jan@example.com');
  /* zwykłe zajrzenie na Dysk niczego na nim nie tworzy */
  assert.deepStrictEqual(await d.list(), []); assert.strictEqual(await d.shared(), null); assert.strictEqual(M.files.size, 0);
  await d.send([{ name: 'NM-B601.pdf', bytes: B('pdf') }, { name: 'NM-B601.brd', bytes: B('brd') }, { name: 'x.cad', bytes: B('c') }], 'Schematy by Paker');
  let l = await d.list(); assert.deepStrictEqual(l.map((f) => f.name), ['NM-B601.pdf', 'NM-B601.brd', 'x.cad']); assert.strictEqual(Buffer.from(await d.read(l[0].id)).toString(), 'pdf');
  /* ponowne uruchomienie: token z dysku, ten sam folder, podmiana zamiast kopii */
  d = make(); await d.send([{ name: 'NM-B601.pdf', bytes: B('nowy') }], 'Inna nazwa'); l = await d.list(); assert.strictEqual(l.length, 3); assert.strictEqual(Buffer.from(await d.read(l[0].id)).toString(), 'nowy'); assert.strictEqual([...M.files.values()].filter((f) => f.appProperties).length, 1);
  /* udostępnianie: index.json aktualny także po późniejszej wysyłce */
  const s = await d.share('S'), id = /\/d\/([^/]+)/.exec(s.index)[1], idx = () => JSON.parse(Buffer.from(M.files.get(id).bytes).toString()); assert.strictEqual(idx().files.length, 3); assert.ok(idx().files[0].path.endsWith('id=' + l[0].id));
  await d.send([{ name: 'z.fz', bytes: B('z') }], 'S'); assert.strictEqual(idx().files.length, 4); assert.deepStrictEqual(await d.shared(), s); await d.share('S'); const F = [...M.files.values()].find((f) => f.appProperties); assert.strictEqual(F.perms.length, 1); assert.strictEqual(F.perms[0].role, 'reader');
  await d.unshare(); assert.strictEqual(F.perms.length, 0); assert.strictEqual(await d.shared(), null); assert.strictEqual((await d.list()).length, 4);
  /* wygasły token dostępu odnawia się sam, za duży plik, brak miejsca, brak sieci, cofnięta zgoda */
  M.access.clear(); assert.strictEqual((await d.list()).length, 4); await d.send([{ name: 'big.pdf', bytes: new Uint8Array(2000) }], 'S'); await assert.rejects(d.read((await d.list()).pop().id), code('big')); await assert.rejects(d.read('../about'), code('gone'));
  M.full = true; await assert.rejects(d.send([{ name: 'q.pdf', bytes: B('q') }], 'S'), code('full')); M.full = false; M.offline = true; await assert.rejects(d.list(), code('net')); M.offline = false; assert.ok(disk.refresh);
  M.access.clear(); M.refresh.clear(); await assert.rejects(d.list(), code('auth')); assert.ok(!disk.refresh); how = (u) => M.consent(u); await d.login('ok'); assert.strictEqual((await d.list()).length, 5); await d.logout(); assert.strictEqual(M.refresh.size, 0); assert.ok(!disk.refresh && disk.client);
  assert.strictEqual((await make({ client: { id: '2-b.apps.googleusercontent.com', secret: 'tajne' } }).status()).builtin, true);
  console.log('Dysk Google: testy przeszły.');
})().catch((e) => { console.error(e); process.exit(1); });
