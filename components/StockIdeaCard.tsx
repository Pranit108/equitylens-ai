import Link from "next/link";
import type { StockIdea } from "@/types/idea";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function StockIdeaCard({ idea }: { idea: StockIdea }) {
  const valuationBits = [
    idea.valuation.pe ? `P/E ${idea.valuation.pe}` : null,
    idea.valuation.pb ? `P/B ${idea.valuation.pb}` : null,
    idea.valuation.marketCap ? `MCap ${idea.valuation.marketCap}` : null,
    ...idea.valuation.other,
  ].filter(Boolean) as string[];

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 text-left">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {idea.symbol ? (
              <Link
                href={`/company/${encodeURIComponent(idea.symbol)}`}
                className="rounded border border-blue-500/40 bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-300 transition hover:bg-blue-500/20"
              >
                {idea.symbol}
              </Link>
            ) : null}
            <span className="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400">
              {idea.sourceLabel}
            </span>
            <span className="text-xs text-zinc-500">{formatDate(idea.createdAt)}</span>
          </div>
          <h3 className="mt-2 text-xl font-semibold text-white">{idea.company}</h3>
        </div>
        <span
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            idea.confidence === "High"
              ? "bg-emerald-500/15 text-emerald-300"
              : idea.confidence === "Low"
                ? "bg-amber-500/15 text-amber-300"
                : "bg-sky-500/15 text-sky-300"
          }`}
        >
          {idea.confidence} confidence
        </span>
      </div>

      <p className="leading-7 text-zinc-300">{idea.thesis}</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <h4 className="mb-2 text-sm font-semibold text-emerald-400">Tailwinds</h4>
          <ul className="space-y-2 text-sm text-zinc-400">
            {idea.tailwinds.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold text-rose-400">Headwinds</h4>
          <ul className="space-y-2 text-sm text-zinc-400">
            {idea.headwinds.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {valuationBits.length > 0 ? (
        <div className="mt-5">
          <h4 className="mb-2 text-sm font-semibold text-zinc-200">Valuation</h4>
          <div className="flex flex-wrap gap-2">
            {valuationBits.map((bit) => (
              <span
                key={bit}
                className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300"
              >
                {bit}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {idea.catalysts.length > 0 ? (
        <div className="mt-5">
          <h4 className="mb-2 text-sm font-semibold text-zinc-200">Catalysts</h4>
          <ul className="space-y-1.5 text-sm text-zinc-400">
            {idea.catalysts.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <a
        href={idea.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-block text-sm text-blue-400 transition hover:text-blue-300"
      >
        View source →
      </a>
    </article>
  );
}
