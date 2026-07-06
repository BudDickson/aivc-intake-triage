import type { Complexity, LabeledEnquiry, ServiceLine, TriageDecision } from "./schemas";
import { syntheticEnquiries } from "@/data/syntheticEnquiries";
import { triageEnquiry } from "./triage";

export interface EvaluationMismatch {
  enquiryId: string;
  description: string;
  expectedServiceLine: string;
  predictedServiceLine: string;
  expectedComplexity: string;
  predictedComplexity: string;
  confidence: number;
  routedToManualReview: boolean;
  rationale: string;
}

export interface EvaluationReport {
  total: number;
  serviceLineCorrect: number;
  serviceLineAccuracy: number;
  complexityCorrect: number;
  complexityAccuracy: number;
  manualReviewCount: number;
  manualReviewRate: number;
  highConfidenceErrors: number;
  mismatches: EvaluationMismatch[];
}

export interface EvaluationRow {
  enquiryId: string;
  description: string;
  expectedServiceLine: ServiceLine;
  expectedComplexity: Complexity;
  decision: TriageDecision;
}

export function buildEvaluationReport(rows: EvaluationRow[]): EvaluationReport {
  let serviceLineCorrect = 0;
  let complexityCorrect = 0;
  let manualReviewCount = 0;
  let highConfidenceErrors = 0;
  const mismatches: EvaluationMismatch[] = [];

  for (const row of rows) {
    const { decision } = row;
    const slMatch = decision.serviceLine === row.expectedServiceLine;
    const cxMatch = decision.complexity === row.expectedComplexity;

    if (slMatch) serviceLineCorrect++;
    if (cxMatch) complexityCorrect++;
    if (decision.route.queue === "manual_review") manualReviewCount++;

    if (!slMatch || !cxMatch) {
      if (decision.confidence >= 0.75) highConfidenceErrors++;
      mismatches.push({
        enquiryId: row.enquiryId,
        description: row.description,
        expectedServiceLine: row.expectedServiceLine,
        predictedServiceLine: decision.serviceLine,
        expectedComplexity: row.expectedComplexity,
        predictedComplexity: decision.complexity,
        confidence: decision.confidence,
        routedToManualReview: decision.route.queue === "manual_review",
        rationale: decision.rationale,
      });
    }
  }

  const total = rows.length;
  return {
    total,
    serviceLineCorrect,
    serviceLineAccuracy: total > 0 ? serviceLineCorrect / total : 0,
    complexityCorrect,
    complexityAccuracy: total > 0 ? complexityCorrect / total : 0,
    manualReviewCount,
    manualReviewRate: total > 0 ? manualReviewCount / total : 0,
    highConfidenceErrors,
    mismatches,
  };
}

export function evaluateEnquiry(
  labelled: LabeledEnquiry
): { decision: TriageDecision; labelled: LabeledEnquiry } {
  return {
    decision: triageEnquiry(labelled),
    labelled,
  };
}

export function runEvaluation(
  dataset: LabeledEnquiry[] = syntheticEnquiries
): EvaluationReport {
  const rows: EvaluationRow[] = dataset.map((labelled) => {
    const { decision } = evaluateEnquiry(labelled);
    return {
      enquiryId: labelled.id,
      description: labelled.description,
      expectedServiceLine: labelled.expectedServiceLine,
      expectedComplexity: labelled.expectedComplexity,
      decision,
    };
  });

  return buildEvaluationReport(rows);
}
