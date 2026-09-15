"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";

export function Header() {
  const { user, loading, signInWithGoogle, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    try {
      setSigningIn(true);
      await signInWithGoogle();
    } catch (err) {
      console.error("Google giriş hatası:", err);
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-neutral-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <span className="text-lg font-extrabold tracking-tight">
          🌍 WorldCities
        </span>

        {loading ? (
          <div className="h-9 w-24 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
        ) : user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full bg-neutral-100 px-2 py-1 pr-3 transition hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.photoURL ?? undefined}
                alt={user.displayName ?? "Kullanıcı"}
                className="h-7 w-7 rounded-full"
              />
              <span className="max-w-[10rem] truncate text-sm font-medium">
                {user.displayName}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-black/5 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-neutral-900">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  Çıkış Yap
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={handleSignIn}
            disabled={signingIn}
            className="flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            {signingIn ? "Giriş yapılıyor..." : "Google ile Giriş"}
          </button>
        )}
      </div>
    </header>
  );
}
