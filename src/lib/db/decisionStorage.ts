import type { EnrichmentSource, TriageDecision } from "@/lib/schemas";

export function resolveEnrichmentSource(
  decision: TriageDecision
): EnrichmentSource {
  return decision.enrichmentSource ?? "rules";
}

export function decisionForStorage(decision: TriageDecision): TriageDecision {
  const enrichmentSource = resolveEnrichmentSource(decision);
  return { ...decision, enrichmentSource };
}

export function parseStoredDecision(
  decisionJson: string,
  enrichmentSourceColumn?: string | null
): TriageDecision {
  const decision = JSON.parse(decisionJson) as TriageDecision;

  if (decision.enrichmentSource) {
    return decision;
  }

  if (enrichmentSourceColumn === "llm" || enrichmentSourceColumn === "rules") {
    return { ...decision, enrichmentSource: enrichmentSourceColumn };
  }

  return { ...decision, enrichmentSource: "rules" };
}
