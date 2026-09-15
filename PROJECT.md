# WorldCities — Küresel Vatandaş Katılımı ve Şehir Oyunlaştırma Platformu

## Vizyon
Soğuk, bürokratik şikayet sitelerinin aksine; enerjik, sosyal medya dinamiklerine sahip
küresel bir "Şehir Atlası ve Oyunlaştırma Platformu". Vatandaşlar şehirlerindeki altyapı,
çevre ve belediye hizmeti eksikliklerini (veya artılarını) fotoğraflayarak paylaşır; bu
paylaşımlar toplulukça oyunlaştırılır ve arka planda anlamlı kent istatistiklerine dönüşür.

- **Hedef kitle:** Şehir yaşamını önemseyen vatandaşlar, gençler, gezginler, içerik
  üreticileri, belediyeler, kent planlamacıları.
- **His:** Yüksek etkileşimli, akıcı animasyonlu, Tinder tarzı swipe/oylama kartları,
  dark/light mod destekli modern arayüz.

## Tech Stack
- **Next.js** (App Router, TypeScript) — web frontend + API routes
- **Firebase** — Auth, Firestore (veritabanı), Storage (görseller), Hosting/Functions
- Stil: Tailwind CSS
- Animasyon: Framer Motion

## Modüller (özet)
1. **Homepage & Feed** — Hero arama barı, canlı olay akışı (ticker), global leaderboard
   (Haftanın Süper Şehirleri / Uykudaki Şehirler)
2. **Snap & Share + Gamification** — Fotoğraf yükleme (GPS + kategori etiketi: #ÇukurVar,
   #ÇöpDağı, #KaranlıkSokak…), otomatik plaka/yüz blurlama, "Boost/Pill" destek butonu,
   XP/seviye/rozet sistemi, süreli görevler (quests)
3. **City Clash** — Şehirler arası Tinder tarzı vs. oylama, küresel mikro-endeksler
4. **Veri & Raporlama** — Metin/duygu analizi, kelime bulutu, belediye paneli
   (sorun kapatma, "Halk Dostu" puanı)

## Veri Modelleri (ilk taslak)
- **User**: id, displayName, email, avatarUrl, xp, level, badges[], city, createdAt
- **Post**: id, authorId, imageUrl, category, geo{lat,lng}, cityId, status(open/resolved),
  boostCount, createdAt
- **City**: id, name, country, score, postCount, resolvedCount
- **Municipality**: id, cityId, name, verified, halkDostuPuani
- **Quest**: id, title, description, startAt, endAt, rewardXp
- **Vote** (City Clash): id, postAId, postBId, winnerId, voterId, createdAt

## Geliştirme Sırası
1. ✅ Repo kurulumu + veri modelleri
2. Homepage / Feed / Ticker / Leaderboard UI
3. Görsel yükleme + etiketleme + konum modülü
4. City Clash (Vs. oylama) + XP/rozet motoru

## Durum
İlk aşama: proje iskeleti + Adım 1-2 (veri modelleri, homepage/feed/leaderboard UI).
Görsel yükleme, City Clash ve belediye paneli sonraki aşamalarda eklenecek.
