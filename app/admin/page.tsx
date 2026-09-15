"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { StockIdea } from "@/types/idea";

type Health = {
  services: Record<string, boolean>;
  environment: string;
  checkedAt: string;
};

const SECRET_KEY = "equitylens-admin-secret";

export default function AdminDashboardPage() {
  const [secret, setSecret] = useState("");
  const [ideas, setIdeas] = useState<StockIdea[]>([]);
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(SECRET_KEY);
    if (saved) {
      Promise.resolve().then(() => {
        setSecret(saved);
        void loadDashboard(saved);
      });
    }
    // The saved secret is intentionally loaded once when the dashboard mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadDashboard(adminSecret = secret) {
    if (!adminSecret) {
      setError("Enter the admin secret to access the dashboard.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const headers = { "x-admin-secret": adminSecret };
      const [healthResponse, ideasResponse] = await Promise.all([
        fetch("/api/admin/health", { headers }),
        fetch("/api/ideas"),
      ]);
      const healthData = (await healthResponse.json()) as Health & { error?: string };
      const ideasData = (await ideasResponse.json()) as { ideas?: StockIdea[]; error?: string };

      if (!healthResponse.ok) {
        throw new Error(healthData.error ?? "Unauthorized.");
      }
      if (!ideasResponse.ok) {
        throw new Error(ideasData.error ?? "Could not load ideas.");
      }

      window.localStorage.setItem(SECRET_KEY, adminSecret);
      setAuthenticated(true);
      setHealth(healthData);
      setIdeas(ideasData.ideas ?? []);
    } catch (dashboardError) {
      setAuthenticated(false);
      setHealth(null);
      setError(dashboardError instanceof Error ? dashboardError.message : "Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  const stats = useMemo(() => {
    const confidence = ideas.reduce(
      (counts, idea) => {
        counts[idea.confidence] += 1;
        return counts;
      },
      { Low: 0, Medium: 0, High: 0 }
    );

    return {
      total: ideas.length,
      companies: new Set(ideas.map((idea) => idea.company)).size,
      highConfidence: confidence.High,
      latest: ideas[0]?.createdAt,
    };
  }, [ideas]);

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
          <Link href="/" className="text-sm text-blue-300 hover:text-blue-200">← Back to EquityLens</Link>
          <p className="mt-8 text-sm uppercase tracking-[0.2em] text-blue-400">Private workspace</p>
          <h1 className="mt-2 text-3xl font-bold">Admin dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Manage published research and monitor configured services.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void loadDashboard();
            }}
          >
            <label className="block">
              <span className="mb-2 block text-sm text-zinc-400">Admin secret</span>
              <input
                type="password"
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
                required
                autoFocus
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-blue-500"
                placeholder="ADMIN_SECRET"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? "Checking access..." : "Enter dashboard"}
            </button>
          </form>
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-8 text-white">
      <div className="mx-auto w-full max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/" className="text-sm text-blue-300 hover:text-blue-200">← EquityLens</Link>
            <p className="mt-6 text-sm uppercase tracking-[0.2em] text-blue-400">Control center</p>
            <h1 className="mt-2 text-4xl font-bold">Admin dashboard</h1>
            <p className="mt-2 text-zinc-400">Your research workspace at a glance.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/ideas" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-900">
              Manage ideas
            </Link>
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(SECRET_KEY);
                setAuthenticated(false);
                setSecret("");
              }}
              className="rounded-lg border border-rose-900 px-4 py-2 text-sm text-rose-300 hover:bg-rose-950/30"
            >
              Sign out
            </button>
          </div>
        </header>

        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Published ideas" value={String(stats.total)} accent="blue" />
          <StatCard label="Companies covered" value={String(stats.companies)} accent="violet" />
          <StatCard label="High confidence" value={String(stats.highConfidence)} accent="emerald" />
          <StatCard
            label="Latest publish"
            value={stats.latest ? new Date(stats.latest).toLocaleDateString("en-IN") : "—"}
            accent="amber"
          />
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Recent research</h2>
                <p className="mt-1 text-sm text-zinc-500">Latest ideas visible on the homepage.</p>
              </div>
              <Link href="/admin/ideas" className="text-sm text-blue-300 hover:text-blue-200">View all →</Link>
            </div>
            <div className="mt-5 space-y-3">
              {ideas.slice(0, 5).map((idea) => (
                <div key={idea.id} className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{idea.company}</p>
                    <p className="mt-1 truncate text-sm text-zinc-500">{idea.thesis}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">{idea.confidence}</span>
                </div>
              ))}
              {ideas.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">No published ideas yet.</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Service health</h2>
                <p className="mt-1 text-sm text-zinc-500">{health?.environment} environment</p>
              </div>
              <button type="button" onClick={() => void loadDashboard()} className="text-sm text-blue-300 hover:text-blue-200">
                Refresh
              </button>
            </div>
            <div className="mt-5 space-y-3">
              {Object.entries(health?.services ?? {}).map(([name, configured]) => (
                <div key={name} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <span className="text-sm capitalize text-zinc-300">{name.replace(/([A-Z])/g, " $1")}</span>
                  <span className={configured ? "text-sm text-emerald-400" : "text-sm text-amber-400"}>
                    {configured ? "Configured" : "Missing"}
                  </span>
                </div>
              ))}
            </div>
            {health?.checkedAt && <p className="mt-4 text-xs text-zinc-600">Checked {new Date(health.checkedAt).toLocaleTimeString("en-IN")}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "blue" | "violet" | "emerald" | "amber";
}) {
  const colors = {
    blue: "border-blue-900/60 bg-blue-950/20 text-blue-300",
    violet: "border-violet-900/60 bg-violet-950/20 text-violet-300",
    emerald: "border-emerald-900/60 bg-emerald-950/20 text-emerald-300",
    amber: "border-amber-900/60 bg-amber-950/20 text-amber-300",
  };

  return (
    <div className={`rounded-2xl border p-5 ${colors[accent]}`}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}
