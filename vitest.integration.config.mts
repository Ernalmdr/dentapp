import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests against a real Postgres (DATABASE_URL), with migrations applied and the demo seed run.
// `npm run test:db`; CI starts a Postgres service for it.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Route and service modules import "server-only", which throws outside the react-server build.
      "server-only": fileURLToPath(new URL("./src/__integration__/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.itest.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
