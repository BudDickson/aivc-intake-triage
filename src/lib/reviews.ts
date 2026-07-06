import type { Complexity, ServiceLine } from "./schemas";

export const REVIEWS_STORAGE_KEY = "aivc-triage-reviews";

export interface ReviewRecord {
  enquiryId: string;
  serviceLine: ServiceLine;
  complexity: Complexity;
  approved: boolean;
  approvedAt: string;
}

export type ReviewMap = Record<string, ReviewRecord>;

const VALID_SERVICE_LINES = new Set<string>([
  "strategy_transformation",
  "data_ai",
  "technology_implementation",
  "risk_compliance",
  "operations_improvement",
  "financial_advisory",
  "people_change",
  "unknown",
]);

const VALID_COMPLEXITIES = new Set<string>(["simple", "moderate", "complex"]);

function isValidReviewRecord(value: unknown): value is ReviewRecord {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.enquiryId === "string" &&
    typeof r.serviceLine === "string" &&
    VALID_SERVICE_LINES.has(r.serviceLine) &&
    typeof r.complexity === "string" &&
    VALID_COMPLEXITIES.has(r.complexity) &&
    typeof r.approved === "boolean" &&
    typeof r.approvedAt === "string"
  );
}

export function parseReviewsJson(json: string): ReviewMap {
  const parsed = JSON.parse(json) as unknown;
  if (!parsed || typeof parsed !== "object") return {};

  const map: ReviewMap = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (isValidReviewRecord(value)) {
      map[key] = value;
    }
  }
  return map;
}

export function serializeReviews(map: ReviewMap): string {
  return JSON.stringify(map);
}

export function loadReviews(): ReviewMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return {};
    return parseReviewsJson(raw);
  } catch {
    return {};
  }
}

export function saveReviews(map: ReviewMap): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, serializeReviews(map));
  } catch {
    // Ignore quota / private mode errors
  }
}

export function isCorrectedFromPrediction(
  review: ReviewRecord,
  predictedServiceLine: ServiceLine,
  predictedComplexity: Complexity
): boolean {
  return (
    review.serviceLine !== predictedServiceLine ||
    review.complexity !== predictedComplexity
  );
}
