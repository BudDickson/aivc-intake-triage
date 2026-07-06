import { describe, expect, it } from "vitest";
import { getBenchmarkDataset } from "../dataset";
import { runModelBenchmark } from "../runner";
import type { ModelClassification } from "@/lib/llmProvider";
import { DEFAULT_LLM_CONFIG } from "@/lib/llm/config";

function makeClassification(
  serviceLine: ModelClassification["serviceLine"],
  complexity: ModelClassification["complexity"]
): ModelClassification {
  return {
    serviceLine,
    complexity,
    confidence: 0.9,
    rationale: "test",
    keySignals: ["signal"],
    riskFlags: [],
    needSummary: "summary",
    missingInformation: ["info"],
    suggestedDiscoveryQuestions: ["question"],
  };
}

describe("runModelBenchmark", () => {
  it("scores accuracy and latency from injected classify results", async () => {
    const dataset = getBenchmarkDataset().slice(0, 3);
    let callCount = 0;

    const result = await runModelBenchmark({
      config: DEFAULT_LLM_CONFIG,
      model: "test-model",
      dataset,
      classify: async (input) => {
        callCount++;
        const enquiry = dataset.find(
          (item) => item.description === input.description
        );
        if (!enquiry) return null;

        if (enquiry.id === dataset[1].id) {
          return makeClassification("unknown", enquiry.expectedComplexity);
        }

        return makeClassification(
          enquiry.expectedServiceLine,
          enquiry.expectedComplexity
        );
      },
    });

    expect(callCount).toBe(3);
    expect(result.status).toBe("complete");
    expect(result.serviceLineAccuracy).toBeCloseTo(2 / 3);
    expect(result.complexityAccuracy).toBe(1);
    expect(result.combinedAccuracy).toBeCloseTo(2 / 3);
    expect(result.validRate).toBe(1);
    expect(result.avgLatencyMs).toBeGreaterThanOrEqual(0);
    expect(result.enquiryScores).toHaveLength(3);
    expect(result.enquiryScores[1].serviceLineCorrect).toBe(false);
  });

  it("treats null classify results as invalid predictions", async () => {
    const dataset = getBenchmarkDataset().slice(0, 2);

    const result = await runModelBenchmark({
      config: DEFAULT_LLM_CONFIG,
      model: "test-model",
      dataset,
      classify: async () => null,
    });

    expect(result.validRate).toBe(0);
    expect(result.combinedAccuracy).toBe(0);
    expect(result.enquiryScores.every((score) => !score.valid)).toBe(true);
  });
});
