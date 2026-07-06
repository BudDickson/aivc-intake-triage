import type { LabeledEnquiry } from "@/lib/schemas";
import type { LLMConfig } from "@/lib/llm/config";
import type { ModelClassification } from "@/lib/llmProvider";
import type { EnquiryScore, ModelBenchmarkResult } from "./types";

export type ClassifyFn = (input: {
  description: string;
  industry: string;
  companySize: string;
  urgency: string;
}) => Promise<ModelClassification | null>;

export interface RunModelBenchmarkOptions {
  config: LLMConfig;
  model: string;
  dataset: LabeledEnquiry[];
  classify?: ClassifyFn;
  onProgress?: (enquiryIndex: number, total: number) => void;
}

function percentile95(latencies: number[]): number {
  if (latencies.length === 0) return 0;
  const sorted = [...latencies].sort((a, b) => a - b);
  const index = Math.ceil(0.95 * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

export async function runModelBenchmark(
  options: RunModelBenchmarkOptions
): Promise<ModelBenchmarkResult> {
  const { config, model, dataset, onProgress } = options;

  const classify =
    options.classify ??
    (async (input) => {
      const { classifyWithModel } = await import("@/lib/llm/connector");
      return classifyWithModel(config, model, input);
    });

  const enquiryScores: EnquiryScore[] = [];
  const latencies: number[] = [];
  let serviceLineCorrect = 0;
  let complexityCorrect = 0;
  let combinedCorrect = 0;
  let validCount = 0;

  for (let index = 0; index < dataset.length; index++) {
    const enquiry = dataset[index];
    onProgress?.(index, dataset.length);

    const startedAt = Date.now();
    let result: ModelClassification | null = null;
    let error: string | undefined;

    try {
      result = await classify({
        description: enquiry.description,
        industry: enquiry.industry,
        companySize: enquiry.companySize,
        urgency: enquiry.urgency,
      });
    } catch (err) {
      error = err instanceof Error ? err.message : "Classification failed";
    }

    const latencyMs = Date.now() - startedAt;
    latencies.push(latencyMs);

    const valid = result !== null;
    if (valid) {
      validCount++;
    }

    const serviceLineCorrectForEnquiry =
      valid && result!.serviceLine === enquiry.expectedServiceLine;
    const complexityCorrectForEnquiry =
      valid && result!.complexity === enquiry.expectedComplexity;

    if (serviceLineCorrectForEnquiry) {
      serviceLineCorrect++;
    }
    if (complexityCorrectForEnquiry) {
      complexityCorrect++;
    }
    if (serviceLineCorrectForEnquiry && complexityCorrectForEnquiry) {
      combinedCorrect++;
    }

    enquiryScores.push({
      enquiryId: enquiry.id,
      expectedServiceLine: enquiry.expectedServiceLine,
      expectedComplexity: enquiry.expectedComplexity,
      predictedServiceLine: result?.serviceLine,
      predictedComplexity: result?.complexity,
      serviceLineCorrect: serviceLineCorrectForEnquiry,
      complexityCorrect: complexityCorrectForEnquiry,
      valid,
      latencyMs,
      error,
    });
  }

  onProgress?.(dataset.length, dataset.length);

  const total = dataset.length;

  return {
    model,
    status: "complete",
    serviceLineAccuracy: total > 0 ? serviceLineCorrect / total : 0,
    complexityAccuracy: total > 0 ? complexityCorrect / total : 0,
    combinedAccuracy: total > 0 ? combinedCorrect / total : 0,
    validRate: total > 0 ? validCount / total : 0,
    avgLatencyMs:
      total > 0 ? latencies.reduce((sum, value) => sum + value, 0) / total : 0,
    p95LatencyMs: percentile95(latencies),
    balancedScore: 0,
    enquiryScores,
  };
}
