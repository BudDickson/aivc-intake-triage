import { syntheticEnquiries } from "@/data/syntheticEnquiries";
import type { LabeledEnquiry, ServiceLine } from "@/lib/schemas";

const BENCHMARK_DATASET_SIZE = 12;

const ALL_SERVICE_LINES: ServiceLine[] = [
  "strategy_transformation",
  "data_ai",
  "technology_implementation",
  "risk_compliance",
  "operations_improvement",
  "financial_advisory",
  "people_change",
  "unknown",
];

export function getBenchmarkDataset(): LabeledEnquiry[] {
  return syntheticEnquiries.slice(0, BENCHMARK_DATASET_SIZE);
}

export function getBenchmarkServiceLineCoverage(
  dataset: LabeledEnquiry[] = getBenchmarkDataset()
): ServiceLine[] {
  return [...new Set(dataset.map((enquiry) => enquiry.expectedServiceLine))];
}

export function assertBenchmarkDatasetCoverage(
  dataset: LabeledEnquiry[] = getBenchmarkDataset()
): void {
  const covered = new Set(getBenchmarkServiceLineCoverage(dataset));
  const missing = ALL_SERVICE_LINES.filter((line) => !covered.has(line));

  if (missing.length > 0) {
    throw new Error(
      `Benchmark dataset missing service lines: ${missing.join(", ")}`
    );
  }
}
