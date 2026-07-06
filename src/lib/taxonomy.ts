import type { Complexity, ServiceLine } from "./schemas";

// Keyword/signal groups from context/04_taxonomy_and_routing.md
export const SERVICE_LINE_SIGNALS: Record<
  Exclude<ServiceLine, "unknown">,
  string[]
> = {
  strategy_transformation: [
    "growth strategy",
    "operating model",
    "market entry",
    "transformation roadmap",
    "executive alignment",
    "new business model",
    "transformation",
    "pricing strategy",
    "roadmap",
    "strategy",
    "growth",
    "business model",
    "operating model redesign",
    "3-year",
    "fix first",
    "org structure",
  ],
  data_ai: [
    "analytics",
    "forecasting",
    "dashboard",
    "machine learning",
    "ai automation",
    "data warehouse",
    "reporting pipeline",
    "llm",
    "chatbot",
    "generative ai",
    "bi tool",
    "spreadsheet reporting",
    "knowledge search",
    "ai recommendations",
    "prior authorization",
    "metrics",
    "reporting",
    "data",
    "ai",
  ],
  technology_implementation: [
    "crm implementation",
    "erp implementation",
    "system integration",
    "cloud migration",
    "software delivery",
    "platform modernization",
    "workflow automation",
    "crm",
    "erp",
    "salesforce",
    "netsuite",
    "integration",
    "migrate",
    "cloud",
    "portal",
    "platform rollout",
    "marketing automation",
    "escalation plan",
    "modernize",
    "legacy",
  ],
  risk_compliance: [
    "audit readiness",
    "regulatory requirement",
    "soc 2",
    "hipaa",
    "gdpr",
    "controls",
    "cybersecurity",
    "risk assessment",
    "compliance",
    "soc2",
    "audit",
    "regulatory",
    "evidence collection",
    "vendor incident",
    "security",
    "controls reviewed",
  ],
  operations_improvement: [
    "process bottlenecks",
    "manual workflow",
    "cost reduction",
    "throughput",
    "back-office operations",
    "supply chain",
    "service delivery improvement",
    "bottleneck",
    "handoffs",
    "order processing",
    "onboarding process",
    "late shipments",
    "planning cadence",
    "wait times",
    "escalation procedures",
    "process",
    "operations",
    "workflow",
  ],
  financial_advisory: [
    "m&a",
    "diligence",
    "valuation",
    "financial model",
    "pricing strategy",
    "fundraising support",
    "acquisition",
    "fundraising",
    "valuation model",
    "spreadsheet model",
    "formulas",
    "commercial",
    "partnership",
    "financial diligence",
  ],
  people_change: [
    "training",
    "change management",
    "org design",
    "workforce planning",
    "adoption",
    "internal communications",
    "communications plan",
    "stakeholder alignment",
    "resisting",
    "rollout",
    "not adopting",
    "managers need",
  ],
};

// Regulated industries from context/05_model_strategy.md
export const REGULATED_INDUSTRIES = [
  "healthcare",
  "financial services",
  "fintech",
  "insurance",
  "government",
  "education",
  "legal",
  "banking",
  "utilities",
];

// Team lead routing table from context/04_taxonomy_and_routing.md
export const TEAM_LEAD_ROUTING: Record<
  ServiceLine,
  Record<Complexity, string>
> = {
  strategy_transformation: {
    simple: "Strategy Lead",
    moderate: "Strategy Lead",
    complex: "Senior Strategy Partner",
  },
  data_ai: {
    simple: "Data/AI Lead",
    moderate: "Data/AI Lead",
    complex: "AI Solutions Partner",
  },
  technology_implementation: {
    simple: "Delivery Lead",
    moderate: "Delivery Lead",
    complex: "Technical Delivery Partner",
  },
  risk_compliance: {
    simple: "Risk Lead",
    moderate: "Risk Lead",
    complex: "Risk & Compliance Partner",
  },
  operations_improvement: {
    simple: "Operations Lead",
    moderate: "Operations Lead",
    complex: "Operations Partner",
  },
  financial_advisory: {
    simple: "Finance Lead",
    moderate: "Finance Lead",
    complex: "Advisory Partner",
  },
  people_change: {
    simple: "Change Lead",
    moderate: "Change Lead",
    complex: "Transformation Partner",
  },
  unknown: {
    simple: "Manual Review",
    moderate: "Manual Review",
    complex: "Manual Review",
  },
};

// Routing thresholds — kept explicit and configurable
export const ROUTING_THRESHOLDS = {
  autoRouteMinConfidence: 0.75,
  manualReviewWithRecommendationMin: 0.55,
};

// Blocking risk flags that prevent auto-routing
export const BLOCKING_RISK_FLAGS = new Set([
  "unclear_service_line",
  "thin_description",
  "potential_legal_or_compliance_exposure",
]);

// SLA hours by urgency
export const SLA_HOURS: Record<string, number> = {
  critical: 4,
  high: 24,
  normal: 72,
  low: 120,
  unknown: 72,
};
