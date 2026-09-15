import { NextRequest, NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/api-error";
import { fetchUrlContent } from "@/lib/fetch-url-content";
import { listIdeas, saveIdea } from "@/lib/ideas-store";
import { openrouter } from "@/lib/openrouter";
import { stockIdeaPrompt } from "@/lib/prompts/idea";
import type { StockIdea } from "@/types/idea";

const IDEA_MODEL = process.env.OPENROUTER_IDEA_MODEL ?? "qwen/qwen3-32b";

async function generateIdeaText(prompt: string): Promise<string> {
  const completion = await openrouter.chat.completions.create({
    model: IDEA_MODEL,
    messages: [{ role: "user", content: prompt }],
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenRouter returned an empty response.");
  }

  return text;
}

function requireAdmin(req: NextRequest): NextResponse | null {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_SECRET is not configured." },
      { status: 503 }
    );
  }

  const provided =
    req.headers.get("x-admin-secret") ??
    (req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");

  if (!provided || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return null;
}

function parseIdeaJson(text: string): Omit<
  StockIdea,
  "id" | "sourceUrl" | "createdAt"
> {
  const cleaned = text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
  return JSON.parse(cleaned) as Omit<StockIdea, "id" | "sourceUrl" | "createdAt">;
}

export async function GET() {
  try {
    const ideas = await listIdeas();
    return NextResponse.json(
      { ideas },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes("DATABASE_URL")) {
      return NextResponse.json(
        { error: "DATABASE_URL is not configured." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Could not load ideas." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const body = (await req.json()) as { url?: string };
    const url = body.url?.trim();

    if (!url) {
      return NextResponse.json({ error: "url is required." }, { status: 400 });
    }

    const { content, sourceLabel } = await fetchUrlContent(url);
    const text = await generateIdeaText(stockIdeaPrompt(url, content));
    const parsed = parseIdeaJson(text);

    const idea: StockIdea = {
      id: crypto.randomUUID(),
      sourceUrl: url,
      sourceLabel: parsed.sourceLabel || sourceLabel,
      company: parsed.company || "Unknown company",
      symbol: parsed.symbol?.trim() ? parsed.symbol.trim().toUpperCase() : null,
      thesis: parsed.thesis || "",
      tailwinds: Array.isArray(parsed.tailwinds) ? parsed.tailwinds.filter(Boolean) : [],
      headwinds: Array.isArray(parsed.headwinds) ? parsed.headwinds.filter(Boolean) : [],
      valuation: {
        pe: parsed.valuation?.pe || null,
        pb: parsed.valuation?.pb || null,
        marketCap: parsed.valuation?.marketCap || null,
        other: Array.isArray(parsed.valuation?.other)
          ? parsed.valuation.other.filter(Boolean)
          : [],
      },
      catalysts: Array.isArray(parsed.catalysts)
        ? parsed.catalysts.filter(Boolean)
        : [],
      confidence:
        parsed.confidence === "Low" ||
        parsed.confidence === "Medium" ||
        parsed.confidence === "High"
          ? parsed.confidence
          : "Medium",
      createdAt: new Date().toISOString(),
    };

    await saveIdea(idea);
    return NextResponse.json({ idea });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "AI returned invalid JSON for the idea card." },
        { status: 502 }
      );
    }

    if (error instanceof Error && /url|content|Invalid/i.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return aiErrorResponse(error);
  }
}
