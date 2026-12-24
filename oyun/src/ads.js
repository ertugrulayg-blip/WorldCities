// Reklamlar. Telefonda AdMob, tarayıcıda hiç reklam yok.
// Yerleri tarayıcıda görmek için adresin sonuna #reklam-deneme ekle.
import { ADS, NATIVE_BUILD } from './config.js';
import { store, save } from './store.js';

const native = () => NATIVE_BUILD && !!window.Capacitor?.isNativePlatform?.();
const demo = () => location.hash === '#reklam-deneme';
let admob = null, ids = null, consent = null, rewardReady = false, fullReady = false;

const loadReward = async () => { try { await admob.prepareRewardVideoAd({ adId: ids.reward, isTesting: ADS.TEST }); rewardReady = true; } catch { rewardReady = false; } };
const loadFull = async () => { try { await admob.prepareInterstitial({ adId: ids.interstitial, isTesting: ADS.TEST }); fullReady = true; } catch { fullReady = false; } };

export async function initAds() {
  if (!NATIVE_BUILD || !native()) return;
  try {
    const mod = await import('@capacitor-community/admob');
    ids = ADS[window.Capacitor.getPlatform()];
    // Önce izin (KVKK/GDPR formu), sonra reklam.
    consent = await mod.AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === 'REQUIRED') consent = await mod.AdMob.showConsentForm();
    if (consent.canRequestAds === false) return;
    await mod.AdMob.initialize({ maxAdContentRating: 'General' });
    admob = mod.AdMob;
    loadReward(); loadFull();
  } catch (e) { console.warn('Reklam başlatılamadı', e); }
}

export const hasPrivacyOptions = () => consent?.privacyOptionsRequirementStatus === 'REQUIRED';
export async function privacyOptions() {
  const { AdMob } = await import('@capacitor-community/admob');
  await AdMob.showPrivacyOptionsForm();
}

export const canReward = () => demo() || (!!admob && rewardReady);

/** Ödüllü reklam: sonuna kadar izlendiyse true. */
export async function showReward() {
  if (demo()) return demoAd('Ödüllü reklam alanı', 'Bitince 1 joker kazanırsın.');
  if (!admob) return false;
  rewardReady = false;
  let earned = false;
  const hs = [];
  try {
    await new Promise((done) => {
      Promise.all([
        admob.addListener('onRewardedVideoAdReward', () => { earned = true; }),
        admob.addListener('onRewardedVideoAdDismissed', done),
        admob.addListener('onRewardedVideoAdFailedToShow', done),
      ]).then((l) => { hs.push(...l); return admob.showRewardVideoAd().then(() => { earned = true; }); }).catch(done);
    });
  } finally { hs.forEach((h) => h.remove()); loadReward(); }
  return earned;
}

/** Tam ekran reklam zamanı mı? Sadece maç bittikten sonra, sonuç ekranından çıkarken sorulur. */
export function fullAdDue(played, last, now, cfg = ADS) {
  return played > cfg.graceMatches && (played - cfg.graceMatches) % cfg.everyMatches === 0 && now - last >= cfg.minGapMs;
}
export async function maybeFullAd() {
  if (!demo() && !(admob && fullReady)) return;
  if (!fullAdDue(store.played, store.lastFullAd, Date.now())) return;
  save({ lastFullAd: Date.now() });
  if (demo()) { await demoAd('Tam ekran reklam alanı', 'Maçlar arasında, seyrek gösterilir.'); return; }
  fullReady = false;
  const hs = [];
  try {
    await new Promise((done) => {
      Promise.all(['interstitialAdDismissed', 'interstitialAdFailedToShow']
        .map((e) => admob.addListener(e, done)))
        .then((l) => { hs.push(...l); return admob.showInterstitial(); }).catch(done);
    });
  } finally { hs.forEach((h) => h.remove()); loadFull(); }
}

export async function banner(on) {
  document.documentElement.classList.toggle('has-banner', on && (demo() || !!admob));
  if (!admob) return;
  try {
    if (on) await admob.showBanner({ adId: ids.banner, isTesting: ADS.TEST, adSize: 'BANNER', position: 'BOTTOM_CENTER', margin: 0 });
    else await admob.removeBanner();
  } catch { /* reklam yoksa oyun devam eder */ }
}

function demoAd(title, text) {
  return new Promise((done) => {
    const d = document.createElement('dialog');
    d.className = 'demo-ad';
    d.innerHTML = `<h2>${title}</h2><p>${text}</p><p>Gerçek reklam yalnızca telefondaki uygulamada çıkar.</p><button class="btn" disabled>3</button>`;
    document.body.append(d); d.showModal();
    d.addEventListener('cancel', (e) => e.preventDefault());
    const b = d.querySelector('button');
    let n = 3;
    const t = setInterval(() => { if (--n) b.textContent = n; else { clearInterval(t); b.disabled = false; b.textContent = 'Kapat'; } }, 1000);
    b.onclick = () => { d.close(); d.remove(); done(true); };
  });
}
