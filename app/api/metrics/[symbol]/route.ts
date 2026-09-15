import { getInvestorSnapshot } from "@/lib/bharatstock";

const SNAPSHOT_CACHE_TTL_MS = 86_400_000;
const snapshotCache = new Map<
  string,
  { expiresAt: number; snapshot: Awaited<ReturnType<typeof getInvestorSnapshot>> }
>();

export async function GET(
  _request: Request,
  context: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await context.params;
  const cacheKey = symbol.trim().toUpperCase();
  const cached = snapshotCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return Response.json({ snapshot: cached.snapshot, cached: true });
  }

  try {
    const snapshot = await getInvestorSnapshot(cacheKey);
    snapshotCache.set(cacheKey, {
      snapshot,
      expiresAt: Date.now() + SNAPSHOT_CACHE_TTL_MS,
    });
    return Response.json({ snapshot, cached: false });
  } catch (error) {
    console.error("BharatStock snapshot request failed", error);
    return Response.json(
      { error: "Could not load the investor snapshot." },
      { status: 502 }
    );
  }
}
