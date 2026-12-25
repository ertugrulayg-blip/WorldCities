// Bilgisayar rakip: elindeki ipuçlarına uyan bir sayı arar. Rakibin sayısına hiç bakmaz.
import { randomNumber } from './core.js';

/** "hafiza": her ipucunu o elde hatırlama olasılığı. Düşükse unutup boşa soru sorar. */
export const LEVELS = {
  cirak: { name: 'Çırak', hafiza: 0.45 },
  kalfa: { name: 'Kalfa', hafiza: 0.8 },
  usta: { name: 'Usta', hafiza: 1 },
};

const shuffled = (a, rng) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Verilen ipuçlarının hepsine uyan rastgele bir sayı (yoksa null). */
export function findConsistent(n, history, clue, rng = Math.random, maxNodes = 400000) {
  const K = history.length;
  const G = history.map((h) => [...h.g].map(Number));
  const IN = G.map((g) => { const s = new Uint8Array(10); g.forEach((d) => (s[d] = 1)); return s; });
  const need = history.map((h) => h.b + h.c);
  // Renkli ipucunda her hanenin alabileceği rakamlar doğrudan belli olur.
  const allow = Array.from({ length: n }, () => new Uint8Array(10).fill(1));
  if (clue === 'renkli') {
    history.forEach((h, k) => [...h.m].forEach((x, i) => {
      const d = G[k][i];
      if (x === '2') for (let e = 0; e < 10; e++) allow[i][e] &= e === d ? 1 : 0;
      else if (x === '1') allow[i][d] = 0;
      else for (let p = 0; p < n; p++) allow[p][d] = 0;
    }));
  }
  const order = shuffled([...Array(n).keys()], rng);
  if (clue === 'renkli') order.sort((a, b) => allow[a].reduce((s, x) => s + x) - allow[b].reduce((s, x) => s + x));
  const digits = order.map(() => shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rng));
  const bulls = new Int8Array(K), hits = new Int8Array(K), used = new Uint8Array(10), out = Array(n);
  let nodes = 0;
  const dfs = (t) => {
    if (t === n) return true;
    if (++nodes > maxNodes) return false;
    const pos = order[t], left = n - t - 1;
    for (const d of digits[t]) {
      if (used[d] || !allow[pos][d]) continue;
      let ok = true;
      for (let k = 0; k < K; k++) {
        if (G[k][pos] === d) bulls[k]++;
        if (IN[k][d]) hits[k]++;
        if (bulls[k] > history[k].b || bulls[k] + left < history[k].b || hits[k] > need[k] || hits[k] + left < need[k]) ok = false;
      }
      if (ok) {
        used[d] = 1; out[pos] = d;
        if (dfs(t + 1)) return true;
        used[d] = 0;
      }
      for (let k = 0; k < K; k++) {
        if (G[k][pos] === d) bulls[k]--;
        if (IN[k][d]) hits[k]--;
      }
    }
    return false;
  };
  return dfs(0) ? out.join('') : null;
}

export function aiGuess(n, history, clue, hafiza, rng = Math.random) {
  const asked = new Set(history.map((h) => h.g));
  for (let i = 0; i < 6; i++) {
    const g = findConsistent(n, history.filter(() => rng() < hafiza), clue, rng, 8000);
    if (g && !asked.has(g)) return g;
  }
  const g = findConsistent(n, history, clue, rng);
  if (g) return g;
  let r; do r = randomNumber(n, rng); while (asked.has(r));
  return r;
}
