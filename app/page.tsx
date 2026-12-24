"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import StockIdeaCard from "@/components/StockIdeaCard";
import ReportAnalyzer from "@/components/ReportAnalyzer";
import MarketTickerStrip from "@/components/MarketTickerStrip";
import Link from "next/link";
import { readIdeasCache, writeIdeasCache } from "@/lib/ideas-cache";
import type { StockIdea } from "@/types/idea";

type Company = {
  symbol: string;
  name: string;
  exchange: "NSE";
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [ideas, setIdeas] = useState<StockIdea[]>([]);
  const [ideasLoading, setIdeasLoading] = useState(true);
  const [ideasFailed, setIdeasFailed] = useState(false);
  const inputId = useId();
  const requestRef = useRef<AbortController | null>(null);
  const lastSearchRef = useRef<{ query: string; companies: Company[] } | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function loadIdeas() {
      const cachedIdeas = readIdeasCache();
      if (cachedIdeas) {
        setIdeas(cachedIdeas);
        setIdeasLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/ideas");
        if (!response.ok) throw new Error("Could not load stock ideas.");
        const data = (await response.json()) as { ideas: StockIdea[] };
        if (!cancelled) {
          const nextIdeas = data.ideas ?? [];
          setIdeas(nextIdeas);
          writeIdeasCache(nextIdeas);
        }
      } catch {
        // The rest of the landing page still works without the feed.
        if (!cancelled) setIdeasFailed(true);
      } finally {
        if (!cancelled) setIdeasLoading(false);
      }
    }

    void loadIdeas();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const normalizedQuery = query.trim();
    requestRef.current?.abort();

    if (normalizedQuery.length < 3) {
      return;
    }

    const previousSearch = lastSearchRef.current;
    if (previousSearch && normalizedQuery.startsWith(previousSearch.query)) {
      const matches = previousSearch.companies.filter((company) =>
        `${company.symbol} ${company.name}`.toLocaleLowerCase("en-IN").includes(normalizedQuery)
      );

      if (matches.length > 0) {
        const timeoutId = window.setTimeout(() => {
          setCompanies(matches.slice(0, 8));
          setActiveIndex(-1);
          setIsOpen(true);
        }, 0);

        return () => window.clearTimeout(timeoutId);
      }
    }

    const controller = new AbortController();
    requestRef.current = controller;
    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch(`/api/companies?q=${encodeURIComponent(normalizedQuery)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not search NSE companies.");

        const data = (await response.json()) as { companies: Company[] };
        lastSearchRef.current = { query: normalizedQuery, companies: data.companies };
        setCompanies(data.companies.slice(0, 8));
        setActiveIndex(-1);
        setIsOpen(true);
      } catch (searchError) {
        if (searchError instanceof DOMException && searchError.name === "AbortError") return;
        setCompanies([]);
        setError("Could not load NSE companies. Please try again.");
        setIsOpen(true);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 500);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query]);

  const selectCompany = (company: Company) => {
    setQuery(company.name);
    setIsOpen(false);
    router.push(`/company/${encodeURIComponent(company.symbol)}`);
  };

  const handleSearch = () => {
    if (activeIndex >= 0 && companies[activeIndex]) {
      selectCompany(companies[activeIndex]);
    } else {
      setIsOpen(query.trim().length >= 3);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-950 px-6 pb-16 pt-16 text-white">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
        <h1 className="text-6xl font-bold">EquityLens</h1>

        <p className="mt-4 text-zinc-400">AI-powered Equity Research</p>
        <Link
          href="/philosophies"
          className="mt-5 rounded-full border border-blue-500/50 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-300 transition hover:bg-blue-500/20"
        >
          Explore investor philosophies →
        </Link>

        <div className="relative mt-8 w-full max-w-xl">
          <label htmlFor={inputId} className="sr-only">
            Search NSE-listed companies
          </label>
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-controls={`${inputId}-results`}
            aria-expanded={isOpen}
            aria-activedescendant={activeIndex >= 0 ? `${inputId}-option-${activeIndex}` : undefined}
            placeholder="Search NSE stocks — type at least 3 letters"
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);

              if (nextQuery.trim().length < 3) {
                setCompanies([]);
                setActiveIndex(-1);
                setIsOpen(false);
                setIsLoading(false);
                setError("");
              }
            }}
            onFocus={() => query.trim().length >= 3 && setIsOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                if (companies.length === 0) return;
                event.preventDefault();
                setIsOpen(true);
                setActiveIndex((index) => Math.min(index + 1, companies.length - 1));
              }
              if (event.key === "ArrowUp") {
                if (companies.length === 0) return;
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                handleSearch();
              }
              if (event.key === "Escape") setIsOpen(false);
            }}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-4 text-lg outline-none transition focus:border-blue-500"
          />

          {isOpen && (
            <div
              id={`${inputId}-results`}
              role="listbox"
              className="absolute z-10 mt-2 w-full overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl shadow-black/40"
            >
              {isLoading ? (
                <p className="px-5 py-4 text-sm text-zinc-400">Searching NSE companies...</p>
              ) : error ? (
                <p className="px-5 py-4 text-sm text-amber-400">{error}</p>
              ) : companies.length === 0 ? (
                <p className="px-5 py-4 text-sm text-zinc-400">
                  No NSE company found for “{query.trim()}”.
                </p>
              ) : (
                companies.map((company, index) => (
                  <button
                    key={company.symbol}
                    id={`${inputId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === index}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectCompany(company)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition ${
                      activeIndex === index ? "bg-zinc-800" : "hover:bg-zinc-800"
                    }`}
                  >
                    <span>
                      <span className="block font-medium text-white">{company.name}</span>
                      <span className="mt-0.5 block text-sm text-zinc-400">{company.symbol}</span>
                    </span>
                    <span className="rounded border border-blue-500/50 bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-300">
                      {company.exchange}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <p className="mt-3 text-sm text-zinc-500">Search from the NSE company catalog.</p>
      </div>

      <MarketTickerStrip />

      <ReportAnalyzer />

      <section className="mx-auto mt-16 w-full max-w-3xl">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold">Stock ideas</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Curated theses distilled from research links.
          </p>
        </div>

        {ideasLoading ? (
          <p className="text-sm text-zinc-500">Loading ideas...</p>
        ) : ideasFailed ? (
          <p
            role="alert"
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-5 py-8 text-center text-sm text-amber-400"
          >
            Stock ideas can&apos;t be loaded right now. Please try again later.
          </p>
        ) : ideas.length === 0 ? (
          <p className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-5 py-8 text-center text-sm text-zinc-500">
            No published ideas yet.
          </p>
        ) : (
          <div className="space-y-4">
            {ideas.map((idea) => (
              <StockIdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
