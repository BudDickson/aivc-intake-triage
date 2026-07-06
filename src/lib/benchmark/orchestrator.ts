import "server-only";

import { randomUUID } from "crypto";
import { getBenchmarkDataset } from "@/lib/benchmark/dataset";
import {
  completeJob,
  createJob,
  getJob,
  updateJob,
} from "@/lib/benchmark/jobStore";
import { runModelBenchmark } from "@/lib/benchmark/runner";
import { getRecommendedModel, scoreResults } from "@/lib/benchmark/scoring";
import type {
  BenchmarkJob,
  BenchmarkRunResult,
  ModelBenchmarkResult,
} from "@/lib/benchmark/types";
import { saveBenchmarkResult } from "@/lib/db/benchmarkRepository";
import { getLlmConfig } from "@/lib/db/settingsRepository";
import type { LLMConfig } from "@/lib/llm/config";

function createQueuedResults(models: string[]): ModelBenchmarkResult[] {
  return models.map((model) => ({
    model,
    status: "queued",
    serviceLineAccuracy: 0,
    complexityAccuracy: 0,
    combinedAccuracy: 0,
    validRate: 0,
    avgLatencyMs: 0,
    p95LatencyMs: 0,
    balancedScore: 0,
    enquiryScores: [],
  }));
}

async function executeBenchmarkJob(
  jobId: string,
  models: string[],
  config: LLMConfig
): Promise<void> {
  const dataset = getBenchmarkDataset();
  const results = createQueuedResults(models);

  updateJob(jobId, {
    status: "running",
    totalEnquiries: dataset.length,
    results,
  });

  try {
    for (let modelIndex = 0; modelIndex < models.length; modelIndex++) {
      const model = models[modelIndex];

      results[modelIndex] = {
        ...results[modelIndex],
        status: "running",
      };

      updateJob(jobId, {
        currentModelIndex: modelIndex,
        currentModel: model,
        currentEnquiryIndex: 0,
        results: [...results],
      });

      try {
        const result = await runModelBenchmark({
          config,
          model,
          dataset,
          onProgress: (enquiryIndex) => {
            updateJob(jobId, {
              currentEnquiryIndex: enquiryIndex,
            });
          },
        });

        results[modelIndex] = result;
      } catch (error) {
        results[modelIndex] = {
          ...results[modelIndex],
          status: "error",
          error:
            error instanceof Error
              ? error.message
              : "Benchmark failed for this model",
        };
      }

      updateJob(jobId, {
        results: [...results],
      });
    }

    const scoredResults = scoreResults(results);
    const completedAt = new Date().toISOString();
    const runResult: BenchmarkRunResult = {
      jobId,
      completedAt,
      models,
      results: scoredResults,
      recommendedModel: getRecommendedModel(scoredResults),
    };

    saveBenchmarkResult(runResult);

    updateJob(jobId, {
      status: "complete",
      completedAt,
      results: scoredResults,
      currentEnquiryIndex: dataset.length,
    });
  } catch (error) {
    updateJob(jobId, {
      status: "error",
      error:
        error instanceof Error ? error.message : "Benchmark job failed",
      completedAt: new Date().toISOString(),
    });
  } finally {
    completeJob(jobId);
  }
}

export function startBenchmarkJob(models: string[]): BenchmarkJob {
  const config = getLlmConfig();

  if (config.mode === "disabled" || !config.baseUrl) {
    throw new Error("LLM connector must be configured before benchmarking");
  }

  const dataset = getBenchmarkDataset();
  const jobId = randomUUID();
  const startedAt = new Date().toISOString();

  const job = createJob({
    jobId,
    status: "pending",
    models,
    currentModelIndex: 0,
    currentEnquiryIndex: 0,
    totalEnquiries: dataset.length,
    startedAt,
    results: createQueuedResults(models),
  });

  void executeBenchmarkJob(jobId, models, config);

  return job;
}

export function getBenchmarkJob(jobId: string): BenchmarkJob | undefined {
  return getJob(jobId);
}
