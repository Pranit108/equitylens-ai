"use client";

import { useEffect, useState } from "react";
import type { MarketTicker } from "@/lib/market-tickers";

function formatValue(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

export default function MarketTickerStrip() {
  const [tickers, setTickers] = useState<MarketTicker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadTickers() {
      try {
        const response = await fetch("/api/market/tickers");
        if (!response.ok) return;
        const data = (await response.json()) as { tickers?: MarketTicker[] };
        if (!cancelled) setTickers(data.tickers ?? []);
      } catch {
        // The ticker strip is decorative and should not affect the search experience.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadTickers();
    const intervalId = window.setInterval(loadTickers, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <section className="mx-auto mt-10 w-full max-w-5xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/80">
      <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
          Live market watch
        </span>
        <span className="ml-auto text-xs text-zinc-600">Updates every minute</span>
      </div>

      <div className="relative min-h-24 overflow-hidden p-3">
        {loading && <div className="flex items-center px-3 text-sm text-zinc-500">Loading market data...</div>}
        {!loading && tickers.length === 0 && (
          <div className="flex items-center px-3 text-sm text-zinc-500">Market data unavailable right now.</div>
        )}
        {tickers.length > 0 && (
          <div className="ticker-marquee">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                aria-hidden={copy === 1}
                className="ticker-track flex shrink-0 gap-3 pr-3"
              >
                {tickers.map((ticker) => {
                  const positive = ticker.change >= 0;
                  return (
                    <div
                      key={`${copy}-${ticker.symbol}`}
                      className="w-44 shrink-0 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-zinc-500">{ticker.label}</span>
                        <span className={`text-[10px] uppercase ${positive ? "text-emerald-400" : "text-rose-400"}`}>
                          {positive ? "up" : "down"}
                        </span>
                      </div>
                      <p className="mt-2 text-lg font-semibold text-white">{formatValue(ticker.value)}</p>
                      <p className={`mt-1 text-xs ${positive ? "text-emerald-400" : "text-rose-400"}`}>
                        {positive ? "+" : ""}{formatValue(ticker.change)} ({positive ? "+" : ""}{ticker.changePercent.toFixed(2)}%)
                      </p>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
