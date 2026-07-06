import { describe, expect, it } from "vitest";
import {
  assertBenchmarkDatasetCoverage,
  getBenchmarkDataset,
  getBenchmarkServiceLineCoverage,
} from "../dataset";

describe("getBenchmarkDataset", () => {
  it("returns a curated 12-enquiry subset", () => {
    const dataset = getBenchmarkDataset();
    expect(dataset).toHaveLength(12);
    expect(new Set(dataset.map((enquiry) => enquiry.id)).size).toBe(12);
  });

  it("covers every service line", () => {
    const dataset = getBenchmarkDataset();
    const coverage = getBenchmarkServiceLineCoverage(dataset);

    expect(coverage).toContain("strategy_transformation");
    expect(coverage).toContain("data_ai");
    expect(coverage).toContain("technology_implementation");
    expect(coverage).toContain("risk_compliance");
    expect(coverage).toContain("operations_improvement");
    expect(coverage).toContain("financial_advisory");
    expect(coverage).toContain("people_change");
    expect(coverage).toContain("unknown");
    expect(() => assertBenchmarkDatasetCoverage(dataset)).not.toThrow();
  });
});
