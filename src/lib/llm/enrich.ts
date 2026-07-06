import type {
  ClassificationResult,
  Complexity,
  Enrichment,
  NormalizedEnquiry,
} from "@/lib/schemas";
import {
  COMPLEXITY_LABELS,
  SERVICE_LINE_LABELS,
} from "@/lib/schemas";

export interface LlmEnrichmentPayload {
  needSummary: string;
  missingInformation: string[];
  suggestedDiscoveryQuestions: string[];
  likelyNextStep: string;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

export function validateEnrichment(raw: unknown): LlmEnrichmentPayload | null {
  if (!raw || typeof raw !== "object") return null;

  const obj = raw as Record<string, unknown>;

  if (
    !isNonEmptyString(obj.needSummary) ||
    !isNonEmptyString(obj.likelyNextStep) ||
    !isStringArray(obj.missingInformation) ||
    !isStringArray(obj.suggestedDiscoveryQuestions)
  ) {
    return null;
  }

  return {
    needSummary: obj.needSummary.trim(),
    likelyNextStep: obj.likelyNextStep.trim(),
    missingInformation: obj.missingInformation.map((item) => item.trim()),
    suggestedDiscoveryQuestions: obj.suggestedDiscoveryQuestions.map((item) =>
      item.trim()
    ),
  };
}

const ENRICHMENT_PROMPT = `You are an intake triage assistant for professional services enquiries.
Given an enquiry and its deterministic classification, produce tailored enrichment for a human reviewer.
Return ONLY valid JSON with these fields:
- needSummary: string (2-3 sentences summarizing the client's need in context)
- missingInformation: string[] (specific gaps for THIS enquiry, not generic)
- suggestedDiscoveryQuestions: string[] (3-5 tailored questions referencing the enquiry)
- likelyNextStep: string (one concrete recommended next action for the reviewer)`;

export async function generateLlmEnrichment(
  enquiry: NormalizedEnquiry,
  classification: ClassificationResult,
  complexity: Complexity
): Promise<Enrichment | null> {
  const { getLlmConfig } = await import("@/lib/db/settingsRepository");
  const { chatJson } = await import("@/lib/llm/connector");

  const config = getLlmConfig();
  if (config.mode === "disabled") {
    return null;
  }

  const userContent = JSON.stringify({
    description: enquiry.description,
    industry: enquiry.originalIndustry,
    companySize: enquiry.originalCompanySize,
    urgency: enquiry.originalUrgency,
    serviceLine: classification.serviceLine,
    serviceLineLabel: SERVICE_LINE_LABELS[classification.serviceLine],
    complexity,
    complexityLabel: COMPLEXITY_LABELS[complexity],
    matchedSignals: classification.matchedSignals,
    riskFlags: classification.riskFlags,
  });

  const payload = await chatJson(config, [
    { role: "system", content: ENRICHMENT_PROMPT },
    { role: "user", content: userContent },
  ], validateEnrichment);

  if (!payload) {
    return null;
  }

  return {
    needSummary: payload.needSummary,
    keySignals: classification.matchedSignals,
    missingInformation: payload.missingInformation,
    suggestedDiscoveryQuestions: payload.suggestedDiscoveryQuestions,
    likelyNextStep: payload.likelyNextStep,
  };
}
