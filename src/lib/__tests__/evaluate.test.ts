import { describe, expect, it } from "vitest";
import { runEvaluation } from "../evaluate";
import { syntheticEnquiries } from "@/data/syntheticEnquiries";

describe("runEvaluation", () => {
  it("runs over the full synthetic dataset", () => {
    const report = runEvaluation(syntheticEnquiries);
    expect(report.total).toBe(30);
    expect(report.serviceLineAccuracy).toBeGreaterThan(0);
    expect(report.complexityAccuracy).toBeGreaterThan(0);
    expect(report.manualReviewRate).toBeGreaterThan(0);
    expect(report.manualReviewRate).toBeLessThanOrEqual(1);
  });

  it("reports mismatches with details", () => {
    const report = runEvaluation(syntheticEnquiries);
    for (const mismatch of report.mismatches) {
      expect(mismatch.enquiryId).toBeTruthy();
      expect(mismatch.description).toBeTruthy();
      expect(mismatch.rationale).toBeTruthy();
    }
  });

  it("achieves reasonable service-line accuracy on synthetic data", () => {
    const report = runEvaluation(syntheticEnquiries);
    // Rule-based classifier should get majority correct on labeled set
    expect(report.serviceLineAccuracy).toBeGreaterThanOrEqual(0.6);
  });
});
