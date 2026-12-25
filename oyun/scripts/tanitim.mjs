// Tanıtım videosu (dikey, 1080x1920), mağaza ekran görüntüleri ve afişler -> tanitim/
// Çalıştır: npm run build && node scripts/tanitim.mjs [video|gorsel]     (Playwright ve ffmpeg gerekir)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { foldSvg, scene, pencil } from '../src/art.js';
import { score, sayScore } from '../src/core.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(root, ...p), out = at('tanitim');
const tmp = await mkdtemp(path.join(tmpdir(), 'kagit-tanitim-'));
const what = process.argv[2];
await mkdir(out, { recursive: true });
const fonts = (await readFile(at('dist-tek/index.html'), 'utf8')).match(/@font-face\{[^}]*\}/g).join('\n');
const browser = await chromium.launch();

// ------------------------------------------------ oyundan gerçek ekran görüntüleri
const url = `file://${at('dist-tek/index.html')}`;
const S = (n, clue, secret, guesses) => {
  const sc = (s, g) => ({ g, ...score(s, g) });
  const mk = (name, mine, theirs, gs) => ({ name, secret: mine, guesses: gs.map((g) => sc(theirs, g)), notes: {}, jokers: 1, opened: {} });
  return { mode: 'ai', n, clue, level: 'kalfa', first: 0, turn: 0, winner: null, adJoker: false, players: [mk('Sen', secret[0], secret[1], guesses[0]), mk('Bilgisayar', secret[1], secret[0], guesses[1])] };
};
const m4 = S(4, 'klasik', ['2806', '5678'], [['5790', '5871', '5687'], ['1234', '2715', '2096']]);
const m10 = S(10, 'renkli', ['3950271846', '7418205936'], [['1234567890', '7401928536', '7418295036'], ['5082641937', '3951842067', '3950287146']]);
async function grab(name, state, steps = async () => {}) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3 })).newPage();
  await page.goto(url);
  await page.evaluate((s) => { localStorage['kapali-kagit-v1'] = JSON.stringify({ seenHelp: true, sound: false, ...s }); }, state);
  await page.reload();
  await steps(page, (a, v) => page.click(`[data-a=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`));
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
  const f = path.join(tmp, `${name}.png`); await page.screenshot({ path: f }); await page.context().close();
  return `data:image/png;base64,${(await readFile(f)).toString('base64')}`;
}
const [ana, klasik, renkli, merdiven, iki, sonuc] = await Promise.all([
  grab('ana', { ladder: 5 }),
  grab('klasik', { match: m4 }, async (p, tap) => { await tap('resume'); for (const d of '567') await tap('key', d); }),
  grab('renkli', { match: m10 }, async (p, tap) => { await tap('resume'); for (const d of '7418') await tap('key', d); }),
  grab('merdiven', { ladder: 6, best: { '2k': 3, '3k': 5, '4k': 6, '5k': 7 } }, async (p, tap) => tap('ladder')),
  grab('iki', { names: ['Elif', 'Kerem'] }, async (p, tap) => { await tap('setup', 'two'); await tap('start'); }),
  grab('sonuc', { match: m4 }, async (p, tap) => { await tap('resume'); for (const d of '5678') await tap('key', d); await tap('ask'); await p.waitForSelector('.result', { timeout: 9000 }); }),
]);

const BG = 'linear-gradient(102deg,#2340c7 0 54%,#162b91 54% 59%,#d62f2b 59%)';
async function still(file, w, h, body, css = '') {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>${fonts}*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:${BG};color:#fff;font:600 40px/1.2 "Baloo 2"}h1{font-weight:800;line-height:.98;letter-spacing:-.02em;text-wrap:balance}svg{overflow:visible}.ph{position:absolute;background:#0d1330;box-shadow:26px 32px 0 #0003}.ph img{display:block;width:100%;height:100%}${css}</style>${body}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.screenshot({ path: path.join(out, file) }); await page.close();
}
if (what !== 'video') {
  const shot = (f, img, title) => still(f, 1080, 1920, `<h1>${title}</h1><div class="ph"><img src="${img}"></div>`,
    'h1{position:absolute;left:70px;right:70px;top:84px;font-size:104px}.ph{left:170px;top:420px;width:740px;height:1450px;border-radius:84px;padding:22px}.ph img{border-radius:64px}');
  await Promise.all([
    shot('ekran-1.png', klasik, 'Rakibin sayısını bul'),
    shot('ekran-2.png', merdiven, '2 rakamla başla, 10’a tırman'),
    shot('ekran-3.png', iki, 'Aynı telefonda iki kişi'),
    shot('ekran-4.png', renkli, 'Kolay modda tutan rakamlar renkli'),
    shot('ekran-5.png', sonuc, 'Son hakka kadar bitmez'),
    still('magaza-kapak-1024x500.png', 1024, 500, `<div style="position:absolute;right:20px;top:20px;width:560px;height:460px">${scene()}</div><h1>Kapalı<br>Kâğıt</h1><p>İki kişilik<br>sayı düellosu</p>`, 'h1{position:absolute;left:52px;top:112px;font-size:112px}p{position:absolute;left:56px;top:346px;font-size:36px}svg{width:100%;height:100%}'),
    still('afis-kare-1080.png', 1080, 1080, `<h1>Kâğıdını kapat,<br>sayını sakla.</h1><div class="sc">${scene()}</div><p>Kapalı Kâğıt: iki kişilik sayı düellosu</p>`, 'h1{position:absolute;left:64px;top:64px;font-size:122px}.sc{position:absolute;left:90px;top:330px;width:900px;height:570px}svg{width:100%;height:100%}p{position:absolute;left:64px;right:64px;bottom:52px;font-size:46px}'),
    still('afis-hikaye-1080x1920.png', 1080, 1920, `<h1>Arkadaşın 5678 yazdı.<br>Sen 5790 dedin.</h1><div class="c"><div><b>1</b><span>doğru yerde</span></div><div><b class="n">1</b><span>yanlış yerde</span></div></div><div class="sc">${scene()}</div><h2>Hangileri, sen bul.</h2><p>Kapalı Kâğıt</p>`,
      'h1{position:absolute;left:70px;right:60px;top:130px;font-size:112px}.c{position:absolute;left:70px;top:610px;display:grid;gap:26px;font-size:62px}.c div{display:flex;align-items:center;gap:30px}.c b{font:110px/140px "Patrick Hand";width:140px;height:140px;text-align:center;background:#0b8a4b;border-radius:26px}.c .n{background:#ffe2a0;color:#6b4700;border-radius:50%;box-shadow:inset 0 0 0 8px #f2a100}.sc{position:absolute;left:60px;top:920px;width:960px;height:590px}svg{width:100%;height:100%}h2{position:absolute;left:70px;right:70px;top:1620px;font-size:92px;font-weight:800;line-height:1}p{position:absolute;left:72px;top:1750px;font-size:54px}'),
  ]);
}

// ------------------------------------------------ video
const FPS = 30, LEN = 20;
if (what !== 'gorsel') {
  const page0 = (await readFile(at('scripts/tanitim.html'), 'utf8')).replace('/*FONT*/', () => fonts);
  const G = ['5790', '5871', '5687', '5678'].map((g) => { const r = score('5678', g); return [g, r.b, r.c, sayScore(r, 4)]; });
  const rows = G.map(([g, b, c], i) => `<div class="r" data-i="${i}" style="top:${32 + i * 118}px">${[...g].map((d) => `<span>${d}</span>`).join('')}<em>${b}</em><i>${c}</i></div>`).join('');
  const html = `
    <div class="a t" id="t1" style="top:90px">Sayını yaz.</div><div class="a t" id="t2" style="top:176px">Kâğıdını kapat.</div>
    <div class="a" id="f1" style="left:22px;top:380px;width:260px">${foldSvg('#2340c7')}</div><div class="a" id="f2" style="left:262px;top:440px;width:260px">${foldSvg('#d62f2b')}</div>
    <div class="a t" id="t3" style="top:70px;font-size:68px">Rakibinkini<br>bulmaya çalış.</div>
    <div class="a pad" id="pad" style="left:36px;top:260px;width:468px;height:520px">${rows}</div>
    <svg class="a" id="pen" width="200" height="40" style="left:0;top:0" viewBox="0 -20 200 40">${pencil(0, 0, 0, 1.3)}</svg>
    <div class="a sub" id="say" style="top:812px;font-size:42px;font-weight:800;text-align:center"></div>
    <div class="a t" id="t4" style="top:90px">2 rakamla başla.</div><div class="a big" id="num" style="top:350px"></div><div class="a t" id="t5" style="top:740px">10’a kadar çık.</div>
    <div class="a phone" id="p1" style="left:32px;top:250px"><img src="${renkli}"></div><div class="a phone" id="p2" style="left:178px;top:250px"><img src="${iki}"></div><div class="a t" id="t6" style="top:60px;font-size:62px"></div>
    <div class="a" id="sc" style="left:20px;top:100px;width:500px;height:400px">${scene().replace('<svg', '<svg width="100%" height="100%"')}</div><div class="a t" id="t7" style="top:560px;font-size:96px">Kapalı<br>Kâğıt</div><div class="a sub" id="t8" style="top:770px">Sen de bir sayı tut.<br>Bakalım kaç soruda bulacaklar.</div>`;
  // Sayfada çalışır: t anındaki kareyi çizer.
  const seek = (t) => {
    const $ = (i) => document.getElementById(i), C = (x) => Math.max(0, Math.min(1, x));
    const back = (x) => { x = C(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }, out = (x) => 1 - (1 - C(x)) ** 3;
    const put = (id, a, z, f) => { const e = $(id), on = t >= a && t < z; e.style.opacity = on ? 1 : 0; if (on) e.style.transform = f(t - a, z - t); };
    const pop = (d, r) => `translateY(${(1 - out(d / 0.35)) * 60 - (1 - out(r / 0.2)) * 60}px)`;
    const fade = (id, a, z) => { put(id, a, z, pop); if (t >= a && t < z) $(id).style.opacity = Math.min(C((t - a) / 0.2), C((z - t) / 0.15)); };
    fade('t1', 0, 3); fade('t2', 1.1, 3);
    put('f1', 0.15, 3, (d, r) => `translateX(${(back(d / 0.5) - 1) * 420 - (1 - out(r / 0.25)) * 500}px) rotate(-8deg)`);
    put('f2', 1.2, 3, (d, r) => `translateX(${(1 - back(d / 0.5)) * 420 + (1 - out(r / 0.25)) * 500}px) rotate(7deg)`);
    fade('t3', 3, 10.4);
    put('pad', 3.05, 10.4, (d, r) => `translateY(${(1 - back(d / 0.5)) * 800 + (1 - out(r / 0.25)) * 900}px) rotate(-2deg)`);
    const start = [3.7, 5.3, 6.9, 8.3], say = window.say;
    let penOn = false, s = '', sAt = 0;
    document.querySelectorAll('.r').forEach((r, i) => {
      const d = t - start[i];
      [...r.children].forEach((e, k) => {
        if (k < 4) { const x = C((d - k * 0.13) / 0.12); e.style.opacity = x; e.style.transform = `rotate(${(1 - x) * -12}deg)`; } else { const x = C((d - 0.72 - (k - 4) * 0.12) / 0.16); e.style.opacity = e.textContent === '0' ? 0 : x; e.style.transform = `scale(${2.2 - 1.2 * x})`; }
      });
      if (d > -0.1 && d < 0.6) { penOn = true; const x = 92 + C(d / 0.52) * 4 * 62, y = 260 + 32 + i * 118 + 78 + Math.sin(d * 45) * 13; $('pen').style.transform = `translate(${x}px,${y - 20}px) rotate(-38deg)`; }
      if (d > 0.75) { s = say[i]; sAt = start[i] + 0.75; }
    });
    $('pen').style.opacity = penOn ? 1 : 0; $('pen').style.transformOrigin = '0 20px';
    $('say').textContent = s; $('say').style.opacity = s && t < 10.3 ? 1 : 0; $('say').style.transform = `scale(${0.8 + 0.2 * back((t - sAt) / 0.25)})`; $('say').style.fontSize = s === 'Bildin!' ? '74px' : '';
    fade('t4', 10.5, 14); fade('t5', 12.9, 14);
    const full = '7418205936', n = Math.max(2, Math.min(10, 2 + Math.floor((t - 11.1) / 0.22)));
    put('num', 10.7, 14, () => `scale(${0.88 + 0.12 * back(((t - 11.1) % 0.22) / 0.16 + (n === 10 || t < 11.1 ? 1 : 0))})`);
    $('num').textContent = full.slice(0, n); $('num').style.fontSize = `${Math.min(250, 1010 / n)}px`; $('num').style.lineHeight = '300px';
    if (t >= 14) $('t6').innerHTML = t < 15.7 ? 'Zor geldiyse<br>kolay mod.' : 'Aynı telefonda iki kişi.';
    fade('t6', t < 15.7 ? 14.1 : 15.7, t < 15.7 ? 15.7 : 17.3);
    put('p1', 14.05, 17.3, (d, r) => `translateY(${(1 - back(d / 0.45)) * 900 + (1 - out(r / 0.25)) * 900}px) translateX(${70 - 70 * out((t - 15.6) / 0.4)}px) rotate(${-4 * out((t - 15.6) / 0.4)}deg)`);
    put('p2', 15.65, 17.3, (d, r) => `translateY(${(1 - back(d / 0.45)) * 900 + (1 - out(r / 0.25)) * 900}px) rotate(4deg)`);
    put('sc', 17.4, 99, (d) => `scale(${0.6 + 0.4 * back(d / 0.45)})`); fade('t7', 17.65, 99); fade('t8', 18.1, 99);
  };
  const N = FPS * LEN, W = 6;
  await Promise.all(Array.from({ length: W }, async (_, w) => {
    const page = await (await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })).newPage();
    await page.setContent(page0.replace('<div id="s"></div>', () => `<div id="s">${html}</div>`));
    await page.evaluate(() => Promise.all([document.fonts.ready, ...['600', '800'].map((x) => document.fonts.load(`${x} 20px "Baloo 2"`, 'aığ')), ...[...document.images].map((i) => i.decode())]));
    await page.evaluate(`window.say=${JSON.stringify(G.map((g) => g[3]))};window.seek=${seek}`);
    for (let i = w; i < N; i += W) { await page.evaluate((t) => window.seek(t), i / FPS); await page.screenshot({ path: path.join(tmp, `k${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 }); }
  }));

  // ses: marimba döngüsü, kalem hışırtısı, vuruşlar (hepsi burada üretiliyor, telifsiz)
  const SR = 44100, buf = new Float32Array(SR * LEN);
  const add = (at0, len, f) => { const o = Math.round(at0 * SR); for (let i = 0; i < len * SR && o + i < buf.length; i++) if (o + i >= 0) buf[o + i] += f(i / SR); };
  const mar = (t, f, v = 0.2) => add(t, 0.5, (x) => v * Math.exp(-x * 9) * (Math.sin(6.2832 * f * x) + 0.35 * Math.sin(6.2832 * f * 3.93 * x) * Math.exp(-x * 25)) * Math.min(1, x * 400));
  const thump = (t, v = 0.5) => add(t, 0.25, (x) => v * Math.exp(-x * 18) * Math.sin(6.2832 * (55 * x + 5 * (1 - Math.exp(-x * 30)))));
  let lp = 0; const scr = (t, l = 0.1) => add(t, l, (x) => { const n = Math.random() * 2 - 1; lp += 0.45 * (n - lp); return 0.28 * (n - lp) * Math.sin((3.1416 * x) / l); });
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const chords = [[48, 60, 64, 67, 72], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 59, 62, 67, 71]];
  const beat = 0.25;
  for (let k = 0; k * beat < LEN - 1.2; k++) { const t = k * beat, c = chords[Math.floor(t / 2) % 4]; if (k % 4 === 0) { mar(t, hz(c[0]), 0.26); thump(t, 0.28); } if ([0, 1, 3, 4, 6, 7].includes(k % 8)) mar(t, hz(c[1 + ((k * 3) % 4)]), 0.11); if (k % 2) scr(t, 0.03); }
  for (const t of [0.35, 1.4, 3.3, 14.3, 15.9, 17.6]) thump(t, 0.6);
  [3.7, 5.3, 6.9, 8.3].forEach((t, i) => { for (let k = 0; k < 4; k++) scr(t + k * 0.13, 0.1); mar(t + 0.75, hz(i === 3 ? 84 : 79), 0.25); });
  [72, 76, 79, 84, 88].forEach((m, i) => mar(9.05 + i * 0.09, hz(m), 0.26));
  for (let k = 0; k < 9; k++) mar(11.1 + k * 0.22, hz(67 + [0, 2, 4, 5, 7, 9, 11, 12, 14][k]), 0.24);
  [60, 67, 72, 76, 84].forEach((m) => mar(18.95, hz(m), 0.2));
  const wav = Buffer.alloc(44 + buf.length * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + buf.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((x, i) => wav.writeInt16LE(Math.round(Math.tanh(x * 1.2) * 30000), 44 + i * 2));
  await writeFile(path.join(tmp, 'ses.wav'), wav);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'k%04d.jpg'), '-i', path.join(tmp, 'ses.wav'), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', path.join(out, 'tanitim-video.mp4')]);
}
await browser.close();
console.log('Hazır: tanitim/');
