"use client";

import Link from "next/link";
import { useState } from "react";
import {
  INVESTOR_PHILOSOPHIES,
  type InvestorPhilosophy,
} from "@/lib/prompts/philosophy";

type AnalysisItem = { title: string; detail: string };
type PhilosophyAnalysis = {
  company: string;
  investor: string;
  verdict: string;
  oneLineView: string;
  whyItCouldFit: AnalysisItem[];
  whatWouldConcernThem: AnalysisItem[];
  questionsToVerify: string[];
  bottomLine: string;
  disclaimer: string;
};

export default function PhilosophiesPage() {
  const [company, setCompany] = useState("");
  const [philosophyId, setPhilosophyId] = useState(INVESTOR_PHILOSOPHIES[0].id);
  const [analysis, setAnalysis] = useState<PhilosophyAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedPhilosophy = INVESTOR_PHILOSOPHIES.find(
    (philosophy) => philosophy.id === philosophyId
  ) as InvestorPhilosophy;

  async function analyze() {
    if (!company.trim()) {
      setError("Enter a company name or ticker.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      const response = await fetch("/api/philosophies/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, philosophyId }),
      });
      const data = (await response.json()) as {
        analysis?: PhilosophyAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        throw new Error(data.error ?? "Could not generate analysis.");
      }

      setAnalysis(data.analysis);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not generate analysis.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-10 text-white">
      <div className="mx-auto w-full max-w-5xl">
        <Link href="/" className="text-sm text-blue-300 hover:text-blue-200">
          ← Back to EquityLens
        </Link>

        <div className="mt-8 max-w-3xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
            Investor lens
          </p>
          <h1 className="mt-3 text-4xl font-bold md:text-5xl">
            How would a great investor see this company?
          </h1>
          <p className="mt-4 leading-7 text-zinc-400">
            Choose an investing philosophy, enter a company, and get a structured
            explanation of what could fit the philosophy and what would need further research.
          </p>
        </div>

        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 md:p-6">
          <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">Company or ticker</span>
              <input
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void analyze();
                }}
                placeholder="e.g. TCS or Reliance Industries"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-blue-500"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">Investor philosophy</span>
              <select
                value={philosophyId}
                onChange={(event) => setPhilosophyId(event.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-blue-500"
              >
                {INVESTOR_PHILOSOPHIES.map((philosophy) => (
                  <option key={philosophy.id} value={philosophy.id}>
                    {philosophy.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => void analyze()}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Analyze company"}
            </button>
          </div>

          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-sm font-medium text-zinc-200">{selectedPhilosophy.name}&apos;s lens</p>
            <p className="mt-1 text-sm text-zinc-500">{selectedPhilosophy.style}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedPhilosophy.principles.map((principle) => (
                <span key={principle} className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400">
                  {principle}
                </span>
              ))}
            </div>
          </div>
        </section>

        {error && (
          <p className="mt-5 rounded-lg border border-red-900 bg-red-950/20 p-4 text-sm text-red-200">
            {error}
          </p>
        )}

        {analysis && (
          <section className="mt-8 space-y-5">
            <div className="rounded-2xl border border-blue-900 bg-blue-950/20 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-blue-300">{analysis.investor}&apos;s view of</p>
                  <h2 className="mt-1 text-3xl font-bold">{analysis.company}</h2>
                </div>
                <span className="rounded-full border border-blue-500/50 bg-blue-500/10 px-3 py-1 text-sm text-blue-200">
                  {analysis.verdict}
                </span>
              </div>
              <p className="mt-5 text-lg leading-8 text-zinc-200">{analysis.oneLineView}</p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <AnalysisList title="Why it could fit" items={analysis.whyItCouldFit} positive />
              <AnalysisList title="What would concern them" items={analysis.whatWouldConcernThem} />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <StringList title="Questions to verify" items={analysis.questionsToVerify} />
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <h3 className="font-semibold">Bottom line</h3>
                <p className="mt-3 leading-7 text-zinc-300">{analysis.bottomLine}</p>
              </div>
            </div>

            <p className="text-xs leading-5 text-zinc-500">{analysis.disclaimer}</p>
          </section>
        )}
      </div>
    </main>
  );
}

function AnalysisList({
  title,
  items,
  positive = false,
}: {
  title: string;
  items: AnalysisItem[];
  positive?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <h3 className={positive ? "font-semibold text-emerald-300" : "font-semibold text-rose-300"}>
        {title}
      </h3>
      <div className="mt-4 space-y-4">
        {items.map((item, index) => (
          <div key={`${item.title}-${index}`}>
            <p className="font-medium text-zinc-200">{item.title}</p>
            <p className="mt-1 text-sm leading-6 text-zinc-400">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function StringList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <h3 className="font-semibold text-amber-300">{title}</h3>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-400">
        {items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
      </ul>
    </div>
  );
}
