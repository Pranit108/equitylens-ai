export type ChartRange = "1mo" | "3mo" | "6mo" | "1y" | "5y";

export type ChartPoint = {
  date: string;
  close: number;
};

export type YahooChartSeries = {
  symbol: string;
  yahooSymbol: string;
  currency: string | null;
  points: ChartPoint[];
};

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        currency?: string;
        symbol?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
    error?: { description?: string } | null;
  };
};

const ALLOWED_RANGES = new Set<ChartRange>(["1mo", "3mo", "6mo", "1y", "5y"]);

export function normalizeChartRange(value: string | null): ChartRange {
  if (value && ALLOWED_RANGES.has(value as ChartRange)) {
    return value as ChartRange;
  }
  return "1y";
}

export function toYahooNseSymbol(symbol: string): string {
  const clean = symbol.trim().toUpperCase().replace(/^NSE:/, "");
  if (!/^[A-Z0-9&-]+$/.test(clean)) {
    throw new Error("Invalid NSE symbol.");
  }
  return `${clean}.NS`;
}

export async function fetchYahooChart(
  symbol: string,
  range: ChartRange = "1y"
): Promise<YahooChartSeries> {
  const yahooSymbol = toYahooNseSymbol(symbol);
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}`
  );
  url.searchParams.set("interval", "1d");
  url.searchParams.set("range", range);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json",
    },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`Yahoo chart request failed (${response.status}).`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  if (payload.chart?.error) {
    throw new Error(payload.chart.error.description || "Yahoo chart error.");
  }

  const result = payload.chart?.result?.[0];
  const timestamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];

  const points: ChartPoint[] = [];
  for (let i = 0; i < timestamps.length; i += 1) {
    const close = closes[i];
    const ts = timestamps[i];
    if (typeof close !== "number" || !Number.isFinite(close) || typeof ts !== "number") {
      continue;
    }
    points.push({
      date: new Date(ts * 1000).toISOString().slice(0, 10),
      close: Number(close.toFixed(2)),
    });
  }

  if (points.length === 0) {
    throw new Error("No chart data returned for this symbol.");
  }

  return {
    symbol: symbol.trim().toUpperCase().replace(/^NSE:/, ""),
    yahooSymbol,
    currency: result?.meta?.currency ?? "INR",
    points,
  };
}

export function computeEma(
  values: number[],
  period: number
): Array<number | null> {
  if (period <= 0) return values.map(() => null);

  const k = 2 / (period + 1);
  const out: Array<number | null> = [];
  let ema: number | null = null;

  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (i < period - 1) {
      out.push(null);
      continue;
    }

    if (i === period - 1) {
      const seed =
        values.slice(0, period).reduce((sum, item) => sum + item, 0) / period;
      ema = seed;
      out.push(Number(seed.toFixed(2)));
      continue;
    }

    ema = value * k + (ema as number) * (1 - k);
    out.push(Number(ema.toFixed(2)));
  }

  return out;
}
