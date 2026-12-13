import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

// In standalone JSON mode no database is required. A lazily-created pool is
// still exported so existing Drizzle imports remain valid; it is never queried
// when DATA_DRIVER=json or DATABASE_URL is absent.
const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl || "postgresql://invalid:invalid@127.0.0.1:1/invalid",
    max: databaseUrl ? undefined : 0,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

function createMockDb(): ReturnType<typeof drizzle> {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d?: { data?: unknown }) => d?.data ?? {},
    update: async (d?: { data?: unknown }) => d?.data ?? {},
    delete: async () => ({}),
  };
  const emptyChain = (): unknown =>
    new Proxy(async () => [], {
      get: (_target, prop) => {
        if (prop === "then") return undefined;
        return () => emptyChain();
      },
      apply: () => emptyChain(),
    });
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "query") return new Proxy({}, { get: () => noOp });
        if (prop === "execute") return async () => ({ rows: [] });
        return () => emptyChain();
      },
    },
  ) as unknown as ReturnType<typeof drizzle>;
}

let db: ReturnType<typeof drizzle>;
try {
  if (process.env.DATA_DRIVER === "json" || !databaseUrl) {
    console.warn("[AI Studio] Database not configured — using JSON mode / mock Drizzle client");
    db = createMockDb();
  } else {
    db = drizzle(pool);
  }
} catch {
  console.warn("[AI Studio] Database not connected — using mock");
  db = createMockDb();
}

export { db };
