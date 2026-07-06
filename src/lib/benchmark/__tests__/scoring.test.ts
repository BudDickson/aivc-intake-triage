import { describe, expect, it } from "vitest";
import { getRecommendedModel, scoreResults } from "../scoring";
import type { ModelBenchmarkResult } from "../types";

function makeResult(
  model: string,
  combinedAccuracy: number,
  avgLatencyMs: number
): ModelBenchmarkResult {
  return {
    model,
    status: "complete",
    serviceLineAccuracy: combinedAccuracy,
    complexityAccuracy: combinedAccuracy,
    combinedAccuracy,
    validRate: 1,
    avgLatencyMs,
    p95LatencyMs: avgLatencyMs,
    balancedScore: 0,
    enquiryScores: [],
  };
}

describe("scoreResults", () => {
  it("prefers higher combined accuracy", () => {
    const results = scoreResults([
      makeResult("fast-low", 0.5, 100),
      makeResult("slow-high", 0.9, 5000),
    ]);

    const recommended = results.find((result) => result.recommended);
    expect(recommended?.model).toBe("slow-high");
    expect(getRecommendedModel(results)).toBe("slow-high");
  });

  it("uses speed to break near-ties in combined accuracy", () => {
    const results = scoreResults([
      makeResult("slow", 0.8, 8000),
      makeResult("fast", 0.8, 800),
    ]);

    const recommended = results.find((result) => result.recommended);
    expect(recommended?.model).toBe("fast");
  });

  it("assigns balanced scores between 0 and 1", () => {
    const results = scoreResults([
      makeResult("a", 0.75, 1000),
      makeResult("b", 0.5, 2000),
    ]);

    for (const result of results) {
      expect(result.balancedScore).toBeGreaterThan(0);
      expect(result.balancedScore).toBeLessThanOrEqual(1);
    }
  });
});
