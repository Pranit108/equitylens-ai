"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import ResearchChat from "@/components/ResearchChat";
import ResearchPulse from "@/components/ResearchPulse";
import InvestorSnapshot from "@/components/InvestorSnapshot";
import StockChart from "@/components/StockChart";
import { formatAiError, postAi } from "@/lib/fetch-ai";
import { readResearchCache, writeResearchCache } from "@/lib/research-cache";
import Link from "next/link";

export default function CompanyPage() {
  const params = useParams();
  const company = decodeURIComponent(params.company as string);

  const [questions, setQuestions] = useState<string[]>([]);
  const [questionsError, setQuestionsError] = useState("");
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("");

  async function loadSuggestedQuestions(force = false) {
    setQuestionsError("");

    const cachedQuestions = readResearchCache<string[]>(company, "questions");
    if (cachedQuestions && !force) {
      setQuestions(cachedQuestions);
      return;
    }

    setQuestionsLoading(true);

    try {
      const { ok, data } = await postAi("/api/ai", {
        company,
        question: "Generate an overview and 8 suggested investor questions.",
      });

      if (!ok || !data.text) {
        setQuestionsError(formatAiError(data));
        return;
      }

      const cleaned = data.text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      const parsed = JSON.parse(cleaned) as { questions?: string[] };
      const nextQuestions = parsed.questions ?? [];
      setQuestions(nextQuestions);
      writeResearchCache(company, "questions", nextQuestions);
    } catch (error) {
      console.error(error);
      setQuestionsError("Failed to generate suggested questions.");
    } finally {
      setQuestionsLoading(false);
    }
  }


  return (
    <main className="min-h-screen bg-zinc-950 text-white p-10">
      <h1 className="text-5xl font-bold mb-8 capitalize">
        {company}
      </h1>

      {/*<div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-xl font-semibold mb-4">
          AI Summary
        </h2>

        <p className="text-zinc-300 whitespace-pre-wrap">
          {summary}
        </p>
      </div>*/}
      <Link
         href={`/company/${encodeURIComponent(company)}/graph`}
         className="rounded-xl border border-blue-500 bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-500"
       >
         View Relationship Graph
       </Link>

      <ResearchPulse
        company={company}
        onTopicClick={setSelectedTopic}
         />

      <StockChart company={company} />

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Suggested Questions</h2>
          <button
            type="button"
            onClick={() => loadSuggestedQuestions(questions.length > 0)}
            disabled={questionsLoading}
            className="rounded-lg border border-blue-500 px-4 py-2 text-sm font-medium text-blue-300 transition hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {questionsLoading ? "Generating..." : questions.length ? "Regenerate questions" : "Generate questions"}
          </button>
        </div>

        {questionsError ? (
          <p className="text-sm text-amber-400">{questionsError}</p>
        ) : questionsLoading ? (
          <p className="text-sm text-zinc-500">Generating suggested questions...</p>
        ) : questions.length === 0 ? (
          <p className="text-sm text-zinc-500">Generate investor questions when you are ready.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {questions.map((question, index) => (
              <button
                key={index}
                onClick={() => setSelectedTopic(question)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800 transition"
              >
                {question}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <ResearchChat company={company} initialPrompt={selectedTopic} />
        <InvestorSnapshot company={company} onMetricClick={setSelectedTopic} />
      </div>
    </main>
  );
}
