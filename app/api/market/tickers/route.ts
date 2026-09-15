import { fetchMarketTickers } from "@/lib/market-tickers";

export async function GET() {
  try {
    const tickers = await fetchMarketTickers();
    if (tickers.length === 0) {
      return Response.json({ error: "Market data is temporarily unavailable." }, { status: 502 });
    }

    return Response.json(
      { tickers, asOf: new Date().toISOString() },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } }
    );
  } catch (error) {
    console.error("Market ticker request failed", error);
    return Response.json({ error: "Could not load market tickers." }, { status: 502 });
  }
}
