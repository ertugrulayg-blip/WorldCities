// Her hane sayısı ve ipucu tarzı için ortalama (ve parantezde ortanca) kaç soruda bilindiğini ölçer.
// Çalıştır: npm run olc [-- oyunSayısı]
import { randomNumber, score } from '../src/core.js';
import { aiGuess, LEVELS } from '../src/ai.js';
const N = +process.argv[2] || 60;
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
console.log('hane  ipucu    ' + Object.values(LEVELS).map((l) => l.name.padEnd(16)).join('') + 'en uzun düşünme');
for (let n = 2; n <= 10; n++) for (const clue of ['klasik', 'renkli']) {
  let worst = 0;
  const cols = Object.values(LEVELS).map(({ hafiza }) => {
    const res = [];
    for (let i = 0; i < N; i++) {
      const s = randomNumber(n), h = [];
      while (h.length < 200) {
        const t = performance.now();
        const g = aiGuess(n, h, clue, hafiza);
        worst = Math.max(worst, performance.now() - t);
        const r = score(s, g); h.push({ g, ...r });
        if (r.b === n) break;
      }
      res.push(h.length);
    }
    return `${(res.reduce((a, b) => a + b) / N).toFixed(1)} (${med(res)})`.padEnd(16);
  });
  console.log(String(n).padEnd(6) + clue.padEnd(9) + cols.join('') + worst.toFixed(0) + ' ms');
}
