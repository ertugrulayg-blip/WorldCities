// Oyunun kuralları. Arayüzden bağımsız, saf fonksiyonlar.

export const MIN_N = 2;
export const MAX_N = 10;

/** Rakamları tekrarsız, n haneli bir sayı mı? (Başta 0 olabilir.) */
export function isValid(num, n) {
  return typeof num === 'string' && num.length === n && /^\d+$/.test(num) && new Set(num).size === n;
}

export function randomNumber(n, rng = Math.random) {
  const d = [...'0123456789'];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d.slice(0, n).join('');
}

/**
 * Tahmini puanla.
 * b: doğru yerdeki rakam sayısı, c: sayıda olan ama yanlış yerdeki rakam sayısı,
 * m: her hane için 2 (doğru yer) / 1 (yanlış yer) / 0 (yok).
 */
export function score(secret, guess) {
  const m = [...guess].map((d, i) => (secret[i] === d ? 2 : secret.includes(d) ? 1 : 0));
  return { b: m.filter((x) => x === 2).length, c: m.filter((x) => x === 1).length, m: m.join('') };
}

export function sayScore({ b, c }, n) {
  if (b === n) return 'Bildin!';
  if (!b && !c) return 'Hiçbiri yok';
  const parts = [];
  if (b) parts.push(`${b} doğru yerde`);
  if (c) parts.push(`${c} yanlış yerde`);
  return parts.join(', ');
}

// ---------------------------------------------------------------- maç

export const jokersFor = (n) => (n <= 2 ? 0 : n <= 6 ? 1 : 2);
/** 6 haneden itibaren sadece sayı vermek çok zorlaşıyor (bkz. scripts/zorluk-olc.mjs). */
export const defaultClue = (n) => (n <= 5 ? 'klasik' : 'renkli');

const player = (name, secret, n) => ({ name, secret, guesses: [], notes: {}, jokers: jokersFor(n), opened: {} });

export function newMatch({ mode, n, clue, names, secrets, first = 0, level = null }) {
  return {
    mode, n, clue: clue ?? defaultClue(n), level, first, turn: first, winner: null, adJoker: false,
    players: [player(names[0], secrets[0], n), player(names[1], secrets[1], n)],
  };
}

export const solved = (p, n) => p.guesses.some((g) => g.b === n);

/**
 * Kazananı bul: 0, 1, 'berabere' ya da null (sürüyor).
 * İki taraf eşit sayıda soru sorar; ilk başlayan bilirse ötekinin bir son hakkı olur.
 */
export function outcome(match) {
  const { players, n, first } = match;
  const a = players[first], b = players[1 - first];
  if (a.guesses.length !== b.guesses.length) return null;
  const sa = solved(a, n), sb = solved(b, n);
  if (sa && sb) return 'berabere';
  if (sa) return first;
  if (sb) return 1 - first;
  return null;
}

/** Sıra, ilk başlayan bildikten sonraki son hak mı? */
export function isLastChance(match) {
  const { players, n, first, turn, winner } = match;
  return winner === null && turn !== first && solved(players[first], n);
}

export function applyGuess(match, guess, result) {
  const me = match.players[match.turn];
  const r = result ?? score(match.players[1 - match.turn].secret, guess);
  me.guesses.push({ g: guess, b: r.b, c: r.c, m: r.m });
  match.winner = outcome(match);
  if (match.winner === null) match.turn = 1 - match.turn;
  return r;
}

/** Oyuncunun yerini kesin bildiği haneler: {hane: rakam} */
export function knownPositions(match, who) {
  const known = { ...match.players[who].opened };
  if (match.clue === 'renkli') {
    for (const g of match.players[who].guesses) [...g.m].forEach((x, i) => { if (x === '2') known[i] = g.g[i]; });
  }
  return known;
}

export function useJoker(match, who, rng = Math.random) {
  const me = match.players[who];
  const known = knownPositions(match, who);
  const open = [...Array(match.n).keys()].filter((i) => !(i in known));
  if (me.jokers <= 0 || open.length === 0) return null;
  const pos = open[Math.floor(rng() * open.length)];
  me.jokers--;
  me.opened[pos] = match.players[1 - who].secret[pos];
  return { pos, digit: me.opened[pos] };
}

/** Klavyedeki rakamların durumu: 'yer' | 'var' | 'yok' | undefined */
export function digitStates(match, who) {
  const p = match.players[who];
  const out = {};
  const rank = { yok: 1, var: 2, yer: 3 };
  const put = (d, s) => { if (!out[d] || rank[s] > rank[out[d]]) out[d] = s; };
  for (const g of p.guesses) {
    [...g.g].forEach((d, i) => {
      if (match.clue === 'renkli') put(d, ['yok', 'var', 'yer'][+g.m[i]]);
      else if (g.b + g.c === 0) put(d, 'yok');
      else if (g.b + g.c === match.n) put(d, 'var');
    });
  }
  for (const d of Object.values(p.opened)) put(d, 'yer');
  // Elle konan notlar yalnızca oyunun kendi bilmediği rakamlarda geçerli.
  for (const [d, s] of Object.entries(p.notes)) if (!out[d]) out[d] = s;
  return out;
}
