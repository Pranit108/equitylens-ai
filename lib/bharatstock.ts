const BHARATSTOCK_BASE_URL = "https://bharatstockapi.com";

type BharatStockCompany = {
  symbol: string;
  company_name: string;
  exchange: string;
  is_active: boolean;
};

type BharatStockListResponse = {
  data: BharatStockCompany[];
};

export type SearchCompany = {
  symbol: string;
  name: string;
  exchange: "NSE";
};

export type InvestorSnapshot = {
  symbol: string;
  asOf: string | null;
  price: number | null;
  peRatio: number | null;
  pbRatio: number | null;
  roe: number | null;
  roce: number | null;
  dividendYield: number | null;
  week52High: number | null;
  week52Low: number | null;
  fiscalYear: string | null;
  revenue: number | null;
  netProfit: number | null;
  operatingCashFlow: number | null;
  capex: number | null;
};

type RatiosResponse = {
  as_of_date?: string;
  price?: number;
  pe_ratio?: number;
  pb_ratio?: number;
  roe?: number;
  roce?: number;
  dividend_yield?: number;
  week_52_high?: number;
  week_52_low?: number;
};

type FinancialsResponse = {
  fiscal_year?: string;
  revenue?: number;
  net_profit?: number;
  cash_flow_operating?: number;
  capex?: number;
};

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function firstRecord<T>(payload: T[] | { data?: T[] }): T | null {
  if (Array.isArray(payload)) return payload[0] ?? null;
  return payload.data?.[0] ?? null;
}

async function bharatStockFetch<T>(path: string): Promise<T> {
  const apiKey = process.env.BHARATSTOCK_API_KEY;

  if (!apiKey) throw new Error("BHARATSTOCK_API_KEY is not configured.");

  const response = await fetch(`${BHARATSTOCK_BASE_URL}${path}`, {
    headers: { "X-API-Key": apiKey },
    next: { revalidate: 86_400 },
  });

  if (!response.ok) {
    throw new Error(`BharatStock request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

export async function getInvestorSnapshot(symbol: string): Promise<InvestorSnapshot> {
  const safeSymbol = symbol.trim().toUpperCase();
  if (!/^[A-Z0-9&-]+$/.test(safeSymbol)) {
    throw new Error("Invalid NSE symbol.");
  }

  const ticker = encodeURIComponent(safeSymbol);
  const [ratiosPayload, financialsPayload] = await Promise.all([
    bharatStockFetch<RatiosResponse>(`/v1/stocks/${ticker}/ratios`),
    bharatStockFetch<FinancialsResponse[] | { data?: FinancialsResponse[] }>(
      `/v1/stocks/${ticker}/financials?period_type=annual&page=1&page_size=1`
    ),
  ]);
  const financials = firstRecord(financialsPayload);

  return {
    symbol: safeSymbol,
    asOf: ratiosPayload.as_of_date ?? null,
    price: asNumber(ratiosPayload.price),
    peRatio: asNumber(ratiosPayload.pe_ratio),
    pbRatio: asNumber(ratiosPayload.pb_ratio),
    roe: asNumber(ratiosPayload.roe),
    roce: asNumber(ratiosPayload.roce),
    dividendYield: asNumber(ratiosPayload.dividend_yield),
    week52High: asNumber(ratiosPayload.week_52_high),
    week52Low: asNumber(ratiosPayload.week_52_low),
    fiscalYear: financials?.fiscal_year ?? null,
    revenue: asNumber(financials?.revenue),
    netProfit: asNumber(financials?.net_profit),
    operatingCashFlow: asNumber(financials?.cash_flow_operating),
    capex: asNumber(financials?.capex),
  };
}

export async function searchBharatStockCompanies(query: string): Promise<SearchCompany[]> {
  const url = new URL("/v1/stocks", BHARATSTOCK_BASE_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("page", "1");
  url.searchParams.set("page_size", "20");
  url.searchParams.set("active_only", "true");

  const payload = await bharatStockFetch<BharatStockListResponse>(
    `${url.pathname}?${url.searchParams.toString()}`
  );

  return payload.data
    .filter((company) => company.exchange === "NSE" && company.is_active)
    .slice(0, 20)
    .map((company) => ({
      symbol: company.symbol,
      name: company.company_name,
      exchange: "NSE",
    }));
}
