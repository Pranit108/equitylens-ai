"use client";

import { useState } from "react";
import { readResearchCache, writeResearchCache } from "@/lib/research-cache";

type Snapshot = {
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

function valueOrDash(value: string | null): string {
  return value ?? "—";
}

function formatCurrency(value: number | null): string | null {
  if (value === null) return null;
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value)}`;
}

function formatCrores(value: number | null): string | null {
  if (value === null) return null;
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)} Cr`;
}

function formatRatio(value: number | null, suffix = "x"): string | null {
  return value === null ? null : `${value.toFixed(1)}${suffix}`;
}

function formatPercent(value: number | null): string | null {
  return value === null ? null : `${value.toFixed(1)}%`;
}

export default function InvestorSnapshot({
  company,
  onMetricClick,
}: {
  company: string;
  onMetricClick: (question: string) => void;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadSnapshot() {
    const cached = readResearchCache<Snapshot>(company, "investor-snapshot");
    if (cached) {
      setSnapshot(cached);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/metrics/${encodeURIComponent(company)}`);
      const data = (await response.json()) as { snapshot?: Snapshot; error?: string };
      if (!response.ok || !data.snapshot) throw new Error(data.error ?? "Could not load snapshot.");

      setSnapshot(data.snapshot);
      writeResearchCache(company, "investor-snapshot", data.snapshot, 86_400_000);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load snapshot.");
    } finally {
      setLoading(false);
    }
  }

  const metrics = snapshot
    ? [
        ["Price", formatCurrency(snapshot.price)],
        ["P/E", formatRatio(snapshot.peRatio)],
        ["P/B", formatRatio(snapshot.pbRatio)],
        ["ROE", formatPercent(snapshot.roe)],
        ["ROCE", formatPercent(snapshot.roce)],
        ["Dividend yield", formatPercent(snapshot.dividendYield)],
        ["Revenue", formatCrores(snapshot.revenue)],
        ["Net profit", formatCrores(snapshot.netProfit)],
        ["Operating cash flow", formatCrores(snapshot.operatingCashFlow)],
        ["Capex", formatCrores(snapshot.capex)],
      ]
    : [];

  return (
    <aside className="mt-10 h-fit rounded-2xl border border-zinc-800 bg-zinc-900 p-5 xl:sticky xl:top-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Investor Snapshot</h2>
          <p className="mt-1 text-sm text-zinc-400">{company} · NSE</p>
        </div>
        <span className="rounded border border-blue-500/50 bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-300">
          EOD
        </span>
      </div>

      {!snapshot && !loading && !error && (
        <div className="mt-5">
          <p className="text-sm leading-6 text-zinc-400">
            Load valuation, profitability, and annual financial metrics when you need them.
          </p>
          <button
            type="button"
            onClick={loadSnapshot}
            className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium transition hover:bg-blue-500"
          >
            Load snapshot · 2 API requests
          </button>
        </div>
      )}

      {loading && <p className="mt-5 text-sm text-zinc-400">Loading snapshot...</p>}

      {error && (
        <div className="mt-5">
          <p className="text-sm text-amber-400">{error}</p>
          <button type="button" onClick={loadSnapshot} className="mt-3 text-sm text-blue-300 hover:text-blue-200">
            Try again
          </button>
        </div>
      )}

      {snapshot && (
        <div className="mt-5 space-y-5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-sm text-zinc-400">Latest close</p>
            <p className="mt-1 text-2xl font-semibold">{valueOrDash(formatCurrency(snapshot.price))}</p>
            <p className="mt-2 text-xs text-zinc-500">As of {valueOrDash(snapshot.asOf)}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {metrics.map(([label, value]) => (
              <button
                key={label ?? "metric"}
                type="button"
                onClick={() => {
                  if (label) onMetricClick(`Explain ${label.toLowerCase()} for ${company}.`);
                }}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-left transition hover:border-blue-500 hover:bg-zinc-800"
              >
                <span className="block text-xs text-zinc-500">{label ?? "Metric"}</span>
                <span className="mt-1 block text-sm font-medium text-white">{valueOrDash(value)}</span>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
            <p className="font-medium">52-week range</p>
            <p className="mt-1 text-zinc-400">
              {valueOrDash(formatCurrency(snapshot.week52Low))} – {valueOrDash(formatCurrency(snapshot.week52High))}
            </p>
            <p className="mt-3 text-xs text-zinc-500">Financials: {valueOrDash(snapshot.fiscalYear)}</p>
          </div>
        </div>
      )}
    </aside>
  );
}
