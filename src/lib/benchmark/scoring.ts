import type { ModelBenchmarkResult } from "./types";

function rankModels(results: ModelBenchmarkResult[]): ModelBenchmarkResult[] {
  return [...results].sort((a, b) => {
    if (Math.abs(a.combinedAccuracy - b.combinedAccuracy) > 0.001) {
      return b.combinedAccuracy - a.combinedAccuracy;
    }
    return a.avgLatencyMs - b.avgLatencyMs;
  });
}

export function scoreResults(
  results: ModelBenchmarkResult[]
): ModelBenchmarkResult[] {
  const completed = results.filter((result) => result.status === "complete");

  if (completed.length === 0) {
    return results;
  }

  const maxLatency = Math.max(...completed.map((result) => result.avgLatencyMs), 1);

  const balancedByModel = new Map<string, number>();
  for (const result of completed) {
    const speedScore = 1 - result.avgLatencyMs / maxLatency;
    balancedByModel.set(
      result.model,
      0.85 * result.combinedAccuracy + 0.15 * speedScore
    );
  }

  const winner = rankModels(completed)[0];
  const reason = `Best combined accuracy (${Math.round(
    winner.combinedAccuracy * 100
  )}%) at acceptable speed`;

  return results.map((result) => {
    if (result.status !== "complete") {
      return result;
    }

    const balancedScore = balancedByModel.get(result.model) ?? 0;
    const recommended = result.model === winner.model;

    return {
      ...result,
      balancedScore,
      recommended,
      recommendationReason: recommended ? reason : undefined,
    };
  });
}

export function getRecommendedModel(
  results: ModelBenchmarkResult[]
): string | undefined {
  return results.find((result) => result.recommended)?.model;
}
