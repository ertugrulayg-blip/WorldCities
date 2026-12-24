/* global __FIREBASE__, __NATIVE__ */
// Test ortamında derleme sabitleri yoktur.
// Firebase bilgileri derleme sırasında .env dosyasından gelir (bkz. .env.example).
export const FIREBASE = typeof __FIREBASE__ === 'undefined' ? {} : __FIREBASE__;
export const NATIVE_BUILD = typeof __NATIVE__ === 'undefined' ? false : __NATIVE__;

// Aşağıdakiler Google'ın herkese açık TEST reklam kimlikleri: para kazandırmaz, hesabı riske atmaz.
// Yayına çıkmadan önce AdMob'dan aldığın kimliklerle değiştir ve TEST'i false yap.
export const ADS = {
  TEST: true,
  android: {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    reward: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    reward: 'ca-app-pub-3940256099942544/1712485313',
  },
  /** Tam ekran reklam: ilk 3 maçta yok, sonra en çok 3 maçta bir ve en az 3 dakika arayla. */
  graceMatches: 3,
  everyMatches: 3,
  minGapMs: 3 * 60 * 1000,
};
