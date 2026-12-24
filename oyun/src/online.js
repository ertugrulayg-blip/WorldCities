// Online oda. Gizli sayılar sunucuya hiç yazılmaz: maç başında yalnızca tuzlanmış özeti (SHA-256)
// gönderilir, sorulara sahibinin telefonu cevap verir, maç sonunda iki sayı da açılır ve
// karşı taraf verilen bütün cevapların doğru olduğunu denetler.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, ref, get, set, remove, onValue, onDisconnect, serverTimestamp } from 'firebase/database';
import { FIREBASE } from './config.js';
import { score, outcome, solved } from './core.js';

const ALPHABET = 'ABCDEFGHJKMNPRSTUVYZ23456789';
export const cleanCode = (s) => s.toLocaleUpperCase('en').replace(/[^A-Z0-9]/g, '').slice(0, 5);
const randomCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map((x) => ALPHABET[x % ALPHABET.length]).join('');
const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
async function digest(secret, salt) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${secret}`));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

let db, uid;
async function connect() {
  if (uid) return;
  if (!db) {
    const app = initializeApp(FIREBASE);
    const auth = getAuth(app);
    db = getDatabase(app);
    if (FIREBASE.emulator) {
      connectAuthEmulator(auth, `http://${FIREBASE.emulator}:9099`, { disableWarnings: true });
      connectDatabaseEmulator(db, FIREBASE.emulator, 9000);
    }
  }
  uid = (await signInAnonymously(getAuth())).user.uid;
}

const other = (role) => (role === 'host' ? 'guest' : 'host');

export async function createRoom({ name, n, clue }) {
  await connect();
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try {
      await set(ref(db, `rooms/${code}`), { n, clue, at: serverTimestamp(), host: { uid, name } });
      return { code, role: 'host', round: 0 };
    } catch (e) { if (i === 4) throw e; /* kod dolu olabilir, yenisini dene */ }
  }
}

export async function joinRoom({ code, name }) {
  await connect();
  let room;
  try { room = (await get(ref(db, `rooms/${code}`))).val(); } catch { throw new Error('dolu'); }
  if (!room) throw new Error('yok');
  if (room.host.uid === uid) return { code, role: 'host', round: 0 };
  if (!room.guest) {
    try { await set(ref(db, `rooms/${code}/guest`), { uid, name }); } catch { throw new Error('dolu'); }
  } else if (room.guest.uid !== uid) throw new Error('dolu');
  return { code, role: 'guest', round: 0 };
}

/**
 * Odayı dinle. seat = {code, role, round, secret?, salt?}; onState her değişiklikte çağrılır.
 */
export async function openRoom(seat, onState, onSeat) {
  await connect();
  const me = seat.role, opp = other(me), base = `rooms/${seat.code}`;
  let room = null, closed = false, seq = 0;
  const pending = new Set();
  const once = (path, value) => {
    if (pending.has(path)) return;
    pending.add(path);
    set(ref(db, path), value).catch(() => {}).finally(() => pending.delete(path));
  };
  const here = ref(db, `${base}/online/${me}`);

  async function emit() {
    if (closed) return;
    const mine = ++seq;
    if (!room) return onState({ gone: true });
    const r = `r${seat.round}`, rd = room.rounds?.[r] ?? {}, path = `${base}/rounds/${r}`;
    const first = (seat.round % 2 === 0) === (me === 'host') ? 0 : 1;
    const st = {
      n: room.n, clue: room.clue, first, opponent: room.guest && room.host ? room[opp].name : null,
      oppOnline: room.online?.[opp] === true, iAmReady: !!rd.commit?.[me], oppReady: !!rd.commit?.[opp],
      oppWantsRematch: !!room.rounds?.[`r${seat.round + 1}`]?.commit?.[opp], waiting: false, players: [[], []], winner: null,
    };
    for (let i = 0; ; i++) {
      const t = rd.turns?.[`t${i}`];
      if (!t) break;
      const who = t.by === me ? 0 : 1;
      if (who !== (i % 2 === 0 ? first : 1 - first)) break; // sırası olmayanın yazdığı sayılmaz
      let a = rd.answers?.[`t${i}`];
      if (!a) {
        if (who === 0) { st.waiting = true; break; }
        if (!seat.secret) break;
        a = score(seat.secret, t.g);
        once(`${path}/answers/t${i}`, a);
      }
      st.players[who].push({ g: t.g, b: a.b, c: a.c, m: a.m });
    }
    const shape = { n: room.n, first, players: st.players.map((guesses) => ({ guesses })) };
    st.winner = outcome(shape);
    const asked = st.players[0].length + st.players[1].length;
    st.turn = asked % 2 === 0 ? first : 1 - first;
    st.lastChance = st.winner === null && st.turn !== first && solved(shape.players[first], room.n);
    if (st.winner !== null) {
      if (seat.secret && !rd.reveal?.[me]) once(`${path}/reveal/${me}`, { s: seat.secret, k: seat.salt });
      const v = rd.reveal?.[opp];
      if (v) {
        st.oppSecret = v.s;
        const same = (await digest(v.s, v.k)) === rd.commit?.[opp];
        st.honest = same && st.players[0].every((g) => { const x = score(v.s, g.g); return x.b === g.b && x.c === g.c && x.m === g.m; });
      }
    }
    if (!closed && mine === seq) onState(st);
  }

  const stopRoom = onValue(ref(db, base), (s) => { room = s.val(); emit(); }, () => { room = null; emit(); });
  const stopConn = onValue(ref(db, '.info/connected'), async (s) => {
    if (s.val() !== true || closed) return;
    try { await onDisconnect(here).set(false); await set(here, true); } catch { /* oda silinmiş */ }
  });

  return {
    seat,
    async ready(secret) {
      const salt = randomSalt();
      Object.assign(seat, { secret, salt }); onSeat(seat);
      await set(ref(db, `${base}/rounds/r${seat.round}/commit/${me}`), await digest(secret, salt));
    },
    async ask(guess) {
      const rd = room?.rounds?.[`r${seat.round}`] ?? {};
      const i = Object.keys(rd.turns ?? {}).length;
      await set(ref(db, `${base}/rounds/r${seat.round}/turns/t${i}`), { by: me, g: guess });
    },
    nextRound() { seat.round++; delete seat.secret; delete seat.salt; onSeat(seat); emit(); },
    close() { closed = true; stopRoom(); stopConn(); },
    async leave() { this.close(); try { await onDisconnect(here).cancel(); await remove(ref(db, base)); } catch { /* zaten silinmiş */ } },
  };
}
