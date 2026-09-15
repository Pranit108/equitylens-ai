const CACHE_PREFIX = "equitylens:research";

type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

function cacheKey(company: string, resource: string): string {
  return `${CACHE_PREFIX}:${resource}:${company.trim().toLowerCase()}`;
}

export function readResearchCache<T>(
  company: string,
  resource: string
): T | null {
  if (typeof window === "undefined") return null;

  const key = cacheKey(company, resource);
  const stored = window.sessionStorage.getItem(key);

  if (!stored) return null;

  try {
    const entry = JSON.parse(stored) as CacheEntry<T>;

    if (entry.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(key);
      return null;
    }

    return entry.value;
  } catch {
    window.sessionStorage.removeItem(key);
    return null;
  }
}

export function writeResearchCache<T>(
  company: string,
  resource: string,
  value: T,
  ttlMs = 30 * 60 * 1000
): void {
  if (typeof window === "undefined") return;

  const entry: CacheEntry<T> = {
    expiresAt: Date.now() + ttlMs,
    value,
  };

  try {
    window.sessionStorage.setItem(cacheKey(company, resource), JSON.stringify(entry));
  } catch {
    // Storage can be unavailable or full; research should still work without it.
  }
}
