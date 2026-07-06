import "server-only";

import { getDb } from "./connection";
import type { BenchmarkRunResult } from "@/lib/benchmark/types";

const BENCHMARK_RESULTS_KEY = "benchmark_results";

interface SettingRow {
  value: string;
}

function isBenchmarkRunResult(raw: unknown): raw is BenchmarkRunResult {
  if (!raw || typeof raw !== "object") return false;

  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.jobId === "string" &&
    typeof obj.completedAt === "string" &&
    Array.isArray(obj.models) &&
    Array.isArray(obj.results)
  );
}

export function saveBenchmarkResult(result: BenchmarkRunResult): BenchmarkRunResult {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`
  ).run(BENCHMARK_RESULTS_KEY, JSON.stringify(result), now);

  return result;
}

export function getBenchmarkResult(): BenchmarkRunResult | null {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = ?")
    .get(BENCHMARK_RESULTS_KEY) as SettingRow | undefined;

  if (!row) {
    return null;
  }

  try {
    const parsed = JSON.parse(row.value) as unknown;
    return isBenchmarkRunResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
