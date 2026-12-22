/* Uruchamia ZAINSTALOWANY program na Windowsie, otwiera przykład z wiersza poleceń i sprawdza połączenie schematu z płytą. */
const { _electron } = require('playwright-core'), assert = require('assert'), path = require('path');
(async () => {
  const exe = path.join(process.env.ProgramFiles, 'Schematics by Paker', 'Schematics by Paker.exe'), S = path.join(__dirname, '../shared');
  const app = await _electron.launch({ executablePath: exe, args: [path.join(S, 'sample-schematic.pdf'), path.join(S, 'sample-board.brd')] }), p = await app.firstWindow(), errors = [];
  p.on('pageerror', (e) => errors.push(String(e))); await p.waitForFunction(() => document.querySelectorAll('.tab').length === 2, null, { timeout: 60000 });
  await p.fill('#q', 'PU2'); await p.waitForFunction(() => document.querySelectorAll('#res .it').length > 1, null, { timeout: 30000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'windows-smoke.png' }); const info = await p.evaluate(() => document.querySelector('#info').textContent);
  assert.ok(info.includes('PU2') && info.includes('PHASE_5V'), info.slice(0, 200)); assert.ok(await p.evaluate(() => document.querySelector('.hits span').textContent.includes('1')));
  assert.strictEqual(await p.evaluate(() => typeof require), 'undefined'); assert.deepStrictEqual(errors, []);
  await app.close(); console.log('Program działa na Windowsie.');
})().catch((e) => { console.error(e); process.exit(1); });
