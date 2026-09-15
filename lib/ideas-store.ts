import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { stockIdeas, type IdeaValuation } from "@/lib/db/schema";
import type { StockIdea } from "@/types/idea";

function toStockIdea(row: typeof stockIdeas.$inferSelect): StockIdea {
  const valuation: IdeaValuation = row.valuation ?? {
    pe: null,
    pb: null,
    marketCap: null,
    other: [],
  };

  return {
    id: row.id,
    sourceUrl: row.sourceUrl,
    sourceLabel: row.sourceLabel,
    company: row.company,
    symbol: row.symbol,
    thesis: row.thesis,
    tailwinds: row.tailwinds ?? [],
    headwinds: row.headwinds ?? [],
    valuation: {
      pe: valuation.pe ?? null,
      pb: valuation.pb ?? null,
      marketCap: valuation.marketCap ?? null,
      other: valuation.other ?? [],
    },
    catalysts: row.catalysts ?? [],
    confidence:
      row.confidence === "Low" ||
      row.confidence === "Medium" ||
      row.confidence === "High"
        ? row.confidence
        : "Medium",
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listIdeas(): Promise<StockIdea[]> {
  const rows = await db
    .select()
    .from(stockIdeas)
    .orderBy(desc(stockIdeas.createdAt));
  return rows.map(toStockIdea);
}

export async function saveIdea(idea: StockIdea): Promise<StockIdea> {
  const [row] = await db
    .insert(stockIdeas)
    .values({
      id: idea.id,
      sourceUrl: idea.sourceUrl,
      sourceLabel: idea.sourceLabel,
      company: idea.company,
      symbol: idea.symbol,
      thesis: idea.thesis,
      tailwinds: idea.tailwinds,
      headwinds: idea.headwinds,
      valuation: idea.valuation,
      catalysts: idea.catalysts,
      confidence: idea.confidence,
      createdAt: new Date(idea.createdAt),
    })
    .returning();

  return toStockIdea(row);
}

export async function deleteIdea(id: string): Promise<boolean> {
  const deleted = await db
    .delete(stockIdeas)
    .where(eq(stockIdeas.id, id))
    .returning({ id: stockIdeas.id });
  return deleted.length > 0;
}
