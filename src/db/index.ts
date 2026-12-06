import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DB = ReturnType<typeof drizzle<typeof schema>>;

// One pool per process, reused across hot reloads in development.
const globalForDb = globalThis as unknown as { db?: DB };

function getDb(): DB {
  if (!globalForDb.db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
    globalForDb.db = drizzle(postgres(url, { max: 10 }), { schema });
  }
  return globalForDb.db;
}

// Created on first use, so `next build` works without a database.
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };

/** A transaction handle, for helpers that must run inside db.transaction. */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
