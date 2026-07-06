import type { TriageDecision } from "./schemas";

/**
 * Optional LLM classifier output shape — narrower than full TriageDecision.
 * Routing is NEVER derived from this; it only informs classification/enrichment.
 */
export interface ModelClassification {
  serviceLine: TriageDecision["serviceLine"];
  complexity: TriageDecision["complexity"];
  confidence: number;
  rationale: string;
  keySignals: string[];
  riskFlags: TriageDecision["riskFlags"];
  needSummary: string;
  missingInformation: string[];
  suggestedDiscoveryQuestions: string[];
}

export interface LLMClassifierProvider {
  name: string;
  classify(input: {
    description: string;
    industry: string;
    companySize: string;
    urgency: string;
  }): Promise<ModelClassification | null>;
}

/**
 * Default provider: wraps the deterministic rule-based classifier.
 * No external API calls — works offline. Swap for a real LLM provider in production.
 */
export class DeterministicClassifierProvider implements LLMClassifierProvider {
  name = "deterministic-rules";

  async classify(input: {
    description: string;
    industry: string;
    companySize: string;
    urgency: string;
  }): Promise<ModelClassification | null> {
    const { triageEnquiry } = await import("./triage");

    const decision = triageEnquiry({
      id: "llm-seam-temp",
      submittedAt: new Date().toISOString(),
      description: input.description,
      industry: input.industry,
      companySize: input.companySize,
      urgency: input.urgency,
    });

    return {
      serviceLine: decision.serviceLine,
      complexity: decision.complexity,
      confidence: decision.confidence,
      rationale: decision.rationale,
      keySignals: decision.enrichment.keySignals,
      riskFlags: decision.riskFlags,
      needSummary: decision.enrichment.needSummary,
      missingInformation: decision.enrichment.missingInformation,
      suggestedDiscoveryQuestions:
        decision.enrichment.suggestedDiscoveryQuestions,
    };
  }
}

/** Validate LLM output before use — rejects malformed responses. */
export function validateModelClassification(
  raw: unknown
): ModelClassification | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const validServiceLines = [
    "strategy_transformation",
    "data_ai",
    "technology_implementation",
    "risk_compliance",
    "operations_improvement",
    "financial_advisory",
    "people_change",
    "unknown",
  ];
  const validComplexities = ["simple", "moderate", "complex"];

  if (
    typeof obj.serviceLine !== "string" ||
    !validServiceLines.includes(obj.serviceLine) ||
    typeof obj.complexity !== "string" ||
    !validComplexities.includes(obj.complexity) ||
    typeof obj.confidence !== "number" ||
    obj.confidence < 0 ||
    obj.confidence > 1
  ) {
    return null;
  }

  return obj as unknown as ModelClassification;
}

// Singleton default — deterministic, no API key needed
export const defaultClassifierProvider = new DeterministicClassifierProvider();
