import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import { resolve } from "path";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_URL?.replace("file:", "") || resolve(import.meta.dir, "../../dev.sqlite");
const sqlite = new Database(dbPath);

export const db = drizzle(sqlite, { schema });
export * from "./schema";
