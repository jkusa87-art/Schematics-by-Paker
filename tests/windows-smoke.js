/* Uruchamia ZAINSTALOWANY program na Windowsie, otwiera przykład z wiersza poleceń i sprawdza połączenie schematu z płytą. */
const { _electron } = require('playwright-core'), assert = require('assert'), path = require('path');
(async () => {
  const exe = path.join(process.env.ProgramFiles, 'Schematics by Paker', 'Schematics by Paker.exe'), S = path.join(__dirname, '../shared');
  const app = await _electron.launch({ executablePath: exe, args: [path.join(S, 'sample-schematic.pdf'), path.join(S, 'sample-board.brd')] }), p = await app.firstWindow(), errors = [];
  p.on('pageerror', (e) => errors.push(String(e))); await p.waitForFunction(() => document.querySelectorAll('.tab').length === 2, null, { timeout: 60000 });
  await p.fill('#q', 'PU2'); await p.waitForFunction(() => document.querySelectorAll('#res .it').length > 1, null, { timeout: 30000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'windows-smoke.png' }); const info = await p.evaluate(() => document.querySelector('#info').textContent);
  assert.ok(info.includes('PU2') && info.includes('PHASE_5V'), info.slice(0, 200)); assert.ok(await p.evaluate(() => document.querySelector('.hits span').textContent.includes('1')));
  await p.click('#bFix'); await p.click('[data-s=dead]'); await p.waitForFunction(() => document.querySelectorAll('.chips button').length > 2); await p.waitForTimeout(400); await p.screenshot({ path: 'windows-repair.png' });
  const key = await p.evaluate(() => window.paker.winkey()); assert.ok(key === '' || /^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$/.test(key)); assert.strictEqual(await p.evaluate(async () => { await window.paker.secret('[{"repo":"a/b","token":"t"}]'); return window.paker.secret(); }), '[{"repo":"a/b","token":"t"}]');
  const gh = path.join(process.env.APPDATA, path.basename(await app.evaluate(({ app: a }) => a.getPath('userData'))), 'github.bin'); if (require('fs').existsSync(gh)) assert.ok(!require('fs').readFileSync(gh).includes('token')); else assert.fail('brak zaszyfrowanego pliku'); await p.evaluate(() => window.paker.secret('[]'));
  /* odczyt napisu z układu: silnik działa z zainstalowanego programu, bez internetu */
  await p.click('[data-t=chip]'); await p.click('#hPhoto'); await p.setInputFiles('#pcIn', { name: 'uklad.png', mimeType: 'image/png', buffer: Buffer.from(await p.evaluate(require('./chip-photo.js')(['6962', 'GA0T15'], 0)), 'base64') }); await p.waitForFunction(() => !document.querySelector('#pcPic').hidden); await p.selectOption('#pcLogo', 'aos');
  { const r = await p.locator('#pcCv').boundingBox(); await p.mouse.move(r.x + r.width * 0.2, r.y + r.height * 0.33); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.8, r.y + r.height * 0.75, { steps: 6 }); await p.mouse.up(); await p.click('#pcGo'); await p.waitForFunction(() => /AON6962/.test(document.querySelector('#pcOut').textContent), null, { timeout: 90000 }); await p.screenshot({ path: 'windows-chip.png' }); await p.click('#pcX'); }
  await p.click('#bFix'); await p.click('#bLib'); await p.click('#lSrc [data-g="1"]'); await p.waitForFunction(() => document.querySelectorAll('#lr .it').length > 20, null, { timeout: 20000 }); await p.fill('#lq', 'teres pwr'); await p.waitForTimeout(400); await p.click('#lr .it'); await p.waitForFunction(() => document.querySelectorAll('.tab').length === 3, null, { timeout: 60000 });
  assert.strictEqual(await p.evaluate(() => typeof require), 'undefined'); assert.deepStrictEqual(errors, []);
  await app.close(); console.log('Program działa na Windowsie.');
})().catch((e) => { console.error(e); process.exit(1); });
