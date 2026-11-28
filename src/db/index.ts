import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export type AppDatabase = NeonDatabase<typeof schema>;

declare global {
  var __coyDb: AppDatabase | undefined;
  var __coyPool: Pool | undefined;
  var __coyTestDb: AppDatabase | undefined;
}

/**
 * Allows automated tests to inject an isolated in-memory database instance
 * without touching any deployed or development database.
 */
export function setTestDatabase(db: AppDatabase | undefined): void {
  globalThis.__coyTestDb = db;
}

function createNeonDatabase(): AppDatabase {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set DATABASE_URL or enable USE_PGLITE=true for local isolated testing."
    );
  }

  if (typeof globalThis.WebSocket !== "undefined") {
    neonConfig.webSocketConstructor = globalThis.WebSocket;
  }

  const pool =
    globalThis.__coyPool ??
    new Pool({
      connectionString,
    });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__coyPool = pool;
  }

  return drizzle(pool, { schema });
}

function createLocalPgliteDatabase(): AppDatabase {
  // Dynamically required only when explicitly opted into USE_PGLITE=true for local E2E/dev.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle: drizzlePglite } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");

  const dataDir = process.env.PGLITE_DATA_DIR?.trim() || ".pglite-dev";
  const client = new PGlite(dataDir);
  return drizzlePglite(client, { schema }) as unknown as AppDatabase;
}

export function getDb(): AppDatabase {
  if (globalThis.__coyTestDb) {
    return globalThis.__coyTestDb;
  }

  if (globalThis.__coyDb) {
    return globalThis.__coyDb;
  }

  const db =
    process.env.USE_PGLITE === "true" && !process.env.DATABASE_URL?.trim()
      ? createLocalPgliteDatabase()
      : createNeonDatabase();

  globalThis.__coyDb = db;
  return db;
}
