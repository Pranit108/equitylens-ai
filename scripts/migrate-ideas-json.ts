import { config } from "dotenv";
import { resolve } from "path";
import { readFile } from "fs/promises";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { stockIdeas } from "../lib/db/schema";
import type { StockIdea } from "../types/idea";

config({ path: resolve(process.cwd(), ".env.local") });
config();

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("DATABASE_URL is missing. Add your Postgres connection string to .env.local");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });
const db = drizzle(sql);

async function main() {
  const raw = await readFile(resolve(process.cwd(), "data/ideas.json"), "utf8");
  const ideas = JSON.parse(raw) as StockIdea[];

  if (ideas.length === 0) {
    console.log("No ideas in data/ideas.json to import.");
    return;
  }

  for (const idea of ideas) {
    await db
      .insert(stockIdeas)
      .values({
        id: idea.id,
        sourceUrl: idea.sourceUrl,
        sourceLabel: idea.sourceLabel,
        company: idea.company,
        symbol: idea.symbol,
        thesis: idea.thesis,
        tailwinds: idea.tailwinds ?? [],
        headwinds: idea.headwinds ?? [],
        valuation: idea.valuation ?? {
          pe: null,
          pb: null,
          marketCap: null,
          other: [],
        },
        catalysts: idea.catalysts ?? [],
        confidence: idea.confidence,
        createdAt: new Date(idea.createdAt),
      })
      .onConflictDoNothing({ target: stockIdeas.id });
  }

  console.log(`Imported ${ideas.length} idea(s) into Postgres (duplicates skipped).`);
  await sql.end({ timeout: 5 });
}

main().catch(async (error) => {
  console.error(error);
  await sql.end({ timeout: 5 });
  process.exit(1);
});
