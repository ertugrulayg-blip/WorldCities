// İkonları ve açılış ekranlarını oyunun kendi çizimlerinden üretir. Playwright gerekir.
import { createRequire } from 'node:module';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { foldSvg } from '../src/art.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(root, ...p);
const font = (await readFile(at('node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2'))).toString('base64');
const b = await chromium.launch();
const p = await b.newPage();
const BG = 'linear-gradient(102deg,#2340c7 0 50%,#162b91 50% 56%,#d62f2b 56%)';
async function draw(w, h, { paper, bg = BG, round = false }, ...files) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<style>@font-face{font-family:"Patrick Hand";src:url(data:font/woff2;base64,${font})}*{margin:0}div{width:${w}px;height:${h}px;display:grid;place-items:center;background:${bg};${round ? 'border-radius:50%;overflow:hidden;' : ''}}svg{height:${paper}px;width:auto;transform:rotate(-7deg) translate(2%,1%)}</style><div>${foldSvg('#2340c7')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  const png = await p.screenshot({ omitBackground: true });
  for (const f of files) { await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, png); }
}
await draw(192, 192, { paper: 150 }, at('public/icon-192.png'));
await draw(512, 512, { paper: 400 }, at('public/icon-512.png'), at('tanitim/ikon-512.png'));
await draw(1024, 1024, { paper: 800 }, at('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
const res = at('android/app/src/main/res');
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await draw(48 * k, 48 * k, { paper: 37 * k }, `${res}/mipmap-${d}/ic_launcher.png`);
  await draw(48 * k, 48 * k, { paper: 32 * k, round: true }, `${res}/mipmap-${d}/ic_launcher_round.png`);
  await draw(108 * k, 108 * k, { paper: 56 * k, bg: 'transparent' }, `${res}/mipmap-${d}/ic_launcher_foreground.png`);
}
const dim = async (f) => { const x = await readFile(f); return [x.readUInt32BE(16), x.readUInt32BE(20)]; };
for (const d of await readdir(res)) if (d === 'drawable' || /^drawable-(land|port)/.test(d)) { const f = `${res}/${d}/splash.png`, [w, h] = await dim(f); await draw(w, h, { paper: Math.min(w, h) * 0.45 }, f); }
const s = at('ios/App/App/Assets.xcassets/Splash.imageset');
await draw(2732, 2732, { paper: 700 }, ...['', '-1', '-2'].map((x) => `${s}/splash-2732x2732${x}.png`));
await b.close();
