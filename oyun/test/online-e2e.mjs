// Online odayı iki ayrı tarayıcıyla, Firebase emülatörüne karşı oynar.
// Önce başka bir terminalde: npx firebase-tools emulators:start --only auth,database --project demo-kagit
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(mkdtempSync(path.join(tmpdir(), 'kagit-')), 'dist');
const env = { ...process.env, OUT_DIR, PORT: '5188', FIREBASE_API_KEY: 'demo', FIREBASE_PROJECT_ID: 'demo-kagit', FIREBASE_AUTH_DOMAIN: 'demo', FIREBASE_APP_ID: 'demo', FIREBASE_DATABASE_URL: 'http://127.0.0.1:9000?ns=demo-kagit-default-rtdb', FIREBASE_EMULATOR: '127.0.0.1' };
const srv = spawn('node', [path.join(root, 'scripts/build.mjs'), '--serve'], { env });
await new Promise((ok) => srv.stdout.on('data', (d) => String(d).includes('http://') && ok()));
const browser = await chromium.launch();
const errors = [];
const player = async (name) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(10000);
  page.on('console', (m) => /warn|error/.test(m.type()) && process.env.DEBUG && console.log(name, m.text()));
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto('http://localhost:5188/');
  await page.evaluate((n) => { localStorage['kapali-kagit-v1'] = JSON.stringify({ seenHelp: true, myName: n, sound: false }); }, name);
  await page.reload();
  const tap = (a, v) => page.click(`[data-a=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`);
  const type = async (s) => { for (const d of s) await tap('key', d); };
  return { page, name, tap, type, ask: async (s) => { await page.waitForFunction(() => /Sıra sende|İlk soru senden|Son hakkın/.test(document.querySelector('.status')?.textContent)); await type(s); await tap('ask'); }, has: (t) => page.waitForFunction((x) => document.querySelector('#app').innerText.includes(x), t, { timeout: 15000 }) };
};
const db = (p, init) => fetch(`http://127.0.0.1:9000/${p}.json?ns=demo-kagit-default-rtdb`, { ...init, headers: { Authorization: 'Bearer owner' } }).then((r) => r.json());
try {
  const a = await player('Ayşe'), b = await player('Barış'), c = await player('Cem');
  await a.tap('online'); await a.tap('n', 4); await a.tap('create');
  await a.page.waitForSelector('.bigcode');
  const code = await a.page.textContent('.bigcode');
  await b.tap('online'); await b.page.fill('#code', 'ZZZZZ'); await b.tap('join'); await b.has('Bu kodla bir oda yok');
  await b.page.fill('#code', code.toLowerCase()); await b.tap('join');
  await b.has('Gizli sayını yaz'); await a.has('Gizli sayını yaz');
  await c.tap('online'); await c.page.fill('#code', code); await c.tap('join'); await c.has('Bu oda dolu');

  await a.type('1234'); await a.tap('closepaper'); await a.has('Barış sayısını yazıyor');
  await b.type('5678'); await b.tap('closepaper');
  await a.has('İlk soru senden');
  let raw = JSON.stringify(await db(`rooms/${code}`));
  assert.ok(!raw.includes('1234') && !raw.includes('5678'), 'gizli sayı sunucuda görünmemeli');

  await a.ask('5790'); await a.has('1 doğru yerde, 1 yanlış yerde'); await b.has('5790');
  await b.ask('1243'); await b.has('2 doğru yerde, 2 yanlış yerde');

  await b.page.reload(); await b.tap('rejoin'); await b.page.waitForSelector('.row'); // bağlantı kopup dönme
  await a.ask('5678'); await b.has('Son hakkın!'); await a.has('son hakkını kullanıyor');
  await b.ask('1234');
  await a.has('Berabere!'); await b.has('Berabere!'); await b.has('1234');

  await a.tap('again'); await a.type('9876'); await a.tap('closepaper');
  await b.has('rövanş istiyor'); await b.tap('again'); await b.type('4321'); await b.tap('closepaper');
  await b.ask('9875'); await a.ask('4320'); await b.ask('9876'); await a.ask('4312');
  await b.has('Bildin!'); await a.has('Kaptırdın!'); await a.has('4321');
  assert.equal((await a.page.innerText('#app')).includes('şaibeli'), false);

  // Hile: rakibin açtığı sayı verdiği cevaplarla uyuşmazsa yakalanır.
  await a.tap('again'); await b.tap('again');
  await a.type('9876'); await a.tap('closepaper'); await b.type('4321'); await b.tap('closepaper');
  await a.has('İlk soru senden');
  await a.type('4321');
  await db(`rooms/${code}/rounds/r2/answers/t0`, { method: 'PUT', body: JSON.stringify({ b: 0, c: 0, m: '0000' }) }); // sahte cevap
  await a.tap('ask'); await a.has('Hiçbiri yok');
  await b.ask('9876');
  await a.has('şaibeli');

  await b.tap('leaveroom'); await a.has('Rakibin odadan ayrıldı');
  assert.equal(await db(`rooms/${code}`), null);

  // Kurallar: anonim olmayan okuyamaz, yazamaz.
  const base = 'http://127.0.0.1:9000/rooms';
  assert.equal((await fetch(`${base}.json?ns=demo-kagit-default-rtdb`)).status, 401);
  assert.equal((await fetch(`${base}/AAAAA.json?ns=demo-kagit-default-rtdb`, { method: 'PUT', body: '{"n":4}' })).status, 401);
  assert.deepEqual(errors, []);
  console.log('Online oda testi geçti');
} catch (e) {
  let i = 0;
  for (const ctx of browser.contexts()) console.log(`--- ${i++}`, await ctx.pages()[0].innerText('#app'));
  console.log(errors); throw e;
} finally { await browser.close(); srv.kill(); }
