"use client";

import { useEffect, useState, type FormEvent } from "react";
import StockIdeaCard from "@/components/StockIdeaCard";
import { readIdeasCache, writeIdeasCache } from "@/lib/ideas-cache";
import type { StockIdea } from "@/types/idea";

const SECRET_KEY = "equitylens-admin-secret";

export default function AdminIdeasPage() {
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [ideas, setIdeas] = useState<StockIdea[]>([]);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const cachedIdeas = readIdeasCache();
    if (cachedIdeas) {
      Promise.resolve().then(() => {
        setIdeas(cachedIdeas);
        setListLoading(false);
      });
      return;
    }

    fetch("/api/ideas")
      .then(async (res) => {
        const data = (await res.json()) as { ideas?: StockIdea[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? "Failed to load ideas.");
        const nextIdeas = data.ideas ?? [];
        setIdeas(nextIdeas);
        writeIdeasCache(nextIdeas);
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : "Failed to load ideas.");
      })
      .finally(() => setListLoading(false));
  }, []);

  async function publishIdea(event: FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    setLoading(true);

    window.localStorage.setItem(SECRET_KEY, secret);

    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as {
        idea?: StockIdea;
        error?: string;
        retryAfterSeconds?: number;
      };

      if (!res.ok) {
        const retry = data.retryAfterSeconds
          ? ` Retry in about ${data.retryAfterSeconds}s.`
          : "";
        throw new Error(`${data.error ?? "Publish failed."}${retry}`);
      }

      if (data.idea) {
        const nextIdeas = [data.idea, ...ideas.filter((i) => i.id !== data.idea!.id)];
        setIdeas(nextIdeas);
        writeIdeasCache(nextIdeas);
      }
      setUrl("");
      setStatus("Idea published to the front page.");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Publish failed.");
    } finally {
      setLoading(false);
    }
  }

  async function removeIdea(id: string) {
    setError("");
    try {
      const res = await fetch(`/api/ideas/${id}`, {
        method: "DELETE",
        headers: { "x-admin-secret": secret },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Delete failed.");
      const nextIdeas = ideas.filter((idea) => idea.id !== id);
      setIdeas(nextIdeas);
      writeIdeasCache(nextIdeas);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Delete failed.");
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-10 text-white">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-sm text-zinc-500">Curator only — not linked from the public UI</p>
        <h1 className="mt-2 text-3xl font-bold">Publish stock ideas</h1>
        <p className="mt-2 text-zinc-400">
          Paste a Substack, Reddit, X, or article URL. AI turns it into a card on the front page.
        </p>

        <form onSubmit={publishIdea} className="mt-8 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div>
            <label htmlFor="admin-secret" className="mb-1.5 block text-sm text-zinc-400">
              Admin secret
            </label>
            <input
              id="admin-secret"
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              required
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-blue-500"
              placeholder="ADMIN_SECRET from .env.local"
            />
          </div>
          <div>
            <label htmlFor="source-url" className="mb-1.5 block text-sm text-zinc-400">
              Source URL
            </label>
            <input
              id="source-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-blue-500"
              placeholder="https://..."
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Reading & summarizing..." : "Generate & publish"}
          </button>
        </form>

        {error ? (
          <p className="mt-4 rounded-lg border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}
        {status ? (
          <p className="mt-4 rounded-lg border border-emerald-900 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
            {status}
          </p>
        ) : null}

        <section className="mt-10">
          <h2 className="text-xl font-semibold">Published ideas</h2>
          {listLoading ? (
            <p className="mt-4 text-sm text-zinc-500">Loading...</p>
          ) : ideas.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">No ideas yet.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {ideas.map((idea) => (
                <div key={idea.id} className="space-y-2">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeIdea(idea.id)}
                      className="text-xs text-rose-400 transition hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                  <StockIdeaCard idea={idea} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
