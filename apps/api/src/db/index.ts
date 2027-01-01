import { drizzle } from "drizzle-orm/bun-sqlite";
import { drizzle as drizzleLibsql } from "drizzle-orm/libsql";
import { createClient, type Client } from "@libsql/client";
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import * as schema from "./schema";

export function resolveDbPath(): string {
  if (process.env.DATABASE_URL?.startsWith("file:")) {
    return process.env.DATABASE_URL.replace(/^file:/, "");
  }
  if (process.env.DATA_DIR) {
    return resolve(process.env.DATA_DIR, "dev.sqlite");
  }
  if (process.env.VERCEL) {
    return "/tmp/dev.sqlite";
  }
  return resolve(import.meta.dir, "../../dev.sqlite");
}

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

export const isTurso = Boolean(tursoUrl);
export const tursoClient: Client | null = tursoUrl
  ? createClient({
      url: tursoUrl,
      authToken: tursoAuthToken,
    })
  : null;

function createLocalDb() {
  const dbPath = resolveDbPath();
  const dbDir = dirname(dbPath);
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true });
  }
  const sqlite = new Database(dbPath);
  return drizzle(sqlite, { schema });
}

type AppDb = ReturnType<typeof drizzle<typeof schema>>;

// Both bun-sqlite and libsql share the same Drizzle async query surface; cast keeps route types unchanged.
export const db: AppDb = tursoClient
  ? (drizzleLibsql(tursoClient, { schema }) as unknown as AppDb)
  : createLocalDb();

export * from "./schema";
