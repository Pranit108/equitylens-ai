"use client";

import { useEffect, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  computeEma,
  type ChartRange,
  type YahooChartSeries,
} from "@/lib/yahoo-chart";

const RANGES: Array<{ id: ChartRange; label: string }> = [
  { id: "1mo", label: "1M" },
  { id: "3mo", label: "3M" },
  { id: "6mo", label: "6M" },
  { id: "1y", label: "1Y" },
  { id: "5y", label: "5Y" },
];

type ChartRow = {
  date: string;
  close: number;
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
};

function formatRupee(value: number): string {
  return `₹${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function formatAxisDate(value: string, range: ChartRange): string {
  const date = new Date(`${value}T00:00:00`);
  if (range === "5y" || range === "1y") {
    return date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function StockChart({ company }: { company: string }) {
  const [range, setRange] = useState<ChartRange>("1y");
  const [showEma20, setShowEma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showEma200, setShowEma200] = useState(true);
  const [series, setSeries] = useState<YahooChartSeries | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/chart/${encodeURIComponent(company)}?range=${range}`,
          { signal: controller.signal }
        );
        const data = (await response.json()) as {
          series?: YahooChartSeries;
          error?: string;
        };

        if (!response.ok || !data.series) {
          throw new Error(data.error || "Could not load chart.");
        }

        setSeries(data.series);
      } catch (loadError) {
        if (loadError instanceof DOMException && loadError.name === "AbortError") {
          return;
        }
        console.error(loadError);
        setSeries(null);
        setError("Could not load chart data for this symbol.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [company, range]);

  const closes = series?.points.map((point) => point.close) ?? [];
  const ema20 = computeEma(closes, 20);
  const ema50 = computeEma(closes, 50);
  const ema200 = computeEma(closes, 200);

  const rows: ChartRow[] =
    series?.points.map((point, index) => ({
      date: point.date,
      close: point.close,
      ema20: ema20[index] ?? null,
      ema50: ema50[index] ?? null,
      ema200: ema200[index] ?? null,
    })) ?? [];

  const latest = rows.at(-1);

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 px-4 py-3">
        <div>
          <h2 className="text-lg font-semibold">Price chart</h2>
          <p className="text-xs text-zinc-500">
            Yahoo Finance · daily closes · EMA overlays
          </p>
          {latest && (
            <p className="mt-2 text-sm text-zinc-300">
              {formatRupee(latest.close)}
              <span className="ml-2 text-xs text-zinc-500">{latest.date}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap justify-end gap-1">
            {RANGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  range === item.id
                    ? "bg-blue-600 text-white"
                    : "border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-1">
            {(
              [
                ["EMA 20", showEma20, setShowEma20],
                ["EMA 50", showEma50, setShowEma50],
                ["EMA 200", showEma200, setShowEma200],
              ] as const
            ).map(([label, active, setActive]) => (
              <button
                key={label}
                type="button"
                onClick={() => setActive(!active)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border border-zinc-500 bg-zinc-800 text-white"
                    : "border border-zinc-800 text-zinc-500 hover:border-zinc-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative h-[420px] w-full px-2 py-3 sm:h-[520px] sm:px-4">
        {loading && (
          <p className="absolute inset-0 z-10 flex items-center justify-center text-sm text-zinc-500">
            Loading chart...
          </p>
        )}

        {!loading && error && (
          <p className="absolute inset-0 z-10 flex items-center justify-center px-6 text-center text-sm text-amber-400">
            {error}
          </p>
        )}

        {!loading && !error && rows.length > 0 && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="closeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => formatAxisDate(value, range)}
                minTickGap={28}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={{ stroke: "#3f3f46" }}
                tickLine={false}
              />
              <YAxis
                domain={["auto", "auto"]}
                tickFormatter={(value: number) =>
                  new Intl.NumberFormat("en-IN", {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(value)
                }
                width={56}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#09090b",
                  border: "1px solid #3f3f46",
                  borderRadius: 8,
                }}
                labelStyle={{ color: "#a1a1aa" }}
                formatter={(value, name) => [
                  typeof value === "number" ? formatRupee(value) : "—",
                  String(name),
                ]}
                labelFormatter={(label) => String(label)}
              />
              <Legend wrapperStyle={{ color: "#a1a1aa", fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="close"
                name="Close"
                stroke="#3b82f6"
                fill="url(#closeFill)"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {showEma20 && (
                <Line
                  type="monotone"
                  dataKey="ema20"
                  name="EMA 20"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}
              {showEma50 && (
                <Line
                  type="monotone"
                  dataKey="ema50"
                  name="EMA 50"
                  stroke="#22c55e"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}
              {showEma200 && (
                <Line
                  type="monotone"
                  dataKey="ema200"
                  name="EMA 200"
                  stroke="#e879f9"
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
