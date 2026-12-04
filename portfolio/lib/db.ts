import "server-only";
import postgres from "postgres";
import { logError } from "@/lib/log";

const url = process.env.PORTFOLIO_DATABASE_URL;

/**
 * The portfolio's tables in ONE's Supabase project, schema `portfolio`, as role
 * `portfolio_server` (its search_path is `portfolio, extensions`).
 * Transaction pooler: no prepared statements. One small pool per serverless instance.
 * Null when PORTFOLIO_DATABASE_URL is unset: every caller then falls back gracefully.
 */
export const sql = url ? postgres(url, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10 }) : null;

export type Sql = NonNullable<typeof sql>;

/** Runs `fn` against the DB. Returns `fallback` when the DB isn't configured or the query fails (logged). */
export async function withDb<T>(where: string, fallback: T, fn: (db: Sql) => Promise<T>): Promise<T> {
  if (!sql) return fallback;
  try {
    return await fn(sql);
  } catch (err) {
    logError(where, "DB", err);
    return fallback;
  }
}
