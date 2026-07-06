import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/llm/enrich", () => ({
  generateLlmEnrichment: vi.fn(),
}));

import { generateLlmEnrichment } from "@/lib/llm/enrich";
import { triageEnquiry, triageEnquiryEnriched } from "@/lib/triage";

const sampleInput = {
  id: "TEST-001",
  submittedAt: "2026-01-15T10:00:00.000Z",
  description:
    "Our leadership team needs a 3-year growth strategy and operating model redesign.",
  industry: "Manufacturing",
  companySize: "1200 employees",
  urgency: "normal",
};

const mockedGenerate = vi.mocked(generateLlmEnrichment);

describe("triageEnquiryEnriched", () => {
  beforeEach(() => {
    mockedGenerate.mockReset();
  });

  it("falls back to rules enrichment when LLM enrichment returns null", async () => {
    mockedGenerate.mockResolvedValue(null);

    const rulesDecision = triageEnquiry(sampleInput);
    const enrichedDecision = await triageEnquiryEnriched(sampleInput);

    expect(enrichedDecision.enrichmentSource).toBe("rules");
    expect(enrichedDecision.serviceLine).toBe(rulesDecision.serviceLine);
    expect(enrichedDecision.complexity).toBe(rulesDecision.complexity);
    expect(enrichedDecision.route).toEqual(rulesDecision.route);
    expect(enrichedDecision.enrichment).toEqual(rulesDecision.enrichment);
  });

  it("uses LLM enrichment when available", async () => {
    const llmEnrichment = {
      needSummary: "Tailored LLM summary for strategy engagement.",
      keySignals: ["growth strategy"],
      missingInformation: ["Board approval timeline"],
      suggestedDiscoveryQuestions: [
        "Which business units are in scope for the operating model redesign?",
      ],
      likelyNextStep: "Book executive alignment session.",
    };
    mockedGenerate.mockResolvedValue(llmEnrichment);

    const enrichedDecision = await triageEnquiryEnriched(sampleInput);

    expect(enrichedDecision.enrichmentSource).toBe("llm");
    expect(enrichedDecision.enrichment).toEqual(llmEnrichment);
    expect(enrichedDecision.serviceLine).toBe("strategy_transformation");
  });
});

describe("triageEnquiry", () => {
  it("marks enrichment source as rules", () => {
    const decision = triageEnquiry(sampleInput);
    expect(decision.enrichmentSource).toBe("rules");
  });
});
