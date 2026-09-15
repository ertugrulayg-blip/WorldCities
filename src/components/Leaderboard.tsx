import type { City } from "@/lib/types";

function Row({ city, rank }: { city: City; rank: number }) {
  const resolveRate = Math.round((city.resolvedCount / Math.max(city.postCount, 1)) * 100);

  return (
    <li className="flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white dark:bg-white dark:text-neutral-900">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{city.name}</p>
        <p className="truncate text-xs text-neutral-500">{city.country}</p>
      </div>
      <div className="text-right">
        <p className="font-semibold">{city.score}</p>
        <p className="text-xs text-neutral-500">%{resolveRate} çözüldü</p>
      </div>
    </li>
  );
}

export function Leaderboard({
  title,
  emoji,
  cities,
}: {
  title: string;
  emoji: string;
  cities: City[];
}) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-neutral-900">
      <h3 className="mb-2 flex items-center gap-2 font-bold">
        <span>{emoji}</span>
        {title}
      </h3>
      <ol className="space-y-1">
        {cities.map((city, i) => (
          <Row key={city.id} city={city} rank={i + 1} />
        ))}
      </ol>
    </div>
  );
}
