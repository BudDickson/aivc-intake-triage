import type {
  ClassificationResult,
  Complexity,
  NormalizedEnquiry,
  RiskFlag,
  RouteDecision,
  ServiceLine,
} from "./schemas";
import { SERVICE_LINE_LABELS } from "./schemas";
import {
  BLOCKING_RISK_FLAGS,
  ROUTING_THRESHOLDS,
  SLA_HOURS,
  TEAM_LEAD_ROUTING,
} from "./taxonomy";

function hasBlockingFlag(
  riskFlags: RiskFlag[],
  confidence: number
): RiskFlag | null {
  for (const flag of riskFlags) {
    if (BLOCKING_RISK_FLAGS.has(flag)) return flag;
  }
  if (riskFlags.includes("multi_service_scope") && confidence < 0.75) {
    return "multi_service_scope";
  }
  return null;
}

export function routeEnquiry(
  enquiry: NormalizedEnquiry,
  classification: ClassificationResult,
  complexity: Complexity
): RouteDecision {
  const { serviceLine, confidence, riskFlags } = classification;
  const slaHours = SLA_HOURS[enquiry.normalizedUrgency] ?? 72;
  const teamLead = TEAM_LEAD_ROUTING[serviceLine][complexity];
  const blockingFlag = hasBlockingFlag(riskFlags, confidence);

  // Unknown service line always goes to manual review
  if (serviceLine === "unknown") {
    return {
      queue: "manual_review",
      teamLead: undefined,
      reason:
        "Service line could not be determined with sufficient confidence. Analyst review required.",
      slaHours,
    };
  }

  // Blocking risk flags force manual review
  if (blockingFlag) {
    return {
      queue: "manual_review",
      teamLead,
      reason: `Manual review required due to risk flag: ${blockingFlag}. Recommended lead: ${teamLead}.`,
      slaHours,
    };
  }

  // Confidence-based routing
  if (confidence >= ROUTING_THRESHOLDS.autoRouteMinConfidence) {
    return {
      queue: "team_lead",
      teamLead,
      reason: `Auto-routed to ${teamLead} with ${Math.round(confidence * 100)}% confidence.`,
      slaHours,
    };
  }

  if (confidence >= ROUTING_THRESHOLDS.manualReviewWithRecommendationMin) {
    return {
      queue: "manual_review",
      teamLead,
      reason: `Moderate confidence (${Math.round(confidence * 100)}%). Routed to manual review with recommendation: ${teamLead}.`,
      slaHours,
    };
  }

  return {
    queue: "manual_review",
    teamLead,
    reason: `Low confidence (${Math.round(confidence * 100)}%). Manual review required before routing.`,
    slaHours,
  };
}

export function buildRationale(
  classification: ClassificationResult,
  complexity: Complexity,
  route: RouteDecision
): string {
  const lineLabel = SERVICE_LINE_LABELS[classification.serviceLine];
  const signals =
    classification.matchedSignals.length > 0
      ? `Matched signals: ${classification.matchedSignals.join(", ")}.`
      : "No strong service-line signals detected.";

  const competing =
    classification.competingLines.length > 0
      ? ` Competing lines: ${classification.competingLines.map((c) => SERVICE_LINE_LABELS[c.serviceLine]).join(", ")}.`
      : "";

  return `Classified as ${lineLabel} (${complexity} complexity, ${Math.round(classification.confidence * 100)}% confidence). ${signals}${competing} ${route.reason}`;
}
