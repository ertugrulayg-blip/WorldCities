// Cihazda saklanan veriler. Depolama kapalıysa oyun yine çalışır, sadece hatırlamaz.
const KEY = 'kapali-kagit-v1';
const defaults = {
  sound: true, haptic: true, seenHelp: false,
  ladder: 2, easyLadder: false, best: {}, wins: 0, losses: 0, draws: 0, played: 0, lastFullAd: 0,
  setup: { n: 4, clue: null, level: 'cirak' }, names: ['', ''], myName: '',
  match: null, room: null,
};
let data = { ...defaults };
try { data = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* bozuk ya da kapalı */ }

export const store = data;
export function save(patch) {
  Object.assign(data, patch);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* dolu ya da kapalı */ }
}
