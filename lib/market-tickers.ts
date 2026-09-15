export type MarketTicker = {
  symbol: string;
  label: string;
  value: number;
  change: number;
  changePercent: number;
  currency: string;
};

type YahooTickerConfig = {
  symbol: string;
  label: string;
  displaySymbol: string;
};

const TICKERS: YahooTickerConfig[] = [
  { symbol: "^NSEI", label: "NIFTY 50", displaySymbol: "NIFTY" },
  { symbol: "^BSESN", label: "SENSEX", displaySymbol: "SENSEX" },
  { symbol: "RELIANCE.NS", label: "RELIANCE", displaySymbol: "RELIANCE" },
  { symbol: "TCS.NS", label: "TCS", displaySymbol: "TCS" },
  { symbol: "HDFCBANK.NS", label: "HDFC BANK", displaySymbol: "HDFCBANK" },
  { symbol: "INFY.NS", label: "INFOSYS", displaySymbol: "INFY" },
  { symbol: "ICICIBANK.NS", label: "ICICI BANK", displaySymbol: "ICICIBANK" },
  { symbol: "SBIN.NS", label: "SBI", displaySymbol: "SBIN" },
  { symbol: "ITC.NS", label: "ITC", displaySymbol: "ITC" },
  { symbol: "BHARTIARTL.NS", label: "BHARTI AIRTEL", displaySymbol: "BHARTIARTL" },
  { symbol: "LT.NS", label: "LARSEN & TOUBRO", displaySymbol: "LT" },
  { symbol: "MARUTI.NS", label: "MARUTI", displaySymbol: "MARUTI" },
];

type YahooResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        currency?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
      };
    }>;
  };
};

async function fetchTicker(config: YahooTickerConfig): Promise<MarketTicker> {
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(config.symbol)}`
  );
  url.searchParams.set("interval", "1d");
  url.searchParams.set("range", "5d");

  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
    next: { revalidate: 60 },
  });
  if (!response.ok) throw new Error(`Ticker request failed (${response.status}).`);

  const meta = (await response.json() as YahooResponse).chart?.result?.[0]?.meta;
  const value = meta?.regularMarketPrice;
  const previousClose = meta?.chartPreviousClose ?? meta?.previousClose;
  if (
    typeof value !== "number" ||
    typeof previousClose !== "number" ||
    !Number.isFinite(value) ||
    !Number.isFinite(previousClose)
  ) {
    throw new Error(`No ticker data returned for ${config.symbol}.`);
  }

  const change = value - previousClose;
  return {
    symbol: config.displaySymbol,
    label: config.label,
    value,
    change,
    changePercent: previousClose === 0 ? 0 : (change / previousClose) * 100,
    currency: meta?.currency ?? "INR",
  };
}

export async function fetchMarketTickers(): Promise<MarketTicker[]> {
  const results = await Promise.allSettled(TICKERS.map(fetchTicker));
  return results
    .filter((result): result is PromiseFulfilledResult<MarketTicker> => result.status === "fulfilled")
    .map((result) => result.value);
}
