export type StockIdea = {
  id: string;
  sourceUrl: string;
  sourceLabel: string;
  company: string;
  symbol: string | null;
  thesis: string;
  tailwinds: string[];
  headwinds: string[];
  valuation: {
    pe: string | null;
    pb: string | null;
    marketCap: string | null;
    other: string[];
  };
  catalysts: string[];
  confidence: "Low" | "Medium" | "High";
  createdAt: string;
};
