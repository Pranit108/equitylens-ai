import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export type IdeaValuation = {
  pe: string | null;
  pb: string | null;
  marketCap: string | null;
  other: string[];
};

export const stockIdeas = pgTable("stock_ideas", {
  id: uuid("id").primaryKey(),
  sourceUrl: text("source_url").notNull(),
  sourceLabel: text("source_label").notNull(),
  company: text("company").notNull(),
  symbol: text("symbol"),
  thesis: text("thesis").notNull(),
  tailwinds: jsonb("tailwinds").$type<string[]>().notNull().default([]),
  headwinds: jsonb("headwinds").$type<string[]>().notNull().default([]),
  valuation: jsonb("valuation").$type<IdeaValuation>().notNull(),
  catalysts: jsonb("catalysts").$type<string[]>().notNull().default([]),
  confidence: text("confidence").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
