// Applies pending migrations in ./drizzle. Runs before `next build` on Vercel
// (see the "vercel-build" script). Skips quietly when DATABASE_URL is not set.
import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

// Migrations use the direct connection (Neon's DATABASE_URL_UNPOOLED); the app uses the pooled one.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set, skipping migrations.");
  process.exit(0);
}

const client = postgres(url, { max: 1 });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("[migrate] Database is up to date.");
} finally {
  await client.end();
}
