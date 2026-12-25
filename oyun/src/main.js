/* global __ONLINE__ */
import {
  MIN_N, MAX_N, isValid, randomNumber, score, sayScore, newMatch, applyGuess, isLastChance, solved,
  DEFAULT_CLUE, jokersFor, useJoker, digitStates, knownPositions,
} from './core.js';
import { LEVELS, aiGuess } from './ai.js';
import { store, save } from './store.js';
import { feel } from './feel.js';
import { icon, scene, foldSvg } from './art.js';
import { initAds, canReward, showReward, maybeFullAd, banner, hasPrivacyOptions, privacyOptions } from './ads.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), sheet = $('#sheet');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const CLUES = { klasik: 'Klasik', renkli: 'Kolay' };
// Basamak çıktıkça rakip ipuçlarını daha az unutur. Klasikte uzun sayı zaten zor, artış yavaş.
const LADDER_MEMORY = (n, clue) => 0.35 + (n - 2) * (clue === 'renkli' ? 0.06 : 0.02);
const ladderClue = () => (store.easyLadder ? 'renkli' : DEFAULT_CLUE);
const COLORS = ['#2340c7', '#d62f2b'];

let screen = 'home';
let M = null;                       // süren maç
let D = null;                       // yazılan sayı: {n, slots, cur, notes}
let G = null;                       // maç ekranı: {view, phase, status, timer, fresh}
let P = null;                       // maç hazırlığı: {cfg, secrets, who}
let R = null;                       // online oda: {room, st, recorded}
let setup = null, last = null;

// ------------------------------------------------------------ yardımcılar
const bar = (title, act = 'home', right = '') =>
  `<header class="bar"><button data-a="${act}" aria-label="Geri">${icon('back')}</button><h1>${title}</h1>${right || '<span style="width:44px"></span>'}</header>`;
const helpBtn = `<button data-a="help" aria-label="Nasıl oynanır">${icon('help')}</button>`;
const lots = (n) => (n > 6 ? 'lots' : '');
const digits = (num, m) => `<span class="ds ${lots(num.length)}">${[...num].map((d, i) => `<span style="--d:${i}" class="${m ? 'm' + m[i] : ''}">${d}</span>`).join('')}</span>`;
const guessRow = (g, i, clue, fresh) => `<div class="row ${fresh ? 'new' : ''}"><i>${i + 1}</i>${digits(g.g, clue === 'renkli' ? g.m : '')}
  <span class="mk b ${g.b ? '' : 'z'}" aria-label="${g.b} doğru yerde">${g.b}</span><span class="mk c ${g.c ? '' : 'z'}" aria-label="${g.c} yanlış yerde">${g.c}</span></div>`;
const tableHead = '<div class="head"><span></span><span>Sorulan sayı</span><span>doğru yerde</span><span>yanlış yerde</span></div>';
const seg = (name, opts, cur, label) => `<div class="seg" role="radiogroup" aria-label="${label}">${opts.map(([v, t]) => `<button role="radio" aria-checked="${v === cur}" data-a="${name}" data-v="${v}">${t}</button>`).join('')}</div>`;

function show(name, html) {
  screen = name;
  app.innerHTML = html;
  banner(name === 'result');
}
function openSheet(html) {
  sheet.className = '';
  sheet.innerHTML = `<div class="dlg">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const shake = (el) => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

// ------------------------------------------------------------ ana ekran
function home() {
  stopTimer();
  const rung = Math.min(store.ladder, MAX_N);
  const cont = store.match ? `<button class="btn w" data-a="resume"><span>Yarım kalan maç</span><small>${store.match.n} rakam</small></button>` : '';
  const room = store.room && __ONLINE__ ? `<button class="btn w" data-a="rejoin"><span>Odaya dön</span><small>${esc(store.room.code)}</small></button>` : '';
  show('home', `<main class="screen home"><button class="gear" data-a="settings" aria-label="Ayarlar">${icon('gear')}</button>
    <div class="art">${scene()}</div>
    <h1>Kapalı Kâğıt</h1><p class="tag">Sayını yaz, kâğıdını kapat. Rakibin seninkini bulmadan sen onunkini bul.</p>
    <nav>${cont}${room}
      <button class="btn y w" data-a="ladder"><span>Merdiven</span><small>${store.ladder > MAX_N ? 'Tamamlandı' : `${rung} rakamdasın`}</small></button>
      <button class="btn" data-a="setup" data-v="ai">Bilgisayara karşı</button>
      <button class="btn" data-a="setup" data-v="two">Aynı telefonda iki kişi</button>
      <button class="btn" data-a="online">Online oda</button>
      <button class="btn" data-a="help">Nasıl oynanır?</button>
    </nav></main>`);
}

// ------------------------------------------------------------ merdiven
function ladder() {
  const steps = [];
  for (let n = MAX_N; n >= MIN_N; n--) {
    const st = n < store.ladder ? 'done' : n === store.ladder ? 'now' : '';
    const best = store.best[n + ladderClue()[0]];
    const sub = st === 'done' ? (best ? `En iyi: ${best} soru` : 'Geçildi') : st === 'now' ? 'Sıradaki' : 'Kilitli';
    steps.push(`<li><button class="step ${st}" style="--k:${n - 2}" data-a="climb" data-v="${n}" ${n > store.ladder ? 'disabled' : ''}><b>${n}</b><span>${n} rakam<small>${sub}</small></span></button></li>`);
  }
  show('ladder', `<main class="screen grid">${bar('Merdiven', 'home', helpBtn)}
    <div class="ladder"><ol>${steps.join('')}</ol></div>
    <div class="desk"><p class="note">${store.ladder > MAX_N ? 'Merdivenin tepesindesin. İstediğin basamağı yeniden oynayabilirsin.' : 'Kazandıkça bir rakam eklenir, rakip de daha dikkatli oynar.'}</p>
    <button class="toggle" role="switch" aria-checked="${!!store.easyLadder}" data-a="easyladder">Kolay mod: tutan rakamlar renkli</button>
    <button class="btn y" data-a="climb" data-v="${Math.min(store.ladder, MAX_N)}">${Math.min(store.ladder, MAX_N)} rakamla oyna</button></div></main>`);
  $('.step.now')?.scrollIntoView({ block: 'center' });
}

// ------------------------------------------------------------ maç ayarları
const NOTE_N = (n) => n <= 2 ? 'Isınma turu. Birkaç soruda biter.' : n <= 5 ? 'Klasik oyun. Mantık ve biraz şans.' : n <= 7 ? 'Zor. Not almadan olmaz.' : n < 10 ? 'Çok zor. Uzun bir maç olur.' : 'On rakamın hepsi sayıda var, bütün mesele sıraları.';
const clueEg = (clue) => `<div class="eg"><span>Gizli sayı 5678, soru:</span>${digits('5790', clue === 'renkli' ? score('5678', '5790').m : '')}<b>1 doğru yerde, 1 yanlış yerde</b></div>
  <p>${clue === 'renkli' ? 'Kolay mod: hangi rakamın tuttuğu renkle gösterilir.' : 'Sadece kaç tane tuttuğu söylenir. Hangileri olduğunu sora sora sen bulursun.'}</p>`;
const commonFields = () => `<section class="field"><h2>Kaç rakam?</h2><div class="nums" role="radiogroup" aria-label="Kaç rakam">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button role="radio" aria-checked="${n === setup.n}" data-a="n" data-v="${n}">${n}</button>`).join('')}</div><p>${NOTE_N(setup.n)}</p></section>
  <section class="field"><h2>Cevap nasıl verilsin?</h2>${seg('clue', Object.entries(CLUES), setup.clue ?? DEFAULT_CLUE, 'Cevap nasıl verilsin')}${clueEg(setup.clue ?? DEFAULT_CLUE)}</section>`;

function setupScreen(kind) {
  setup = { ...store.setup, ...(setup ?? {}), kind };
  const names = kind === 'two' ? `<section class="field"><h2>Oyuncular</h2>${[0, 1].map((i) => `<input type="text" id="ad${i}" maxlength="16" autocomplete="off" aria-label="${i + 1}. oyuncunun adı" placeholder="${i + 1}. oyuncunun adı" value="${esc(store.names[i])}">`).join('')}</section>` : '';
  const level = kind === 'ai' ? `<section class="field"><h2>Rakip</h2>${seg('level', Object.entries(LEVELS).map(([k, l]) => [k, l.name]), setup.level, 'Rakip')}<p>${{ cirak: 'Dalgındır, ipuçlarını sık sık unutur.', kalfa: 'Dikkatli oynar, arada bir şey kaçırır.', usta: 'Hiçbir ipucunu unutmaz.' }[setup.level]}</p></section>` : '';
  show('setup', `<main class="screen grid">${bar(kind === 'ai' ? 'Bilgisayara karşı' : 'Aynı telefonda iki kişi', 'home', helpBtn)}
    <div class="form">${names}${commonFields()}${level}</div><div class="desk"><button class="btn y" data-a="start">Başla</button></div></main>`);
}
function keepNames() {
  if ($('#ad0')) save({ names: [0, 1].map((i) => $(`#ad${i}`).value.trim()) });
  if ($('#myname')) save({ myName: $('#myname').value.trim() });
}
function changeSetup(patch) {
  keepNames();
  const y = $('.form')?.scrollTop ?? 0, code = $('#code')?.value;
  Object.assign(setup, patch);
  save({ setup: { n: setup.n, clue: setup.clue, level: setup.level } });
  feel.key();
  if (screen === 'online') onlineScreen(); else setupScreen(setup.kind);
  $('.form').scrollTop = y;
  if (code && $('#code')) $('#code').value = code;
}

// ------------------------------------------------------------ gizli sayıyı yazma
function prepare(cfg) {
  P = { cfg, secrets: [null, null], who: 0 };
  save({ match: null });
  if (cfg.mode === 'two') cover(0, 'Gizli sayını yaz. Öteki oyuncu bakmasın!', 'Hazırım', () => secretScreen(0));
  else secretScreen(0);
}
const newDraft = (n) => ({ n, slots: Array(n).fill(null), cur: 0, notes: false });

function secretScreen(who) {
  const { cfg } = P;
  P.who = who;
  D = newDraft(cfg.n);
  show('secret', `<main class="screen grid p${cfg.mode === 'two' ? who : 0}">${bar(cfg.mode === 'two' ? esc(cfg.names[who]) : `${cfg.n} rakam`, 'quit', helpBtn)}
    <div class="secret"><h2>Gizli sayını yaz</h2><div class="slots ${lots(cfg.n)}"></div><p class="note">${cfg.n} farklı rakam. Sıfırla da başlayabilir.</p>
    <button class="btn plain" data-a="random">${icon('dice')} Benim yerime seç</button></div>
    <div class="desk"></div></main>`);
  drawSecret();
}
function drawSecret() {
  $('.secret .slots').innerHTML = slotsHtml();
  keepFocus(() => { $('.desk').innerHTML = `${keysHtml({})}<div class="acts"><button class="btn" data-a="del" data-f="del" aria-label="Sil">${icon('del')}</button><button class="btn m go" data-a="closepaper" data-f="go" ${D.slots.includes(null) ? 'disabled' : ''}>Kâğıdı kapat</button></div>`; });
}
function secretDone() {
  const num = D.slots.join('');
  if (!isValid(num, D.n)) return;
  feel.fold();
  const { cfg, who } = P;
  if (cfg.mode === 'online') { P = null; R.room.ready(num).catch(onlineError); return; }
  P.secrets[who] = num;
  if (cfg.mode === 'two' && who === 0) return cover(1, 'Gizli sayını yaz. Öteki oyuncu bakmasın!', 'Hazırım', () => secretScreen(1));
  if (cfg.mode !== 'two') P.secrets[1] = randomNumber(cfg.n);
  M = newMatch({ ...cfg, secrets: P.secrets });
  P = null;
  save({ match: M });
  if (M.mode === 'two') cover(M.first, 'Kâğıtlar kapandı. İlk soruyu sen soruyorsun.', 'Sorumu yazayım', () => gameScreen());
  else gameScreen();
}

// ------------------------------------------------------------ telefonu ver
let coverNext = null;
function cover(who, text, btn, next) {
  coverNext = next;
  const name = (P?.cfg.names ?? M.players.map((p) => p.name))[who];
  show('cover', `<main class="screen cover p${who}">${foldSvg(COLORS[who])}<h2>Sıra: ${esc(name)}</h2><p>${text}</p>
    <button class="btn y" data-a="covernext">${btn}</button><button class="btn plain" style="color:#fff" data-a="quit">Maçtan çık</button></main>`);
}

// ------------------------------------------------------------ ortak klavye
const slotsHtml = (ghosts = {}) => D.slots.map((d, i) => {
  const ghost = d === null && ghosts[i] !== undefined;
  return `<button class="slot ${D.cur === i ? 'cur' : ''} ${ghost ? 'ghost' : ''}" data-a="slot" data-v="${i}" data-f="s${i}" aria-label="${i + 1}. hane: ${d ?? (ghost ? `burası ${ghosts[i]}` : 'boş')}">${d ?? (ghost ? ghosts[i] : '')}</button>`;
}).join('');
const STATE_TR = { yok: 'yok', var: 'var', yer: 'yeri belli' };
const keysHtml = (st, off) => `<div class="keys">${[...'1234567890'].map((d) => `<button class="key ${st[d] ?? ''} ${D.slots.includes(d) ? 'used' : ''}" data-a="key" data-v="${d}" data-f="k${d}" ${off ? 'disabled' : ''} aria-label="${d}${st[d] ? ', ' + STATE_TR[st[d]] : ''}">${d}</button>`).join('')}</div>`;
function keepFocus(draw) {
  const f = document.activeElement?.dataset?.f;
  draw();
  if (f) $(`[data-f="${f}"]`)?.focus({ preventScroll: true });
}
const redraw = () => (screen === 'secret' ? drawSecret() : drawDesk());

function typeDigit(d) {
  if (screen === 'game' && D.notes) return toggleNote(d);
  if (screen === 'game' && G.phase !== 'ask') return;
  const at = D.slots.indexOf(d);
  if (at >= 0) { D.slots[at] = null; D.cur = at; feel.key(); return redraw(); }
  if (D.cur === null) { feel.no(); return shake($('.slots')); }
  D.slots[D.cur] = d;
  const next = D.slots.indexOf(null, D.cur);
  D.cur = next >= 0 ? next : D.slots.includes(null) ? D.slots.indexOf(null) : null;
  feel.key();
  redraw();
}
function backspace() {
  let i = D.cur;
  if (i === null) i = D.n - 1;
  else if (D.slots[i] === null) { while (i >= 0 && D.slots[i] === null) i--; }
  if (i < 0) return;
  D.slots[i] = null; D.cur = i; feel.key(); redraw();
}
function tapSlot(i) {
  const known = screen === 'game' ? knownPositions(M, G.view)[i] : undefined;
  if (D.slots[i] === null && known !== undefined && !D.slots.includes(known)) { D.cur = i; return typeDigit(known); }
  D.cur = i; feel.key(); redraw();
}

// ------------------------------------------------------------ maç ekranı
function stopTimer() { if (G) clearTimeout(G.timer); }
function gameScreen(view = M.mode === 'two' ? M.turn : 0) {
  stopTimer();
  G = { view, phase: 'ask', status: '', fresh: false };
  D = newDraft(M.n);
  const title = M.mode === 'ladder' ? `Merdiven: ${M.n} rakam${M.clue === 'renkli' ? ', kolay' : ''}` : `${M.n} rakam, ${CLUES[M.clue].toLocaleLowerCase('tr')}`;
  show('game', `<main class="screen p${M.mode === 'two' ? view : 0} ${lots(M.n)}">${bar(title, 'quit', helpBtn)}
    <div class="strip"></div><div class="pad grid" tabindex="-1"></div><div class="desk"></div></main>`);
  drawStrip(); drawPad();
  if (isLastChance(M)) G.status = 'Rakibin sayını bildi. Son hakkın!';
  else if (!M.players[view].guesses.length) G.status = 'İlk sorunu yaz';
  if (M.mode !== 'two' && M.mode !== 'online' && M.turn === 1) aiTurn();
  drawDesk();
  if (!store.seenHelp) { save({ seenHelp: true }); help(); }
}
function drawStrip(fresh) {
  const me = M.players[G.view], op = M.players[1 - G.view], q = op.guesses.at(-1);
  const hide = M.mode === 'two' && !G.peek;
  const off = M.mode === 'online' && R?.st && !R.st.oppOnline ? ' (bağlantısı koptu)' : '';
  $('.strip').innerHTML = `<button class="card mine" data-a="peek" ${M.mode === 'two' ? '' : 'disabled'}>${hide ? 'Sayın (dokun, gör)' : 'Senin sayın'}<span class="num">${hide ? '•'.repeat(M.n) : esc(me.secret ?? '')}</span></button>
    <button class="card theirs ${fresh ? 'new' : ''}" data-a="opphist" ${q ? '' : 'disabled'}><span>${esc(op.name)}${off}${q ? ` sordu:<span class="num" style="display:block">${q.g}</span>${sayScore(q, M.n).replace('Bildin!', 'Sayını bildi!')}` : '<br>henüz soru sormadı'}</span>${q ? icon('list') : ''}</button>`;
}
function drawPad(fresh) {
  const gs = M.players[G.view].guesses, pad = $('.pad');
  pad.innerHTML = gs.length ? tableHead + gs.map((g, i) => guessRow(g, i, M.clue, fresh && i === gs.length - 1)).join('')
    : `<p class="empty">${esc(M.players[1 - G.view].name)} kâğıdını kapattı.<br>Sayısı ne olabilir?</p>`;
  pad.scrollTop = pad.scrollHeight;
}
function drawDesk() {
  if (screen !== 'game') return;
  const me = M.players[G.view], known = knownPositions(M, G.view);
  const jokers = M.mode !== 'online' && jokersFor(M.n) > 0;
  const canAd = jokers && M.mode !== 'two' && me.jokers === 0 && !M.adJoker && canReward();
  const wait = G.phase === 'think' || G.phase === 'wait';
  const status = `<p class="status" role="status">${G.status}${wait ? '<span class="wait"><b></b><b></b><b></b></span>' : ''}</p>`;
  const html = G.phase === 'handoff'
    ? `${status}<button class="btn m" data-a="handoff" data-f="go">Kâğıdı kapat, telefonu ver</button>`
    : `${status}<div class="slots ${lots(M.n)}">${slotsHtml(known)}</div>${keysHtml(digitStates(M, G.view))}
      <div class="acts"><button class="btn ${D.notes ? 'on' : ''}" data-a="notes" data-f="notes" aria-pressed="${D.notes}">${icon('pen')}Not</button>
      <button class="btn" data-a="del" data-f="del" aria-label="Sil">${icon('del')}</button>
      ${jokers ? `<button class="btn" data-a="joker" data-f="joker" ${G.phase === 'ask' && (me.jokers || canAd) ? '' : 'disabled'} aria-label="${canAd ? 'Reklam izle, joker kazan' : `Joker: bir rakamı aç, ${me.jokers} hakkın var`}">${icon(canAd ? 'play' : 'bulb')}<span class="badge">${canAd ? '+1' : me.jokers}</span></button>` : ''}
      <button class="btn m go" data-a="ask" data-f="go" ${G.phase === 'ask' && !D.slots.includes(null) ? '' : 'disabled'}>Sor</button></div>`;
  keepFocus(() => { $('.desk').innerHTML = html; });
}
function toggleNote(d) {
  const auto = digitStates({ ...M, players: M.players.map((p) => ({ ...p, notes: {} })) }, G.view);
  if (auto[d]) { feel.no(); G.status = `${d} zaten belli: ${STATE_TR[auto[d]]}`; return drawDesk(); }
  const notes = M.players[G.view].notes, next = { undefined: 'yok', yok: 'var', var: undefined }[notes[d]];
  if (next) notes[d] = next; else delete notes[d];
  if (M.mode === 'online') R.notes = notes; else save({ match: M });
  feel.key(); drawDesk();
}

function ask() {
  if (screen !== 'game' || G.phase !== 'ask') return;
  const g = D.slots.join('');
  if (!isValid(g, M.n)) { feel.no(); return shake($('.slots')); }
  if (M.players[G.view].guesses.some((x) => x.g === g)) { feel.no(); G.status = 'Bunu zaten sordun'; drawDesk(); return shake($('.slots')); }
  feel.write();
  if (M.mode === 'online') {
    D = { ...newDraft(M.n), notes: false };
    G.phase = 'wait'; G.status = `${esc(M.players[1].name)} bakıyor`;
    drawDesk();
    return R.room.ask(g).catch(onlineError);
  }
  const r = applyGuess(M, g);
  save({ match: M });
  feel.result(r.b, r.c);
  D = newDraft(M.n);
  G.status = sayScore(r, M.n);
  drawPad(true);
  if (M.winner !== null) { G.phase = 'done'; G.timer = setTimeout(finish, 1300); } else if (M.mode === 'two') {
    if (r.b === M.n) G.status = 'Bildin! Rakibinin bir son hakkı var.';
    G.phase = 'handoff';
  } else {
    if (r.b === M.n) G.status = 'Bildin! Rakibinin bir son hakkı var.';
    aiTurn();
  }
  drawDesk();
}
function aiTurn() {
  G.phase = 'think';
  G.timer = setTimeout(() => {
    const mem = M.mode === 'ladder' ? LADDER_MEMORY(M.n, M.clue) : LEVELS[M.level].hafiza;
    applyGuess(M, aiGuess(M.n, M.players[1].guesses, M.clue, mem));
    save({ match: M });
    feel.write();
    drawStrip(true);
    if (M.winner !== null) { G.phase = 'done'; G.status = ''; G.timer = setTimeout(finish, 1500); } else {
      G.phase = 'ask';
      if (isLastChance(M)) G.status = 'Rakibin sayını bildi. Son hakkın!';
      else if (!M.players[0].guesses.length) G.status = 'Sıra sende';
    }
    drawDesk();
  }, 1100 + Math.random() * 700);
}
async function joker() {
  const me = M.players[G.view];
  if (me.jokers > 0) {
    const j = useJoker(M, G.view);
    if (!j) { G.status = 'Bütün yerler zaten belli'; return drawDesk(); }
    save({ match: M });
    feel.joker();
    G.status = `${j.pos + 1}. rakam ${j.digit}`;
    return drawDesk();
  }
  if (M.adJoker || !canReward()) return;
  const match = M;
  if (await showReward()) { match.adJoker = true; match.players[0].jokers++; if (M === match && screen === 'game') { save({ match: M }); G.status = 'Joker kazandın'; } }
  drawDesk();
}

// ------------------------------------------------------------ sonuç
function record(match) {
  const w = match.winner, mine = match.players[0], patch = { played: store.played + 1 };
  if (match.mode !== 'two') {
    if (w === 0) patch.wins = store.wins + 1; else if (w === 1) patch.losses = store.losses + 1; else patch.draws = store.draws + 1;
    if (solved(mine, match.n) && !Object.keys(mine.opened).length) {
      const k = match.n + match.clue[0];
      if (!store.best[k] || mine.guesses.length < store.best[k]) patch.best = { ...store.best, [k]: mine.guesses.length };
    }
    if (match.mode === 'ladder' && w !== 1 && match.n === store.ladder) patch.ladder = store.ladder + 1;
  }
  save(patch);
}
function finish() {
  record(M);
  if (M.mode !== 'online') save({ match: null });
  last = M;
  if (M.mode === 'two' || M.winner !== 1) feel.win(); else feel.lose();
  resultScreen();
}
function resultScreen() {
  const { winner: w, mode, n } = last, [a, b] = last.players, two = mode === 'two', on = mode === 'online';
  const tries = (p) => p.guesses.length;
  const title = w === 'berabere' ? 'Berabere!' : two ? `${esc(last.players[w].name)} kazandı!` : w === 0 ? 'Bildin!' : 'Kaptırdın!';
  let text = w === 'berabere' ? `İkiniz de ${tries(a)}. soruda bildiniz.` : two ? `${tries(last.players[w])} soruda buldu.`
    : w === 0 ? `Sayıyı ${tries(a)} soruda buldun.` : `${esc(b.name)} sayını ${tries(b)} soruda buldu.`;
  if (mode === 'ladder' && w !== 1) text += n === MAX_N ? ' Merdivenin tepesine çıktın!' : ` ${n + 1} rakam seni bekliyor.`;
  if (on && R?.st) {
    if (R.st.honest === false) text = 'Rakibinin verdiği cevaplar yazdığı sayıyla uyuşmuyor. Bu maç şaibeli!';
    if (R.st.oppWantsRematch) text += `<br><b>${esc(b.name)} rövanş istiyor.</b>`;
  }
  const paper = (p, label) => (p.secret ? `<div class="open"><small>${label}</small><b style="color:${COLORS[p === a ? 0 : 1]}">${esc(p.secret)}</b></div>` : '');
  const again = mode === 'ladder' ? (w === 1 ? 'Tekrar dene' : n < MAX_N ? `${n + 1} rakama çık` : 'Bir daha oyna') : 'Rövanş';
  const bg = w === 'berabere' ? '#141a33' : COLORS[w];
  show('result', `<main class="screen result ${lots(n)}" style="--w:${bg}"><div class="top"><h2>${title}</h2><p>${text}</p>
      ${two ? paper(a, esc(a.name)) + paper(b, esc(b.name)) : paper(b, `${esc(b.name)} bunu yazmıştı`)}</div>
    <div class="foot"><button class="btn y" data-a="again">${again}</button><button class="btn" data-a="review">Soruları gör</button><button class="btn plain" data-a="${on ? 'leaveroom' : 'homead'}">${on ? 'Odadan çık' : 'Ana ekran'}</button></div></main>`);
}
async function again() {
  await maybeFullAd();
  if (last.mode === 'online') return R.room.nextRound();
  const first = 1 - last.first;
  if (last.mode === 'ladder') return climb(last.winner === 1 ? last.n : Math.min(last.n + 1, MAX_N), first);
  prepare({ mode: last.mode, n: last.n, clue: last.clue, level: last.level, first, names: last.players.map((p) => p.name) });
}
const climb = (n, first = 0) => prepare({ mode: 'ladder', n, clue: ladderClue(), first, names: ['Sen', 'Bilgisayar'] });

// ------------------------------------------------------------ pencereler
function help() {
  openSheet(`<h2 id="sheet-title">Nasıl oynanır?</h2>
    <p>İki taraf da rakamları birbirinden farklı gizli bir sayı yazar. Sırayla birbirinize sayı sorarsınız, karşı taraf kaç rakamın tuttuğunu söyler.</p>
    <div class="example"><div class="duo"><span>Rakibin sayısı<b style="color:var(--red)">5678</b></span><span>Senin sorun<b style="color:var(--blue)">5790</b></span></div><p><b>1 doğru yerde, 1 yanlış yerde</b></p></div>
    <p>Neden? 5 sayıda var ve yeri doğru. 7 de var ama başka bir yerde. 9 ve 0 hiç yok.</p>
    <p>Ama sana yalnızca “1 doğru yerde, 1 yanlış yerde” denir. <b>Hangileri olduğunu ve yerlerini sora sora kendin bulursun.</b></p>
    <p>Zor gelirse <b>Kolay</b> modu seç: tutan rakamlar yeşil ve sarı görünür.</p>
    <p><b>Not</b> düğmesine bas, sonra klavyede rakamlara dokunarak “yok” ya da “var” diye işaretle. <b>Joker</b> rakibin bir rakamını yeriyle açar.</p>
    <p>Herkes eşit sayıda soru sorar: ilk başlayan bilirse ötekinin bir son hakkı olur.</p>
    <button class="btn y" data-a="close">Anladım</button>`);
}
function settings() {
  openSheet(`<h2 id="sheet-title">Ayarlar</h2>
    <div class="stats"><div><b>${store.wins}</b>galibiyet</div><div><b>${store.draws}</b>beraberlik</div><div><b>${store.losses}</b>yenilgi</div><div><b>${store.played}</b>maç</div></div>
    <div><button class="toggle" role="switch" aria-checked="${store.sound}" data-a="toggle" data-v="sound">Ses</button>
    <button class="toggle" role="switch" aria-checked="${store.haptic}" data-a="toggle" data-v="haptic">Titreşim</button></div>
    ${hasPrivacyOptions() ? '<button class="btn" data-a="privacy">Reklam izinleri</button>' : ''}
    <button class="btn" data-a="resetask">Merdiveni sıfırla</button><button class="btn y" data-a="close">Tamam</button>`);
}
function history(match, who, title) {
  const p = match.players[who];
  openSheet(`<h2 id="sheet-title">${title}</h2><div class="rows" style="--w:${COLORS[who]}">${tableHead}${p.guesses.map((g, i) => guessRow(g, i, match.clue)).join('')}</div><button class="btn y" data-a="close">Kapat</button>`);
}
const confirmSheet = (title, text, yes, act) => openSheet(`<h2 id="sheet-title">${title}</h2><p>${text}</p><button class="btn y" data-a="close">Vazgeç</button><button class="btn" data-a="${act}">${yes}</button>`);

function quit() {
  if (R) return confirmSheet('Odadan çıkılsın mı?', 'Oda kapanır, rakibin de maçtan düşer.', 'Odadan çık', 'leaveroom');
  if (screen === 'secret' || (screen === 'cover' && P)) { P = null; return home(); }
  home(); // maç kaydedildi, ana ekrandan devam edilebilir
}

// ------------------------------------------------------------ online
let onlineMod = null;
const loadOnline = async () => (__ONLINE__ ? (onlineMod ??= await import('./online.js')) : null);
function onlineScreen(msg = '') {
  if (!__ONLINE__) {
    return show('online', `<main class="screen grid">${bar('Online oda')}<div class="form lobby"><h2>Online oda henüz açık değil</h2>
      <p>Uzaktaki bir arkadaşla oynamak için oyunun sunucusunun kurulması gerekiyor. O zamana kadar aynı telefonda iki kişi oynayabilirsiniz.</p>
      <button class="btn y" data-a="setup" data-v="two">Aynı telefonda oyna</button></div></main>`);
  }
  setup = { ...store.setup, ...(setup ?? {}) };
  show('online', `<main class="screen grid">${bar('Online oda', 'home', helpBtn)}<div class="form">
    <section class="field"><h2>Adın</h2><input type="text" id="myname" maxlength="16" autocomplete="off" placeholder="Rakibin göreceği ad" value="${esc(store.myName)}"></section>
    <section class="field"><h2>Arkadaşının kodunu gir</h2><input type="text" class="code" id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Oda kodu" placeholder="•••••"><button class="btn m" data-a="join">Odaya gir</button></section>
    <p class="status" role="status" style="color:var(--red)">${msg}</p>
    <h2>Ya da yeni oda kur</h2>${commonFields()}<button class="btn y" data-a="create">Oda kur</button></div></main>`);
}
const ERR = { yok: 'Bu kodla bir oda yok. Kodu kontrol et.', dolu: 'Bu oda dolu.' };
function onlineError(e) {
  console.warn(e);
  if (R) { G && (G.phase = 'ask'); G && (G.status = 'Gönderilemedi, tekrar dene'); if (screen === 'game') return drawDesk(); if (P === null && screen === 'secret') P = { cfg: onlineCfg(), secrets: [], who: 0 }; return; }
  onlineScreen(ERR[e.message] ?? 'Bağlanılamadı. İnternetini kontrol edip tekrar dene.');
}
async function enterRoom(getSeat) {
  keepNames();
  show('lobby', `<main class="screen grid">${bar('Online oda')}<div class="form lobby"><h2>Bağlanıyor</h2><span class="wait"><b></b><b></b><b></b></span></div></main>`);
  try {
    const mod = await loadOnline();
    const seat = await Promise.race([getSeat(mod), new Promise((_, no) => setTimeout(no, 12000, new Error('zaman')))]);
    save({ room: seat });
    R = { seat, st: null, notes: {}, doneRound: seat.done ?? -1 };
    R.room = await mod.openRoom(seat, onRoom, (s) => save({ room: s }));
  } catch (e) { R = null; onlineError(e); }
}
const onlineCfg = () => ({ mode: 'online', n: R.st.n, clue: R.st.clue, names: ['Sen', R.st.opponent] });
function onRoom(st) {
  if (!R) return;
  const prev = R.st;
  if (st.gone) {
    R.room?.close(); R = null; P = null; stopTimer(); save({ room: null });
    if (sheet.open) sheet.close();
    return show('gone', `<main class="screen cover p1">${foldSvg(COLORS[1])}<h2>Oda kapandı</h2><p>Rakibin odadan ayrıldı.</p><button class="btn y" data-a="home">Ana ekran</button></main>`);
  }
  R.st = st;
  const { seat } = R;
  if (!st.opponent) {
    if (screen === 'lobby' && $('.bigcode')) return;
    return show('lobby', `<main class="screen grid">${bar('Online oda', 'quit')}<div class="form lobby"><h2>Oda kodun</h2><p class="bigcode">${esc(seat.code)}</p>
      <p>Bu kodu arkadaşına gönder. O girince oyun başlar.</p><button class="btn y" data-a="share">Kodu gönder</button><p class="status">Arkadaşın bekleniyor<span class="wait"><b></b><b></b><b></b></span></p></div></main>`);
  }
  if (!st.iAmReady) {
    if (screen === 'secret' && P?.cfg.mode === 'online') return;
    R.notes = {};
    P = { cfg: onlineCfg(), secrets: [], who: 0 };
    return secretScreen(0);
  }
  if (!st.oppReady) {
    return show('lobby', `<main class="screen grid">${bar('Online oda', 'quit')}<div class="form lobby"><h2>Kâğıdın kapandı</h2><p>${esc(st.opponent)} sayısını yazıyor${st.oppOnline ? '' : ' (bağlantısı koptu)'}.</p><span class="wait"><b></b><b></b><b></b></span></div></main>`);
  }
  // maç
  const before = prev && prev.oppReady && M?.mode === 'online' && screen === 'game' ? M : null;
  const mk = newMatch({ mode: 'online', n: st.n, clue: st.clue, first: st.first, names: ['Sen', st.opponent], secrets: [seat.secret, st.oppSecret ?? null] });
  mk.players[0].guesses = st.players[0]; mk.players[1].guesses = st.players[1]; mk.players[0].notes = R.notes;
  mk.turn = st.turn; mk.winner = st.winner;
  M = mk;
  if (st.winner !== null && R.doneRound === seat.round) { last = M; if (screen !== 'result') return resultScreen(); return refreshResult(); }
  if (!before) gameScreen(0);
  const myNew = before && st.players[0].length > before.players[0].guesses.length;
  const opNew = before && st.players[1].length > before.players[1].guesses.length;
  drawStrip(opNew);
  if (myNew) { drawPad(true); const r = st.players[0].at(-1); feel.result(r.b, r.c); } else if (opNew) feel.write();
  if (st.winner !== null) {
    G.phase = 'done'; G.status = myNew ? sayScore(st.players[0].at(-1), st.n) : '';
    drawDesk(); clearTimeout(G.timer);
    G.timer = setTimeout(() => { if (!R) return; R.doneRound = seat.round; seat.done = seat.round; save({ room: seat }); finish(); }, 1400);
    return;
  }
  const mine = st.turn === 0 && !st.waiting;
  G.phase = mine ? 'ask' : 'wait';
  if (st.lastChance) G.status = mine ? 'Rakibin sayını bildi. Son hakkın!' : `Bildin! ${esc(st.opponent)} son hakkını kullanıyor`;
  else if (mine) G.status = st.players[1].length || st.players[0].length ? 'Sıra sende' : 'İlk soru senden';
  else if (st.waiting) G.status = `${esc(st.opponent)} bakıyor`;
  else G.status = `${myNew ? sayScore(st.players[0].at(-1), st.n) + '. ' : ''}Sıra: ${esc(st.opponent)}`;
  drawDesk();
}
function refreshResult() { if (!sheet.open) resultScreen(); }
async function leaveRoom() {
  if (sheet.open) sheet.close();
  const r = R; R = null; P = null; stopTimer(); save({ room: null });
  await r?.room?.leave();
  await maybeFullAd();
  home();
}
async function shareCode(btn) {
  const text = `Kapalı Kâğıt'ta beni yenebilir misin? Oda kodum: ${R.seat.code}`;
  try {
    if (window.Capacitor?.isNativePlatform?.()) { const { Share } = await import('@capacitor/share'); await Share.share({ text }); return; }
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text); btn.textContent = 'Kopyalandı';
  } catch { /* vazgeçti */ }
}

// ------------------------------------------------------------ olaylar
const actions = {
  home, ladder, help, settings, quit, ask, again,
  setup: (v) => { setup = null; setupScreen(v); },
  n: (v) => changeSetup({ n: +v }), clue: (v) => changeSetup({ clue: v }), level: (v) => changeSetup({ level: v }),
  start: () => {
    keepNames();
    const { kind, n, level } = setup, clue = setup.clue ?? DEFAULT_CLUE;
    if (kind === 'two') return prepare({ mode: 'two', n, clue, names: store.names.map((x, i) => x || `${i + 1}. oyuncu`) });
    prepare({ mode: 'ai', n, clue, level, names: ['Sen', 'Bilgisayar'] });
  },
  climb: (v) => climb(+v),
  easyladder: () => { save({ easyLadder: !store.easyLadder }); feel.key(); ladder(); },
  resume: () => { M = store.match; if (M.mode === 'two') cover(M.turn, 'Kaldığınız yerden devam.', 'Hazırım', () => gameScreen()); else gameScreen(); },
  key: typeDigit, del: backspace, slot: (v) => tapSlot(+v),
  random: () => { D.slots = [...randomNumber(D.n)]; D.cur = null; feel.write(); drawSecret(); },
  closepaper: secretDone,
  covernext: () => { const f = coverNext; coverNext = null; f?.(); },
  handoff: () => { feel.fold(); cover(M.turn, isLastChance(M) ? 'Rakibin sayını bildi. Bu senin son hakkın!' : 'Kâğıdına öteki oyuncu bakmasın.', 'Hazırım', () => gameScreen()); },
  notes: () => { D.notes = !D.notes; G.status = D.notes ? 'Rakama dokun: yok, var, boş' : ''; feel.key(); drawDesk(); },
  joker, peek: () => { G.peek = !G.peek; drawStrip(); },
  opphist: () => history(M, 1 - G.view, `${esc(M.players[1 - G.view].name)} neler sordu?`),
  review: () => {
    const [a, b] = last.players;
    openSheet(`<h2 id="sheet-title">${esc(a.name)}</h2><div style="--w:var(--blue)">${tableHead}${a.guesses.map((g, i) => guessRow(g, i, last.clue)).join('')}</div>
      <h2>${esc(b.name)}</h2><div style="--w:var(--red)">${tableHead}${b.guesses.map((g, i) => guessRow(g, i, last.clue)).join('')}</div><button class="btn y" data-a="close">Kapat</button>`);
  },
  homead: async () => { await maybeFullAd(); home(); },
  close: () => sheet.close(),
  toggle: (v) => { save({ [v]: !store[v] }); settings(); feel.key(); },
  privacy: () => privacyOptions().catch(() => {}),
  resetask: () => confirmSheet('Merdiven sıfırlansın mı?', '2 rakamdan yeniden başlarsın. Rekorların kalır.', 'Sıfırla', 'reset'),
  reset: () => { save({ ladder: MIN_N }); sheet.close(); home(); },
  online: () => { setup = null; onlineScreen(); },
  create: () => enterRoom((m) => m.createRoom({ name: store.myName || 'Oyuncu', n: setup.n, clue: setup.clue ?? DEFAULT_CLUE })),
  join: () => {
    const code = $('#code').value.toLocaleUpperCase('en').replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) { feel.no(); return shake($('#code')); }
    enterRoom((m) => m.joinRoom({ code, name: store.myName || 'Oyuncu' }));
  },
  rejoin: () => enterRoom(() => store.room),
  leaveroom: leaveRoom, share: (v, el) => shareCode(el),
};
document.addEventListener('click', (e) => {
  if (e.target === sheet) return sheet.close();
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  actions[el.dataset.a](el.dataset.v, el);
});
document.addEventListener('keydown', (e) => {
  if (sheet.open || e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (screen !== 'secret' && screen !== 'game') return;
  if (/^\d$/.test(e.key) && !(screen === 'game' && G.phase === 'handoff')) typeDigit(e.key);
  else if (e.key === 'Backspace') backspace();
  else if (e.key === 'Enter' && !e.target.closest?.('button')) { if (screen === 'secret') secretDone(); else if (G.phase === 'handoff') actions.handoff(); else ask(); } else return;
  e.preventDefault();
});

async function nativeSetup() {
  if (!window.Capacitor?.isNativePlatform?.()) return;
  const { App } = await import('@capacitor/app');
  App.addListener('backButton', () => {
    if (sheet.open) return sheet.close();
    if (screen === 'home') return App.exitApp();
    const b = $('.bar button, [data-a=quit], [data-a=leaveroom], [data-a=homead], [data-a=home]');
    if (b) b.click(); else home();
  });
  initAds();
}
home();
nativeSetup();
