// Tek dosyalık sürümü gerçek tarayıcıda oynar: merdiven, bilgisayar, aynı telefonda iki kişi, devam etme, reklam yerleri.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..');
execFileSync('node', [path.join(root, 'scripts/build.mjs')]);
const url = `file://${root}/dist-tek/index.html`;
const browser = await chromium.launch(), errors = [];
async function open(state = {}, hash = '') {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 640 } })).newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + hash);
  await page.evaluate((s) => { localStorage['kapali-kagit-v1'] = JSON.stringify({ seenHelp: true, ...s }); }, state);
  await page.reload();
  const tap = (a, v) => page.click(`[data-a=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`);
  const saved = () => page.evaluate(() => JSON.parse(localStorage['kapali-kagit-v1']));
  return { page, tap, saved, type: async (s) => { for (const d of s) await tap('key', d); }, text: () => page.innerText('#app'),
    turn: () => page.waitForFunction(() => document.querySelector('.key') && !document.querySelector('.wait')),
    result: () => page.waitForSelector('.result') };
}
/** Bilgisayara karşı: rakibin sayısını kayıttan okuyup ilk soruda bil. */
async function winNow(g) {
  await g.tap('random'); await g.tap('closepaper'); await g.turn();
  await g.type((await g.saved()).match.players[1].secret); await g.tap('ask'); await g.result();
}
const only = process.argv[2];
const cases = {
  async merdiven() {
    const g = await open();
    await g.tap('ladder'); await g.page.click('.desk [data-a=climb]');
    for (let n = 2; n <= 10; n++) {
      await winNow(g);
      await g.tap('review'); assert.equal(await g.page.$('#sheet .m0, #sheet .m1, #sheet .m2'), null, 'klasikte hangi rakamın tuttuğu görünmemeli'); await g.tap('close');
      assert.equal((await g.saved()).ladder, n + 1);
      if (n < 10) await g.tap('again');
    }
    assert.match(await g.text(), /tepesine/);
    await g.tap('homead'); assert.match(await g.text(), /Tamamlandı/);
    await g.tap('ladder'); await g.tap('easyladder'); await g.page.click('.desk [data-a=climb]'); await winNow(g); await g.tap('review'); assert.ok(await g.page.$('#sheet .m2'), 'kolay modda renk görünmeli'); await g.tap('close'); await g.tap('homead');
    await g.tap('settings'); await g.tap('resetask'); await g.tap('reset'); assert.equal((await g.saved()).ladder, 2);
  },
  async bilgisayarKazanabilir() {
    const g = await open();
    await g.tap('setup', 'ai'); await g.tap('n', 2); await g.tap('level', 'usta'); await g.tap('start');
    await g.type('01'); await g.tap('closepaper');
    const s = (await g.saved()).match.players[1].secret;
    const wrong = []; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b && `${a}${b}` !== s) wrong.push(`${a}${b}`);
    for (const w of wrong) { await g.turn(); if (await g.page.$('.result')) break; await g.type(w); await g.tap('ask'); await g.page.waitForFunction(() => document.querySelector('.result') || (document.querySelector('.key') && !document.querySelector('.wait'))); await g.page.waitForTimeout(50); if ((await g.saved()).match === null || /Sayını bildi/.test(await g.text())) break; }
    await g.result(); assert.match(await g.text(), /Kaptırdın/); assert.ok((await g.text()).includes(s)); assert.equal((await g.saved()).losses, 1);
  },
  async ikiKisi() {
    const g = await open();
    await g.tap('setup', 'two'); await g.page.fill('#ad0', '<b>Ali</b>'); await g.page.fill('#ad1', 'Ece'); await g.tap('start');
    assert.ok((await g.text()).includes('<b>Ali</b>'), 'isim düz yazı olmalı');
    await g.tap('covernext'); await g.type('1234'); await g.tap('closepaper');
    assert.ok(!(await g.text()).includes('1234'));
    await g.tap('covernext'); await g.type('5678'); await g.tap('closepaper'); await g.tap('covernext');
    await g.type('5790'); await g.tap('ask'); assert.match(await g.text(), /1 doğru yerde, 1 yanlış yerde/);
    await g.tap('handoff'); await g.page.reload(); await g.tap('resume'); await g.tap('covernext');
    assert.match(await g.text(), /5790/); assert.ok(!(await g.text()).includes('5678'), 'kendi sayısı kapalı durmalı');
    await g.type('1243'); await g.tap('ask'); await g.tap('handoff'); await g.tap('covernext');
    await g.type('5790'); await g.tap('ask'); assert.match(await g.text(), /zaten sordun/);
    for (let i = 0; i < 4; i++) await g.tap('del');
    await g.type('5678'); await g.tap('ask'); assert.match(await g.text(), /son hakkı/);
    await g.tap('handoff'); await g.tap('covernext'); await g.type('1230'); await g.tap('ask');
    await g.result(); assert.match(await g.text(), /Ali<\/b> kazandı/); assert.equal((await g.saved()).wins, 0);
    await g.tap('again'); assert.match(await g.text(), /Sıra: <b>Ali/);
  },
  async reklamYerleri() {
    const g = await open({ played: 5 }, '#reklam-deneme');
    await g.tap('setup', 'ai'); await g.tap('n', 3); await g.tap('start'); await g.tap('random'); await g.tap('closepaper'); await g.turn();
    await g.tap('joker'); assert.match(await g.page.innerText('.status'), /\d\. rakam \d/);
    await g.tap('joker'); await g.page.click('.demo-ad button:not([disabled])'); await g.page.waitForFunction(() => /Joker kazandın/.test(document.querySelector('.status').textContent));
    await g.tap('joker'); assert.ok(await g.page.$('[data-a=joker][disabled]'), 'maç başına tek reklam jokeri');
    await g.type((await g.saved()).match.players[1].secret); await g.tap('ask'); await g.result();
    await g.tap('again'); await g.page.waitForSelector('.demo-ad'); await g.page.click('.demo-ad button:not([disabled])'); await g.page.waitForSelector('.secret');
    const n = await open(); await n.tap('setup', 'ai'); await n.tap('n', 3); await n.tap('start'); await n.tap('random'); await n.tap('closepaper'); await n.turn(); await n.tap('joker');
    assert.ok(await n.page.$('[data-a=joker][disabled]'), 'tarayıcıda reklam yok');
  },
};
const results = await Promise.allSettled(Object.entries(cases).filter(([k]) => !only || k === only).map(async ([name, f]) => { const t = Date.now(); try { await f(); console.log('geçti ', name, ((Date.now() - t) / 1000).toFixed(1) + ' sn'); } catch (e) { console.log('KALDI ', name, e.stack.split('\n').slice(0, 6).join('\n')); throw e; } }));
await browser.close();
if (errors.length) console.log('sayfa hataları', errors);
process.exit(results.some((r) => r.status === 'rejected') || errors.length ? 1 : 0);
