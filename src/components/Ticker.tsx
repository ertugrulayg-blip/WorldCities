"use client";

import type { TickerEvent } from "@/lib/types";

export function Ticker({ events }: { events: TickerEvent[] }) {
  const loop = [...events, ...events];

  return (
    <div className="relative flex overflow-hidden rounded-full border border-black/5 bg-neutral-900 py-2.5 text-white dark:border-white/10">
      <div className="animate-ticker flex shrink-0 items-center gap-8 whitespace-nowrap px-4">
        {loop.map((event, i) => (
          <span key={`${event.id}-${i}`} className="text-sm font-medium">
            <span className="mr-2 text-amber-400">●</span>
            {event.text}
          </span>
        ))}
      </div>
    </div>
  );
}
