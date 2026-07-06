import type {
  ClassificationResult,
  NormalizedEnquiry,
  RiskFlag,
  ServiceLine,
} from "./schemas";
import { REGULATED_INDUSTRIES, SERVICE_LINE_SIGNALS } from "./taxonomy";

const MAX_SCORE_PER_LINE = 5;

function isRegulatedIndustry(industry: string): boolean {
  return REGULATED_INDUSTRIES.some((r) => industry.includes(r));
}

function scoreServiceLine(
  description: string,
  serviceLine: Exclude<ServiceLine, "unknown">
): { score: number; signals: string[] } {
  const lower = description.toLowerCase();
  const matched: string[] = [];
  let score = 0;

  for (const signal of SERVICE_LINE_SIGNALS[serviceLine]) {
    if (lower.includes(signal.toLowerCase())) {
      matched.push(signal);
      // Longer/more specific signals get slightly higher weight
      score += signal.length > 12 ? 1.5 : 1;
    }
  }

  return { score: Math.min(score, MAX_SCORE_PER_LINE), signals: matched };
}

function computeConfidence(
  topScore: number,
  secondScore: number,
  enquiry: NormalizedEnquiry,
  riskFlags: RiskFlag[]
): number {
  let confidence = topScore / MAX_SCORE_PER_LINE;

  if (secondScore >= topScore * 0.75 && topScore > 0) {
    confidence -= 0.15;
  }
  if (enquiry.descriptionQuality !== "adequate") {
    confidence -= 0.2;
  }
  if (enquiry.normalizedCompanySize === "unknown") {
    confidence -= 0.05;
  }
  if (enquiry.normalizedUrgency === "unknown") {
    confidence -= 0.05;
  }
  if (riskFlags.includes("multi_service_scope")) {
    confidence -= 0.1;
  }

  return Math.max(0, Math.min(1, confidence));
}

export function classifyEnquiry(
  enquiry: NormalizedEnquiry
): ClassificationResult {
  const riskFlags: RiskFlag[] = [];
  const description = enquiry.description;

  if (enquiry.descriptionQuality === "thin") {
    riskFlags.push("thin_description");
  }
  if (isRegulatedIndustry(enquiry.normalizedIndustry)) {
    riskFlags.push("regulated_industry");
  }
  if (
    enquiry.normalizedCompanySize === "enterprise" &&
    (enquiry.normalizedUrgency === "high" ||
      enquiry.normalizedUrgency === "critical")
  ) {
    riskFlags.push("urgent_enterprise");
  }

  const serviceLines = Object.keys(SERVICE_LINE_SIGNALS) as Exclude<
    ServiceLine,
    "unknown"
  >[];

  const scores = serviceLines.map((line) => {
    const { score, signals } = scoreServiceLine(description, line);
    return { serviceLine: line, score, signals };
  });

  scores.sort((a, b) => b.score - a.score);

  const top = scores[0];
  const second = scores[1] ?? { score: 0, serviceLine: "unknown" as ServiceLine };

  // Count how many service lines have meaningful scores
  const activeLines = scores.filter((s) => s.score >= 1);
  if (activeLines.length >= 3) {
    riskFlags.push("multi_service_scope");
  }

  let serviceLine: ServiceLine = top.serviceLine;
  let matchedSignals = top.signals;

  if (top.score === 0) {
    serviceLine = "unknown";
    matchedSignals = [];
    riskFlags.push("unclear_service_line");
  } else if (
    enquiry.descriptionQuality === "thin" &&
    top.score < 2
  ) {
    // Thin descriptions with only weak/generic signals → unknown
    serviceLine = "unknown";
    riskFlags.push("unclear_service_line");
  } else if (second.score >= top.score * 0.75 && top.score < 3) {
    // Close competition on a weak top score → unclear
    serviceLine = "unknown";
    riskFlags.push("unclear_service_line");
    riskFlags.push("multi_service_scope");
  }

  // Legal/compliance exposure: regulated + compliance language
  const lower = description.toLowerCase();
  if (
    isRegulatedIndustry(enquiry.normalizedIndustry) &&
    (lower.includes("compliance") ||
      lower.includes("legal") ||
      lower.includes("hipaa") ||
      lower.includes("gdpr") ||
      lower.includes("regulatory") ||
      lower.includes("audit"))
  ) {
    riskFlags.push("potential_legal_or_compliance_exposure");
  }

  let confidence = computeConfidence(
    top.score,
    second.score,
    enquiry,
    riskFlags
  );

  // Boost when multiple strong signals align on one service line
  if (matchedSignals.length >= 2 && top.score >= 2) {
    confidence = Math.min(1, confidence + 0.1);
  }

  if (confidence < 0.55) {
    if (!riskFlags.includes("low_confidence")) {
      riskFlags.push("low_confidence");
    }
  }

  const competingLines = scores
    .filter((s) => s.serviceLine !== serviceLine && s.score > 0)
    .slice(0, 3)
    .map((s) => ({ serviceLine: s.serviceLine, score: s.score }));

  return {
    serviceLine,
    confidence,
    matchedSignals,
    competingLines,
    riskFlags,
  };
}
