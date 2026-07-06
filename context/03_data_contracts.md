# 03 — Data Contracts

## EnquiryInput

```ts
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
```

## NormalizedEnquiry

```ts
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
```

## ServiceLine

```ts
export type ServiceLine =
  | "strategy_transformation"
  | "data_ai"
  | "technology_implementation"
  | "risk_compliance"
  | "operations_improvement"
  | "financial_advisory"
  | "people_change"
  | "unknown";
```

## Complexity

```ts
export type Complexity = "simple" | "moderate" | "complex";
```

## TriageDecision

```ts
export interface TriageDecision {
  enquiryId: string;
  serviceLine: ServiceLine;
  complexity: Complexity;
  confidence: number; // 0 to 1
  route: RouteDecision;
  enrichment: Enrichment;
  rationale: string;
  riskFlags: RiskFlag[];
  modelVersion: string;
  createdAt: string;
}
```

## RouteDecision

```ts
export interface RouteDecision {
  queue: "team_lead" | "manual_review";
  teamLead?: string;
  reason: string;
  slaHours: number;
}
```

## Enrichment

```ts
export interface Enrichment {
  needSummary: string;
  keySignals: string[];
  missingInformation: string[];
  suggestedDiscoveryQuestions: string[];
  likelyNextStep: string;
}
```

## RiskFlag

```ts
export type RiskFlag =
  | "low_confidence"
  | "thin_description"
  | "urgent_enterprise"
  | "regulated_industry"
  | "multi_service_scope"
  | "unclear_service_line"
  | "potential_legal_or_compliance_exposure";
```

## AuditEvent

```ts
export interface AuditEvent {
  id: string;
  enquiryId: string;
  eventType:
    | "submitted"
    | "normalized"
    | "classified"
    | "routed"
    | "manual_review_requested"
    | "human_override";
  payload: Record<string, unknown>;
  createdAt: string;
}
```

## Persistence recommendation

For the prototype, JSON files or SQLite are enough. For production, store enquiries, triage decisions, and audit events in a relational database with immutable decision history.
