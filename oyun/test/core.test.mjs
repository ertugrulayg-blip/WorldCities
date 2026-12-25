import test from 'node:test';
import assert from 'node:assert/strict';
import { score, sayScore, isValid, randomNumber, newMatch, applyGuess, isLastChance, digitStates, useJoker, knownPositions, DEFAULT_CLUE } from '../src/core.js';
import { aiGuess, findConsistent } from '../src/ai.js';
import { fullAdDue } from '../src/ads.js';

const match = (o = {}) => newMatch({ mode: 'ai', n: 4, clue: 'klasik', names: ['A', 'B'], secrets: ['1234', '5678'], ...o });

test('5678 için 5790: 1 doğru yerde, 1 yanlış yerde', () => {
  const r = score('5678', '5790');
  assert.deepEqual(r, { b: 1, c: 1, m: '2100' });
  assert.equal(sayScore(r, 4), '1 doğru yerde, 1 yanlış yerde');
  assert.equal(sayScore(score('5678', '1234'), 4), 'Hiçbiri yok');
});
test('sayı kuralları', () => {
  assert.ok(isValid('0123', 4)); assert.ok(!isValid('1123', 4)); assert.ok(!isValid('123', 4)); assert.ok(!isValid('12a4', 4));
  for (let n = 2; n <= 10; n++) assert.ok(isValid(randomNumber(n), n));
});
test('ilk başlayan bilirse ötekinin son hakkı var', () => {
  let m = match(); applyGuess(m, '5678');
  assert.equal(m.winner, null); assert.ok(isLastChance(m)); applyGuess(m, '9876'); assert.equal(m.winner, 0);
  m = match(); applyGuess(m, '5678'); applyGuess(m, '1234'); assert.equal(m.winner, 'berabere');
  m = match(); applyGuess(m, '5670'); applyGuess(m, '1234'); assert.equal(m.winner, 1);
  m = match({ first: 1 }); assert.equal(m.turn, 1); applyGuess(m, '1234'); assert.ok(isLastChance(m)); applyGuess(m, '0123'); assert.equal(m.winner, 1);
});
test('klavye: klasikte oyun hiçbir rakamı kendiliğinden işaretlemez', () => {
  const m = match(); applyGuess(m, '1234'); applyGuess(m, '9876'); applyGuess(m, '5790');
  const s = digitStates(m, 0);
  assert.deepEqual(s, {});
  m.players[0].notes = { 5: 'var', 1: 'var' };
  assert.deepEqual(digitStates(m, 0), { 5: 'var', 1: 'var' });
  const r = match({ clue: 'renkli' }); applyGuess(r, '5790');
  assert.deepEqual(digitStates(r, 0), { 5: 'yer', 7: 'var', 9: 'yok', 0: 'yok' });
});
test('joker bilinmeyen bir yeri doğru açar ve biter', () => {
  const m = match({ clue: 'renkli' }); applyGuess(m, '5790');
  const j = useJoker(m, 0);
  assert.notEqual(j.pos, 0); assert.equal('5678'[j.pos], j.digit);
  assert.equal(knownPositions(m, 0)[j.pos], j.digit); assert.equal(useJoker(m, 0), null);
});
test('bilgisayar her uzunlukta, iki ipucuyla da sonuca varır; tahmini ipuçlarına uyar', () => {
  for (let n = 2; n <= 10; n++) for (const clue of ['klasik', 'renkli']) for (let k = 0; k < 4; k++) {
    const s = randomNumber(n), h = [];
    while (true) {
      const g = aiGuess(n, h, clue, 1);
      assert.ok(isValid(g, n));
      for (const x of h) { const r = score(g, x.g); assert.equal(r.b, x.b); assert.equal(r.c, x.c); if (clue === 'renkli') assert.equal(r.m, x.m); }
      const r = score(s, g); h.push({ g, ...r });
      if (r.b === n) break;
      assert.ok(h.length < 40);
    }
  }
});
test('çelişkili ipucunda null döner', () => assert.equal(findConsistent(2, [{ g: '12', b: 2, c: 0, m: '22' }, { g: '34', b: 2, c: 0, m: '22' }], 'klasik'), null));
test('varsayılan her uzunlukta klasik', () => { assert.equal(DEFAULT_CLUE, 'klasik'); for (let n = 2; n <= 10; n++) assert.equal(newMatch({ mode: 'ai', n, names: ['A', 'B'], secrets: [randomNumber(n), randomNumber(n)] }).clue, 'klasik'); });
test('tam ekran reklam sıklığı', () => {
  const c = { graceMatches: 3, everyMatches: 3, minGapMs: 180000 };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => fullAdDue(p, 0, 1e9, c)), [false, false, false, false, false, true, false, false, true]);
  assert.equal(fullAdDue(9, 1e9 - 1000, 1e9, c), false);
});
