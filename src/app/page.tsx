import { Hero } from "@/components/Hero";
import { Ticker } from "@/components/Ticker";
import { Leaderboard } from "@/components/Leaderboard";
import { PostCard } from "@/components/PostCard";
import { MOCK_CITIES, MOCK_SLEEPY_CITIES, MOCK_TICKER, MOCK_POSTS } from "@/lib/mockData";

export default function Home() {
  const superCities = [...MOCK_CITIES].sort((a, b) => b.score - a.score).slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <Hero />
      <Ticker events={MOCK_TICKER} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-4 text-xl font-bold">Canlı Akış</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {MOCK_POSTS.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <Leaderboard title="Haftanın Süper Şehirleri" emoji="🏆" cities={superCities} />
          <Leaderboard title="Uykudaki Şehirler" emoji="😴" cities={MOCK_SLEEPY_CITIES} />
        </aside>
      </div>
    </div>
  );
}
