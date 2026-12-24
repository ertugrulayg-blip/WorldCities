// src/ -> dist/ (telefon ve web) + dist-tek/index.html (tek dosyalık sürüm)
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const at = (...p) => path.join(root, ...p);
const env = {};
// WorldCities'in Firebase ayarları varsa onlar da kullanılır; oyun/.env önceliklidir.
for (const f of [at('../.env.local'), at('.env')]) {
  if (existsSync(f)) for (const l of (await readFile(f, 'utf8')).split('\n')) { const m = l.match(/^\s*([A-Z_0-9]+)\s*=\s*"?([^"]*)"?\s*$/); if (m && m[2]) env[m[1]] = m[2]; }
}
const v = (k) => process.env[k] ?? env[k] ?? process.env[`NEXT_PUBLIC_${k}`] ?? env[`NEXT_PUBLIC_${k}`];
const firebase = { apiKey: v('FIREBASE_API_KEY'), authDomain: v('FIREBASE_AUTH_DOMAIN'), projectId: v('FIREBASE_PROJECT_ID'), appId: v('FIREBASE_APP_ID'), databaseURL: v('FIREBASE_DATABASE_URL'), emulator: v('FIREBASE_EMULATOR') };
const online = !!(firebase.apiKey && firebase.databaseURL);
const out = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : at('dist');

const face = (fam, file, w, range) => ({ fam, file: at('node_modules/@fontsource', file), w, range });
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122';
const EXT = 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F';
const faces = [
  face('Patrick Hand', 'patrick-hand/files/patrick-hand-latin-400-normal.woff2', 400, LATIN),
  face('Patrick Hand', 'patrick-hand/files/patrick-hand-latin-ext-400-normal.woff2', 400, EXT),
  ...[500, 600, 700, 800].flatMap((w) => [face('Baloo 2', `baloo-2/files/baloo-2-latin-${w}-normal.woff2`, w, LATIN), face('Baloo 2', `baloo-2/files/baloo-2-latin-ext-${w}-normal.woff2`, w, EXT)]),
];
const fontCss = async (url) => (await Promise.all(faces.map(async (f) => `@font-face{font-family:"${f.fam}";font-weight:${f.w};font-display:block;src:url(${await url(f)}) format("woff2");unicode-range:${f.range}}`))).join('\n');

const html = await readFile(at('src/index.html'), 'utf8');
const css = await readFile(at('src/styles.css'), 'utf8');
const define = (o, n) => ({ __ONLINE__: String(o), __NATIVE__: String(n), __FIREBASE__: JSON.stringify(o ? firebase : {}) });

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'fonts'), { recursive: true });
await build({ entryPoints: [at('src/main.js')], bundle: true, splitting: true, format: 'esm', target: 'es2022', minify: true, outdir: path.join(out, 'js'), define: define(online, true), logLevel: 'warning' });
for (const f of faces) await cp(f.file, path.join(out, 'fonts', path.basename(f.file)));
await writeFile(path.join(out, 'styles.css'), `${await fontCss((f) => `fonts/${path.basename(f.file)}`)}\n${css}`);
await cp(at('public'), out, { recursive: true });
await writeFile(path.join(out, 'index.html'), html
  .replace('<!--HEAD-->', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n<link rel="stylesheet" href="styles.css">')
  .replace('<!--SCRIPT-->', '<script type="module" src="js/main.js"></script>'));

const one = await build({ entryPoints: [at('src/main.js')], bundle: true, format: 'iife', target: 'es2022', write: false, define: define(false, false), logLevel: 'warning', external: ['@capacitor/*', '@capacitor-community/*', './online.js'] });
const data = await fontCss(async (f) => `data:font/woff2;base64,${(await readFile(f.file)).toString('base64')}`);
await mkdir(`${out}-tek`, { recursive: true });
await writeFile(path.join(`${out}-tek`, 'index.html'), html
  .replace('<!--HEAD-->', () => `<style>\n${data}\n${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>\n${one.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`));
console.log(`Hazır: ${path.relative(process.cwd(), out)}  (online oda: ${online ? 'açık' : 'kapalı, bkz. .env.example'})`);

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  const port = +process.env.PORT || 5173;
  createServer(async (q, r) => {
    const p = path.join(out, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
    try { if (!p.startsWith(out)) throw 0; const b = await readFile(p); r.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }).listen(port, () => console.log(`http://localhost:${port}`));
}
