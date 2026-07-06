"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_LOCAL_BASE_URL,
  type LLMConfig,
} from "@/lib/llm/config";
import type {
  BenchmarkJob,
  BenchmarkRunResult,
  ModelBenchmarkResult,
} from "@/lib/benchmark/types";

interface ConnectionTestResult {
  ok: boolean;
  detail: string;
  models?: string[];
}

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

const POLL_INTERVAL_MS = 1500;

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatLatency(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  }
  return `${(ms / 1000).toFixed(1)}s`;
}

function statusPillClass(status: ModelBenchmarkResult["status"]): string {
  switch (status) {
    case "complete":
      return "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200";
    case "running":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200";
    case "error":
      return "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200";
    default:
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
  }
}

function getDisplayResults(
  job: BenchmarkJob | null,
  lastResult: BenchmarkRunResult | null
): ModelBenchmarkResult[] {
  if (job && job.results.length > 0) {
    return job.results;
  }
  return lastResult?.results ?? [];
}

export function BenchmarkPanel() {
  const [baseUrl, setBaseUrl] = useState(DEFAULT_LOCAL_BASE_URL);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<BenchmarkJob | null>(null);
  const [lastResult, setLastResult] = useState<BenchmarkRunResult | null>(null);

  const loadLastResult = useCallback(async () => {
    const response = await fetch("/api/settings/benchmark");
    if (!response.ok) {
      throw new Error("Failed to load benchmark results");
    }

    const payload = (await response.json()) as {
      lastResult: BenchmarkRunResult | null;
    };
    setLastResult(payload.lastResult);
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      try {
        const [configResponse, benchmarkResponse] = await Promise.all([
          fetch("/api/settings/llm"),
          fetch("/api/settings/benchmark"),
        ]);

        if (!configResponse.ok) {
          throw new Error("Failed to load LLM settings");
        }

        const config = (await configResponse.json()) as LLMConfig;
        if (config.mode === "local" && config.baseUrl) {
          setBaseUrl(config.baseUrl);
        }
        if (config.model) {
          setAvailableModels([config.model]);
          setSelectedModels(new Set([config.model]));
        }

        if (benchmarkResponse.ok) {
          const payload = (await benchmarkResponse.json()) as {
            lastResult: BenchmarkRunResult | null;
          };
          setLastResult(payload.lastResult);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load benchmark settings"
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  useEffect(() => {
    if (!job || (job.status !== "pending" && job.status !== "running")) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const response = await fetch(
          `/api/settings/benchmark?jobId=${encodeURIComponent(job.jobId)}`
        );
        if (!response.ok) {
          return;
        }

        const nextJob = (await response.json()) as BenchmarkJob;
        setJob(nextJob);

        if (nextJob.status === "complete" || nextJob.status === "error") {
          setRunning(false);
          await loadLastResult();
        }
      } catch {
        // Keep polling on transient errors
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [job, loadLastResult]);

  async function handleDetectModels() {
    setDetecting(true);
    setError(null);

    try {
      const response = await fetch("/api/settings/llm/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "local",
          baseUrl,
          model: "",
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to detect models");
      }

      const result = (await response.json()) as ConnectionTestResult;
      if (!result.ok || !result.models || result.models.length === 0) {
        throw new Error(result.detail || "No models detected");
      }

      setAvailableModels(result.models);
      setSelectedModels((current) => {
        const next = new Set<string>();
        for (const model of result.models!) {
          if (current.has(model)) {
            next.add(model);
          }
        }
        if (next.size === 0 && result.models!.length > 0) {
          next.add(result.models![0]);
        }
        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to detect models"
      );
    } finally {
      setDetecting(false);
    }
  }

  function toggleModel(model: string) {
    setSelectedModels((current) => {
      const next = new Set(current);
      if (next.has(model)) {
        next.delete(model);
      } else {
        next.add(model);
      }
      return next;
    });
  }

  function selectAllModels() {
    setSelectedModels(new Set(availableModels));
  }

  function clearSelection() {
    setSelectedModels(new Set());
  }

  async function handleRunBenchmark() {
    if (selectedModels.size === 0) {
      setError("Select at least one model to benchmark");
      return;
    }

    setRunning(true);
    setError(null);
    setJob(null);

    try {
      const response = await fetch("/api/settings/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ models: [...selectedModels] }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to start benchmark");
      }

      const payload = (await response.json()) as {
        jobId: string;
        job: BenchmarkJob;
      };
      setJob(payload.job);
    } catch (err) {
      setRunning(false);
      setError(
        err instanceof Error ? err.message : "Failed to start benchmark"
      );
    }
  }

  const displayResults = useMemo(
    () => getDisplayResults(job, lastResult),
    [job, lastResult]
  );

  const recommendedResult = displayResults.find((result) => result.recommended);
  const isActive = running || job?.status === "pending" || job?.status === "running";

  const statusMessage = useMemo(() => {
    if (!job || job.status === "complete" || job.status === "error") {
      return null;
    }

    const modelNumber = job.currentModelIndex + 1;
    const modelName = job.currentModel ?? "model";
    const enquiryNumber = Math.min(job.currentEnquiryIndex + 1, job.totalEnquiries);

    return `Running ${modelName} — ${enquiryNumber}/${job.totalEnquiries} enquiries (model ${modelNumber} of ${job.models.length})`;
  }, [job]);

  if (loading) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Loading benchmark settings...
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Compare local models on a curated 12-enquiry classification benchmark.
        Results include accuracy, latency, and a recommended model for
        classification.
      </p>

      <div>
        <label
          htmlFor="benchmark-base-url"
          className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          Base URL
        </label>
        <input
          id="benchmark-base-url"
          type="url"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className={inputClassName}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDetectModels}
          disabled={detecting || !baseUrl || isActive}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {detecting ? "Detecting..." : "Detect Models"}
        </button>

        {availableModels.length > 0 && (
          <>
            <button
              type="button"
              onClick={selectAllModels}
              disabled={isActive}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={clearSelection}
              disabled={isActive}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Clear
            </button>
          </>
        )}
      </div>

      {availableModels.length > 0 && (
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            Models to Benchmark ({selectedModels.size} selected)
          </p>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {availableModels.map((model) => (
              <label
                key={model}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={selectedModels.has(model)}
                  onChange={() => toggleModel(model)}
                  disabled={isActive}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-600"
                />
                <span className="font-mono text-xs">{model}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleRunBenchmark}
          disabled={isActive || selectedModels.size === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isActive ? "Benchmark Running..." : "Run Benchmark"}
        </button>

        {statusMessage && (
          <span className="text-xs text-slate-600 dark:text-slate-300">
            {statusMessage}
          </span>
        )}
      </div>

      {job?.status === "error" && job.error && (
        <p className="text-xs text-red-600 dark:text-red-400">{job.error}</p>
      )}

      {recommendedResult && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900/50 dark:bg-green-950/30">
          <p className="text-sm font-medium text-green-900 dark:text-green-200">
            Recommended for Classification:{" "}
            <span className="font-mono">{recommendedResult.model}</span>
          </p>
          {recommendedResult.recommendationReason && (
            <p className="mt-1 text-xs text-green-800 dark:text-green-300">
              {recommendedResult.recommendationReason}
            </p>
          )}
        </div>
      )}

      {displayResults.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                  Model
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                  Status
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Service Line
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Complexity
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Combined
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Avg Latency
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  P95
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Valid Rate
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                  Score
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
              {displayResults.map((result) => (
                <tr
                  key={result.model}
                  className={
                    result.recommended
                      ? "bg-green-50/60 dark:bg-green-950/20"
                      : undefined
                  }
                >
                  <td className="px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100">
                    {result.model}
                    {result.recommended && (
                      <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-800 dark:bg-green-900/50 dark:text-green-200">
                        Recommended
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${statusPillClass(
                        result.status
                      )}`}
                    >
                      {result.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatPercent(result.serviceLineAccuracy)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatPercent(result.complexityAccuracy)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatPercent(result.combinedAccuracy)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatLatency(result.avgLatencyMs)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatLatency(result.p95LatencyMs)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                    {result.status === "complete"
                      ? formatPercent(result.validRate)
                      : "—"}
                  </td>
                  <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-slate-100">
                    {result.status === "complete"
                      ? result.balancedScore.toFixed(2)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastResult && !isActive && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Last completed:{" "}
          {new Date(lastResult.completedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
