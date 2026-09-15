"use client";

import { useState } from "react";
import { CATEGORY_LABELS, type Post } from "@/lib/types";

const STATUS_STYLES: Record<Post["status"], string> = {
  open: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  "in-progress": "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
};

const STATUS_LABELS: Record<Post["status"], string> = {
  open: "Açık",
  "in-progress": "İnceleniyor",
  resolved: "Çözüldü",
};

export function PostCard({ post }: { post: Post }) {
  const [boosted, setBoosted] = useState(false);
  const [boostCount, setBoostCount] = useState(post.boostCount);
  const category = CATEGORY_LABELS[post.category];

  return (
    <article className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-neutral-900">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={post.imageUrl}
          alt={post.caption ?? category.label}
          className="h-full w-full object-cover"
        />
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[post.status]}`}
        >
          {STATUS_LABELS[post.status]}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
          {category.emoji} {category.label}
        </span>
      </div>

      <div className="p-4">
        <p className="line-clamp-2 text-sm text-neutral-700 dark:text-neutral-200">
          {post.caption}
        </p>
        <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
          <span>{post.authorName}</span>
          <span>{post.cityId}</span>
        </div>

        <button
          onClick={() => {
            if (boosted) return;
            setBoosted(true);
            setBoostCount((c) => c + 1);
          }}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2 text-sm font-semibold transition ${
            boosted
              ? "bg-fuchsia-600 text-white"
              : "bg-neutral-100 text-neutral-800 hover:bg-fuchsia-100 hover:text-fuchsia-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-fuchsia-500/20"
          }`}
        >
          {boosted ? "🚀 Pilledin!" : "🚀 Pill (Ben de mağdurum)"}
          <span className="opacity-80">· {boostCount}</span>
        </button>
      </div>
    </article>
  );
}
