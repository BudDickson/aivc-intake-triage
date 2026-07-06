import type { EnquiryInput, TriageDecision } from "./schemas";
import { MODEL_VERSION } from "./schemas";
import { classifyEnquiry } from "./classify";
import { estimateComplexity } from "./complexity";
import { buildEnrichment } from "./enrich";
import { normalizeEnquiry } from "./normalize";
import { buildRationale, routeEnquiry } from "./route";

/**
 * Full deterministic triage pipeline.
 * Orchestrates: normalize → classify → complexity → enrich → route.
 * Routing policy is always applied in code, never delegated to a model.
 */
export function triageEnquiry(input: EnquiryInput): TriageDecision {
  const normalized = normalizeEnquiry(input);
  const classification = classifyEnquiry(normalized);
  const complexity = estimateComplexity(normalized, classification);
  const enrichment = buildEnrichment(normalized, classification, complexity);
  const route = routeEnquiry(normalized, classification, complexity);
  const rationale = buildRationale(classification, complexity, route);

  return {
    enquiryId: input.id,
    serviceLine: classification.serviceLine,
    complexity,
    confidence: classification.confidence,
    route,
    enrichment,
    enrichmentSource: "rules",
    rationale,
    riskFlags: classification.riskFlags,
    modelVersion: MODEL_VERSION,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Deterministic classify + route; enrichment from LLM when configured,
 * otherwise falls back to templated rules enrichment.
 */
export async function triageEnquiryEnriched(
  input: EnquiryInput
): Promise<TriageDecision> {
  const normalized = normalizeEnquiry(input);
  const classification = classifyEnquiry(normalized);
  const complexity = estimateComplexity(normalized, classification);
  const route = routeEnquiry(normalized, classification, complexity);
  const rationale = buildRationale(classification, complexity, route);

  const { generateLlmEnrichment } = await import("@/lib/llm/enrich");
  const llmEnrichment = await generateLlmEnrichment(
    normalized,
    classification,
    complexity
  );
  const rulesEnrichment = buildEnrichment(
    normalized,
    classification,
    complexity
  );
  const enrichment = llmEnrichment ?? rulesEnrichment;

  return {
    enquiryId: input.id,
    serviceLine: classification.serviceLine,
    complexity,
    confidence: classification.confidence,
    route,
    enrichment,
    enrichmentSource: llmEnrichment ? "llm" : "rules",
    rationale,
    riskFlags: classification.riskFlags,
    modelVersion: MODEL_VERSION,
    createdAt: new Date().toISOString(),
  };
}
