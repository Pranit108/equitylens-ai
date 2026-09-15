"use client";

import { useState } from "react";
import { formatAiError } from "@/lib/fetch-ai";

type AnalysisItem = { title: string; detail: string };

type ReportAnalysis = {
  title: string;
  summary: string;
  investmentThesis: string;
  keyDrivers: AnalysisItem[];
  risks: AnalysisItem[];
  catalysts: string[];
  redFlags: string[];
  valuationView: string;
  confidence: "Low" | "Medium" | "High";
  confidenceReason: string;
  disclaimer: string;
};

function listOrFallback(values: string[]) {
  return values.length > 0 ? values : ["Not stated in the report."];
}

export default function ReportAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<ReportAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyzeReport() {
    if (!file) return;

    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/report/analyze", { method: "POST", body: formData });
      const data = (await response.json()) as { analysis?: ReportAnalysis; error?: string };

      if (!response.ok || !data.analysis) {
        throw new Error(formatAiError(data));
      }

      setAnalysis(data.analysis);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not analyze the report.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto mt-16 w-full max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Analyze a research report</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Upload a PDF and get an AI-assisted investment thesis, summary, drivers, and risks.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex-1 cursor-pointer rounded-lg border border-dashed border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-zinc-300 hover:border-blue-500">
          <span className="block truncate">{file ? file.name : "Choose a PDF research report"}</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setAnalysis(null);
              setError("");
            }}
          />
        </label>
        <button
          type="button"
          onClick={analyzeReport}
          disabled={!file || loading}
          className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Analyzing report..." : "Analyze report"}
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">PDF only, maximum 10 MB. Do not upload confidential documents.</p>

      {error && <p className="mt-5 rounded-lg border border-red-900 bg-red-950/20 p-4 text-sm text-red-200">{error}</p>}

      {analysis && (
        <div className="mt-6 space-y-5">
          <div className="rounded-xl border border-blue-900 bg-blue-950/20 p-5">
            <p className="text-xs uppercase tracking-wide text-blue-300">Investment thesis</p>
            <h3 className="mt-2 text-xl font-semibold">{analysis.title}</h3>
            <p className="mt-3 leading-7 text-zinc-300">{analysis.investmentThesis}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="font-semibold">Report summary</h3>
            <p className="mt-2 leading-7 text-zinc-300">{analysis.summary}</p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <AnalysisList title="Key drivers" items={analysis.keyDrivers} />
            <AnalysisList title="Risks" items={analysis.risks} />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <StringList title="Catalysts" items={analysis.catalysts} />
            <StringList title="Red flags" items={analysis.redFlags} />
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="font-semibold">Valuation view</h3>
            <p className="mt-2 text-zinc-300">{analysis.valuationView}</p>
            <p className="mt-4 text-sm text-zinc-500">
              Confidence: <span className="text-zinc-300">{analysis.confidence}</span> — {analysis.confidenceReason}
            </p>
            <p className="mt-4 border-t border-zinc-800 pt-4 text-xs text-zinc-500">{analysis.disclaimer}</p>
          </div>
        </div>
      )}
    </section>
  );
}

function AnalysisList({ title, items }: { title: string; items: AnalysisItem[] }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-3 space-y-3">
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
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-400">
        {listOrFallback(items).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
      </ul>
    </div>
  );
}
