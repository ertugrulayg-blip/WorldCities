"use client";

import { useState } from "react";

export function Hero() {
  const [query, setQuery] = useState("");

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 px-6 py-16 text-white shadow-xl sm:px-12">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-black/10 blur-3xl" />

      <div className="relative mx-auto max-w-2xl text-center">
        <p className="mb-3 inline-block rounded-full bg-white/15 px-4 py-1 text-sm font-medium backdrop-blur">
          🌍 Küresel Şehir Atlası
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Bugün şehrinde ne gördün?
        </h1>
        <p className="mt-4 text-lg text-white/90">
          Bir fotoğraf çek, şehrini ilerlet. Toplulukla birlikte gerçek zamanlı
          bir kent haritası oluşturuyoruz.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Şehir veya mahalle ara..."
            className="w-full max-w-sm rounded-full border-0 bg-white/95 px-5 py-3 text-neutral-900 placeholder-neutral-500 shadow-inner outline-none ring-2 ring-transparent focus:ring-white sm:w-80"
          />
          <button className="w-full shrink-0 rounded-full bg-neutral-900 px-6 py-3 font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-neutral-800 sm:w-auto">
            📸 Fotoğraf Çek & Şehrini İlerlet
          </button>
        </div>
      </div>
    </section>
  );
}
