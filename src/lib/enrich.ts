import type {
  ClassificationResult,
  Complexity,
  Enrichment,
  NormalizedEnquiry,
  ServiceLine,
} from "./schemas";
import { SERVICE_LINE_LABELS } from "./schemas";

const NEXT_STEPS: Record<ServiceLine, Record<Complexity, string>> = {
  strategy_transformation: {
    simple: "Schedule a 30-minute discovery call to clarify strategic objectives.",
    moderate: "Propose a scoped strategy assessment workshop with key stakeholders.",
    complex: "Escalate to senior strategy partner for executive alignment session.",
  },
  data_ai: {
    simple: "Offer a data/analytics quick-start discovery call.",
    moderate: "Propose a data maturity and use-case assessment.",
    complex: "Schedule architecture review with AI solutions partner.",
  },
  technology_implementation: {
    simple: "Schedule technical scoping call for implementation requirements.",
    moderate: "Propose discovery sprint for integration and delivery planning.",
    complex: "Escalate to technical delivery partner for recovery/escalation plan.",
  },
  risk_compliance: {
    simple: "Schedule compliance readiness review call.",
    moderate: "Propose controls mapping and gap assessment.",
    complex: "Escalate to risk & compliance partner for urgent remediation planning.",
  },
  operations_improvement: {
    simple: "Offer process diagnostic call for the identified bottleneck.",
    moderate: "Propose operational assessment with process mapping.",
    complex: "Schedule cross-functional operations review with senior partner.",
  },
  financial_advisory: {
    simple: "Schedule advisory call to scope financial modeling needs.",
    moderate: "Propose diligence or modeling workstream kickoff.",
    complex: "Escalate to advisory partner for transaction or board-level support.",
  },
  people_change: {
    simple: "Schedule change readiness discovery call.",
    moderate: "Propose adoption and communications planning workshop.",
    complex: "Escalate to transformation partner for enterprise change program.",
  },
  unknown: {
    simple: "Route to manual review — request clarification on scope and need.",
    moderate: "Route to manual review — schedule analyst clarification call.",
    complex: "Route to manual review — escalate for multi-disciplinary assessment.",
  },
};

const DISCOVERY_BY_SERVICE: Record<ServiceLine, string[]> = {
  strategy_transformation: [
    "What business outcomes are you trying to achieve in the next 12–18 months?",
    "Who are the key executive sponsors for this initiative?",
    "What constraints (budget, timeline, org readiness) should we know about?",
  ],
  data_ai: [
    "What systems currently hold the relevant data?",
    "Who will use the output and how will success be measured?",
    "What deadline or business event is driving the request?",
  ],
  technology_implementation: [
    "What systems are in scope and what is the current state?",
    "Are there existing vendors or platforms already selected?",
    "What is the target go-live date and who owns delivery internally?",
  ],
  risk_compliance: [
    "Which regulatory frameworks or audits apply?",
    "What is the current control environment and evidence process?",
    "Is there a hard deadline tied to a customer, audit, or launch?",
  ],
  operations_improvement: [
    "Which process or team is experiencing the bottleneck?",
    "What volume or cost impact is the issue causing today?",
    "Have prior improvement attempts been made?",
  ],
  financial_advisory: [
    "What transaction or decision is this analysis supporting?",
    "What materials (financials, models, data room) are available?",
    "What is the decision timeline for stakeholders?",
  ],
  people_change: [
    "What change is being introduced and to which groups?",
    "What adoption or resistance signals have you seen so far?",
    "What communications and training infrastructure exists today?",
  ],
  unknown: [
    "Can you describe the primary business problem you are trying to solve?",
    "Which teams or systems are most affected?",
    "What outcome would make this engagement successful?",
  ],
};

function buildNeedSummary(
  enquiry: NormalizedEnquiry,
  classification: ClassificationResult
): string {
  const lineLabel = SERVICE_LINE_LABELS[classification.serviceLine];
  const industry =
    enquiry.originalIndustry !== "unknown"
      ? ` in ${enquiry.originalIndustry}`
      : "";
  const urgency =
    enquiry.normalizedUrgency !== "normal" &&
    enquiry.normalizedUrgency !== "unknown"
      ? ` (${enquiry.normalizedUrgency} urgency)`
      : "";

  if (classification.serviceLine === "unknown") {
    return `Client${industry} submitted a vague enquiry that requires clarification before routing${urgency}.`;
  }

  const snippet =
    enquiry.description.length > 120
      ? enquiry.description.slice(0, 117) + "..."
      : enquiry.description;

  return `${lineLabel} enquiry${industry}: "${snippet}"${urgency}.`;
}

function detectMissingInformation(enquiry: NormalizedEnquiry): string[] {
  const missing: string[] = [];
  const lower = enquiry.description.toLowerCase();

  if (enquiry.normalizedCompanySize === "unknown") {
    missing.push("Company size / employee count");
  }
  if (enquiry.normalizedIndustry === "unknown") {
    missing.push("Industry");
  }
  if (!lower.includes("timeline") && !lower.includes("week") && !lower.includes("month")) {
    missing.push("Timeline");
  }
  if (
    !lower.includes("stakeholder") &&
    !lower.includes("team") &&
    !lower.includes("leadership") &&
    !lower.includes("cfo") &&
    !lower.includes("board")
  ) {
    missing.push("Key stakeholders");
  }
  if (
    !lower.includes("budget") &&
    !lower.includes("scope") &&
    enquiry.descriptionQuality === "thin"
  ) {
    missing.push("Scope and success criteria");
  }

  return missing;
}

export function buildEnrichment(
  enquiry: NormalizedEnquiry,
  classification: ClassificationResult,
  complexity: Complexity
): Enrichment {
  return {
    needSummary: buildNeedSummary(enquiry, classification),
    keySignals: classification.matchedSignals,
    missingInformation: detectMissingInformation(enquiry),
    suggestedDiscoveryQuestions:
      DISCOVERY_BY_SERVICE[classification.serviceLine],
    likelyNextStep:
      NEXT_STEPS[classification.serviceLine][complexity],
  };
}
