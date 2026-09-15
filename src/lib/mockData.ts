import type { City, Post, TickerEvent } from "./types";

// Firestore bağlanana kadar arayüzü canlandırmak için örnek veri.
// Gerçek veri katmanı bağlandığında bu dosya kaldırılacak.

export const MOCK_CITIES: City[] = [
  { id: "istanbul", name: "İstanbul", country: "Türkiye", score: 812, postCount: 1240, resolvedCount: 640 },
  { id: "tokyo", name: "Tokyo", country: "Japonya", score: 940, postCount: 860, resolvedCount: 790 },
  { id: "amsterdam", name: "Amsterdam", country: "Hollanda", score: 905, postCount: 410, resolvedCount: 380 },
  { id: "sao-paulo", name: "São Paulo", country: "Brezilya", score: 560, postCount: 1520, resolvedCount: 410 },
  { id: "berlin", name: "Berlin", country: "Almanya", score: 780, postCount: 690, resolvedCount: 520 },
  { id: "kahire", name: "Kahire", country: "Mısır", score: 410, postCount: 980, resolvedCount: 210 },
];

export const MOCK_SLEEPY_CITIES: City[] = [
  { id: "kahire", name: "Kahire", country: "Mısır", score: 410, postCount: 980, resolvedCount: 210 },
  { id: "sao-paulo", name: "São Paulo", country: "Brezilya", score: 560, postCount: 1520, resolvedCount: 410 },
  { id: "mexico-city", name: "Mexico City", country: "Meksika", score: 480, postCount: 1120, resolvedCount: 260 },
];

export const MOCK_TICKER: TickerEvent[] = [
  { id: "t1", text: "Tokyo'da 40 kişi aynı kaldırım çukurunu pilledi! 🕳️", cityName: "Tokyo", createdAt: new Date().toISOString() },
  { id: "t2", text: "Amsterdam bir rögar kapağı sorununu 2 saatte çözdü ⚡", cityName: "Amsterdam", createdAt: new Date().toISOString() },
  { id: "t3", text: "İstanbul'da yeni bir 'Karanlık Sokak' görevi başladı 🔦", cityName: "İstanbul", createdAt: new Date().toISOString() },
  { id: "t4", text: "Berlin'de bir kullanıcı Level 8 'Rögar Krallığı' rozetini kazandı 🏆", cityName: "Berlin", createdAt: new Date().toISOString() },
  { id: "t5", text: "São Paulo'da çöp dağı bildirimleri bu hafta %30 arttı 🗑️", cityName: "São Paulo", createdAt: new Date().toISOString() },
];

export const MOCK_POSTS: Post[] = [
  {
    id: "p1",
    authorId: "u1",
    authorName: "Elif K.",
    imageUrl: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=60",
    caption: "Bu çukur artık bir gölet oldu, balık bile var sanırım.",
    category: "cukur",
    geo: { lat: 41.0082, lng: 28.9784 },
    cityId: "istanbul",
    status: "open",
    boostCount: 128,
    createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
  },
  {
    id: "p2",
    authorId: "u2",
    authorName: "Haruto S.",
    imageUrl: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&q=60",
    caption: "Şık ve tertemiz bir rögar kapağı, örnek olsun.",
    category: "rogar",
    geo: { lat: 35.6762, lng: 139.6503 },
    cityId: "tokyo",
    status: "resolved",
    boostCount: 340,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: "p3",
    authorId: "u3",
    authorName: "Marco P.",
    imageUrl: "https://images.unsplash.com/photo-1621459555851-57245c7c60c3?w=800&q=60",
    caption: "Üç haftadır burada duruyor, ilgilenen yok.",
    category: "cop",
    geo: { lat: -23.5505, lng: -46.6333 },
    cityId: "sao-paulo",
    status: "open",
    boostCount: 76,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "p4",
    authorId: "u4",
    authorName: "Lina B.",
    imageUrl: "https://images.unsplash.com/photo-1573883430696-32c9c9b3d4d3?w=800&q=60",
    caption: "Sokak lambası 2 aydır yanmıyor.",
    category: "karanlik-sokak",
    geo: { lat: 52.3676, lng: 4.9041 },
    cityId: "amsterdam",
    status: "in-progress",
    boostCount: 54,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
];
