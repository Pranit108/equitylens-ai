import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "@/lib/db/schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  equitylensDb?: Db;
  equitylensSql?: ReturnType<typeof postgres>;
};

function createDb(): Db {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const sql = postgres(url, { max: 10 });
  globalForDb.equitylensSql = sql;
  return drizzle(sql, { schema });
}

function getDb(): Db {
  if (!globalForDb.equitylensDb) {
    globalForDb.equitylensDb = createDb();
  }
  return globalForDb.equitylensDb;
}

/** Lazily connects on first query. */
export const db = new Proxy({} as Db, {
  get(_target, property, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
