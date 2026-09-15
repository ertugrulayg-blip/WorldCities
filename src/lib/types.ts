// WorldCities — temel veri modelleri (bkz. PROJECT.md)

export type PostCategory =
  | "cukur"
  | "cop"
  | "karanlik-sokak"
  | "kaldirim"
  | "rogar"
  | "yesil-alan"
  | "diger";

export type PostStatus = "open" | "in-progress" | "resolved";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  xp: number;
  level: number;
  badges: string[];
  cityId: string;
  createdAt: string; // ISO
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  imageUrl: string;
  caption?: string;
  category: PostCategory;
  geo: GeoPoint;
  cityId: string;
  status: PostStatus;
  boostCount: number;
  createdAt: string; // ISO
}

export interface City {
  id: string;
  name: string;
  country: string;
  score: number;
  postCount: number;
  resolvedCount: number;
}

export interface Municipality {
  id: string;
  cityId: string;
  name: string;
  verified: boolean;
  halkDostuPuani: number;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  rewardXp: number;
}

export interface ClashVote {
  id: string;
  postAId: string;
  postBId: string;
  winnerId: string;
  voterId: string;
  createdAt: string;
}

export interface TickerEvent {
  id: string;
  text: string;
  cityName: string;
  createdAt: string;
}

export const CATEGORY_LABELS: Record<PostCategory, { label: string; emoji: string }> = {
  cukur: { label: "Çukur Var Yutacak", emoji: "🕳️" },
  cop: { label: "Çöp Dağı", emoji: "🗑️" },
  "karanlik-sokak": { label: "Karanlık Sokak", emoji: "🔦" },
  kaldirim: { label: "Kaldırım Mitolojisi", emoji: "🚧" },
  rogar: { label: "Rögar Krallığı", emoji: "🕳️" },
  "yesil-alan": { label: "Yeşil Alan", emoji: "🌳" },
  diger: { label: "Diğer", emoji: "📍" },
};
