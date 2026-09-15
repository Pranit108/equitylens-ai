import {
  fetchYahooChart,
  normalizeChartRange,
  type ChartRange,
  type YahooChartSeries,
} from "@/lib/yahoo-chart";

const CHART_CACHE_TTL_MS = 86_400_000;
const chartCache = new Map<
  string,
  { expiresAt: number; series: YahooChartSeries }
>();

export async function GET(
  request: Request,
  context: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await context.params;
  const { searchParams } = new URL(request.url);
  const range = normalizeChartRange(searchParams.get("range"));
  const cacheKey = `${symbol.trim().toUpperCase()}:${range}`;
  const cached = chartCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return Response.json({ series: cached.series, range, cached: true });
  }

  try {
    const series = await fetchYahooChart(symbol, range as ChartRange);
    chartCache.set(cacheKey, {
      series,
      expiresAt: Date.now() + CHART_CACHE_TTL_MS,
    });
    return Response.json({ series, range, cached: false });
  } catch (error) {
    console.error("Yahoo chart request failed", error);
    return Response.json(
      { error: "Could not load chart data for this symbol." },
      { status: 502 }
    );
  }
}
