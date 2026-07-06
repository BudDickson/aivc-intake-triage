import type {
  ClassificationResult,
  Complexity,
  NormalizedEnquiry,
} from "./schemas";

const INTEGRATION_SIGNALS = [
  "integration",
  "sync",
  "connect",
  "migrate",
  "multiple systems",
  "cross-functional",
  "several departments",
];

const TRANSFORMATION_SIGNALS = [
  "transformation",
  "roadmap",
  "operating model",
  "enterprise",
  "across",
  "multi",
];

export function estimateComplexity(
  enquiry: NormalizedEnquiry,
  classification: ClassificationResult
): Complexity {
  let score = 0;
  const lower = enquiry.description.toLowerCase();

  // Company size factor
  if (enquiry.normalizedCompanySize === "enterprise") score += 2;
  else if (enquiry.normalizedCompanySize === "mid_market") score += 1;

  // Urgency factor
  if (enquiry.normalizedUrgency === "critical") score += 2;
  else if (enquiry.normalizedUrgency === "high") score += 1;

  // Regulated industry
  if (classification.riskFlags.includes("regulated_industry")) score += 1;

  // Multi-service scope
  if (classification.riskFlags.includes("multi_service_scope")) score += 2;

  // Integration / transformation language
  if (INTEGRATION_SIGNALS.some((s) => lower.includes(s))) score += 1;
  if (TRANSFORMATION_SIGNALS.some((s) => lower.includes(s))) score += 1;

  // Stakeholder / scope signals
  if (
    lower.includes("several") ||
    lower.includes("multiple") ||
    lower.includes("across") ||
    lower.includes("departments") ||
    lower.includes("board") ||
    lower.includes("cfo") ||
    lower.includes("executive")
  ) {
    score += 1;
  }

  // Thin descriptions with no clear scope → lean simple unless other signals
  if (
    enquiry.descriptionQuality === "thin" &&
    classification.serviceLine === "unknown"
  ) {
    return "simple";
  }

  if (score >= 5) return "complex";
  if (score >= 2) return "moderate";
  return "simple";
}
