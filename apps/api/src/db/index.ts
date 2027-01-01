import { drizzle } from "drizzle-orm/bun-sqlite";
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

const dbPath = resolveDbPath();
const dbDir = dirname(dbPath);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

const sqlite = new Database(dbPath);

export const db = drizzle(sqlite, { schema });
export * from "./schema";
