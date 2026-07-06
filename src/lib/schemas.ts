// Data contracts from context/03_data_contracts.md

export const MODEL_VERSION = "rules-v1.0.0";
export const TAXONOMY_VERSION = "taxonomy-v1.0.0";

export type Urgency = "low" | "normal" | "high" | "critical" | "unknown";
export type CompanySize = "small" | "mid_market" | "enterprise" | "unknown";

export interface EnquiryInput {
  id: string;
  submittedAt: string;
  description: string;
  industry: string;
  companySize: string;
  urgency: string;
}

export interface NormalizedEnquiry {
  id: string;
  submittedAt: string;
  description: string;
  originalIndustry: string;
  normalizedIndustry: string;
  originalCompanySize: string;
  normalizedCompanySize: CompanySize;
  originalUrgency: string;
  normalizedUrgency: Urgency;
  descriptionQuality: "adequate" | "thin" | "empty";
}

export type ServiceLine =
  | "strategy_transformation"
  | "data_ai"
  | "technology_implementation"
  | "risk_compliance"
  | "operations_improvement"
  | "financial_advisory"
  | "people_change"
  | "unknown";

export type Complexity = "simple" | "moderate" | "complex";

export type RiskFlag =
  | "low_confidence"
  | "thin_description"
  | "urgent_enterprise"
  | "regulated_industry"
  | "multi_service_scope"
  | "unclear_service_line"
  | "potential_legal_or_compliance_exposure";

export interface RouteDecision {
  queue: "team_lead" | "manual_review";
  teamLead?: string;
  reason: string;
  slaHours: number;
}

export interface Enrichment {
  needSummary: string;
  keySignals: string[];
  missingInformation: string[];
  suggestedDiscoveryQuestions: string[];
  likelyNextStep: string;
}

export type EnrichmentSource = "llm" | "rules";

export interface TriageDecision {
  enquiryId: string;
  serviceLine: ServiceLine;
  complexity: Complexity;
  confidence: number;
  route: RouteDecision;
  enrichment: Enrichment;
  enrichmentSource?: EnrichmentSource;
  rationale: string;
  riskFlags: RiskFlag[];
  modelVersion: string;
  createdAt: string;
}

export interface ClassificationResult {
  serviceLine: ServiceLine;
  confidence: number;
  matchedSignals: string[];
  competingLines: { serviceLine: ServiceLine; score: number }[];
  riskFlags: RiskFlag[];
}

export interface LabeledEnquiry extends EnquiryInput {
  expectedServiceLine: ServiceLine;
  expectedComplexity: Complexity;
}

export const SERVICE_LINE_LABELS: Record<ServiceLine, string> = {
  strategy_transformation: "Strategy & Transformation",
  data_ai: "Data & AI",
  technology_implementation: "Technology Implementation",
  risk_compliance: "Risk & Compliance",
  operations_improvement: "Operations Improvement",
  financial_advisory: "Financial Advisory",
  people_change: "People & Change",
  unknown: "Unknown",
};

export const COMPLEXITY_LABELS: Record<Complexity, string> = {
  simple: "Simple",
  moderate: "Moderate",
  complex: "Complex",
};

export const RISK_FLAG_LABELS: Record<RiskFlag, string> = {
  low_confidence: "Low confidence",
  thin_description: "Thin description",
  urgent_enterprise: "Urgent enterprise request",
  regulated_industry: "Regulated industry",
  multi_service_scope: "Multi-service scope",
  unclear_service_line: "Unclear service line",
  potential_legal_or_compliance_exposure: "Legal/compliance exposure",
};
