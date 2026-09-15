import type { StockIdea } from "@/types/idea";

const CACHE_KEY = "equitylens:ideas";
const CACHE_TTL_MS = 5 * 60 * 1000;

type CacheEntry = {
  expiresAt: number;
  ideas: StockIdea[];
};

export function readIdeasCache(): StockIdea[] | null {
  if (typeof window === "undefined") return null;

  const stored = window.sessionStorage.getItem(CACHE_KEY);
  if (!stored) return null;

  try {
    const entry = JSON.parse(stored) as CacheEntry;
    if (entry.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(CACHE_KEY);
      return null;
    }
    return entry.ideas;
  } catch {
    window.sessionStorage.removeItem(CACHE_KEY);
    return null;
  }
}

export function writeIdeasCache(ideas: StockIdea[]): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ideas, expiresAt: Date.now() + CACHE_TTL_MS })
    );
  } catch {
    // The feed still works if browser storage is unavailable.
  }
}

export function clearIdeasCache(): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(CACHE_KEY);
  }
}
