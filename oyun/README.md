# Kapalı Kâğıt

İki kişilik sayı bulma düellosu. Herkes gizli bir sayı yazar, sırayla tahmin eder, kaç rakamın doğru, kaçının yanlış yerde olduğunu öğrenir.

## Kurallar ve kararlar

- **2-10 rakam**, hepsi birbirinden farklı. Sayı 0'la başlayabilir.
- **Eşit hak:** ilk başlayan bilirse ötekinin bir son hakkı olur. O da bilirse berabere.
- **Zorluk ölçüldü** (`npm run olc`). Aşağıdaki sayılar, bilgisayarın sayıyı ortalama kaç soruda bulduğu:

| Rakam | Klasik: Çırak / Usta | Kolay (renkli): Çırak / Usta |
|---|---|---|
| 4 | 8,5 / 5,5 | 6,2 / 4,2 |
| 6 | 10,7 / 6,7 | 6,6 / 4,2 |
| 8 | 14,6 / 8,8 | 7,1 / 4,8 |
| 10 | 19,0 / 11,1 | 8,3 / 5,5 |

  Varsayılan her yerde klasik kural: sadece kaç rakamın tuttuğu söylenir, hangileri olduğunu oyuncu bulur. Tutan rakamları renkle gösteren kolay mod, maç kurarken ya da Merdiven ekranında açılır.
- **Joker:** 3-6 rakamda 1, 7-10 rakamda 2 hak. Rakibin bir rakamını yeriyle açar. Online odada yok.
- **Bilgisayar** senin sayına bakmaz, sadece aldığı ipuçlarını kullanır. Kolay seviyelerde ipuçlarının bir kısmını unutur.

## Çalıştırma

```bash
cd oyun                # Node 24 veya üstü gerekir
npm install
npm run dev          # http://localhost:5173
npm test             # kurallar ve bilgisayar rakip
npm run test:e2e     # oyunu gerçek tarayıcıda oynar (playwright gerekir)
npm run test:online  # iki tarayıcıyla online oda (Firebase emülatörü gerekir, komut dosyanın başında)
```

Reklam yerlerini tarayıcıda görmek için: `http://localhost:5173/#reklam-deneme`

## Online odayı açma

1. [Firebase konsolunda](https://console.firebase.google.com) projeni aç. **Authentication > Sign-in method** altında **Anonymous**'u etkinleştir.
2. **Realtime Database** oluştur (Avrupa bölgesi). **Rules** sekmesine `database.rules.json` dosyasının içeriğini yapıştırıp yayımla.
3. `.env.example` dosyasını `.env` adıyla kopyala, web uygulamasının bilgilerini ve veritabanı adresini (`FIREBASE_DATABASE_URL`) yaz.
4. `npm run build`. Çıktıda "online oda: açık" yazmalı.

Gizli sayılar maç bitmeden sunucuya yazılmaz, sadece özetleri gider. Maç sonunda iki telefon birbirinin cevaplarını denetler; yanlış cevap verilmişse söylenir. Yarıda bırakılan odalar kendiliğinden silinmez, arada bir `rooms` altını temizle.

## Telefona kurma

- **Android, hızlı deneme:** `npm run android && cd android && ./gradlew assembleDebug`. Dosya: `android/app/build/outputs/apk/debug/app-debug.apk`.
- **Android, yayın:** [Android Studio](https://developer.android.com/studio) kur, `npm run android`, sonra `npx cap open android` ve Çalıştır. Yayın için **Build > Generate Signed App Bundle**. En az Android 8.
- **iPhone:** Mac'te Xcode ile `npm run ios`, sonra `npx cap open ios`.

## Reklamlar (AdMob)

| Reklam | Nerede |
|---|---|
| Ödüllü | Jokerin bitince, isteğe bağlı, maç başına 1 |
| Tam ekran | Sonuç ekranından çıkarken; ilk 3 maçta yok, sonra en çok 3 maçta bir ve en az 3 dakika arayla |
| Bant | Yalnızca sonuç ekranının altında |

Şu an Google'ın **test** kimlikleri takılı, yani para kazandırmaz. Yayından önce:

1. [AdMob](https://admob.google.com)'da uygulamayı ve üç reklam birimini oluştur, **Privacy & messaging** altında izin formunu hazırla.
2. Birim kimliklerini `src/config.js` içine yaz, `TEST: false` yap.
3. Uygulama kimliklerini `android/app/src/main/res/values/strings.xml` (`admob_app_id`) ve `ios/App/App/Info.plist` (`GADApplicationIdentifier`) içine yaz. iOS için Google'ın güncel `SKAdNetworkItems` listesini de ekle.

## Yayından önce

- `appId` şu an `com.kapalikagit.app`. Yayımlandıktan sonra değişmez, değiştireceksen şimdi değiştir (`capacitor.config.json`, `android/app/build.gradle`, Xcode).
- `public/gizlilik.html` dosyasını bir adreste yayımla; iki mağaza da bağlantısını ister.
- Mağaza metinleri, ekran görüntüleri ve video `tanitim/` içinde. Yeniden üretmek için `npm run build && node scripts/tanitim.mjs`, ikonlar için `node scripts/gorseller.mjs`.
