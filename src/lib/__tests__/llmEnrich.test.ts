import { describe, expect, it } from "vitest";
import { validateEnrichment } from "@/lib/llm/enrich";

describe("validateEnrichment", () => {
  it("accepts valid enrichment payload", () => {
    expect(
      validateEnrichment({
        needSummary: "Manufacturing client needs a growth strategy.",
        missingInformation: ["Timeline", "Budget"],
        suggestedDiscoveryQuestions: [
          "What outcomes matter in the next 12 months?",
          "Who sponsors this initiative?",
        ],
        likelyNextStep: "Schedule a strategy workshop.",
      })
    ).toEqual({
      needSummary: "Manufacturing client needs a growth strategy.",
      missingInformation: ["Timeline", "Budget"],
      suggestedDiscoveryQuestions: [
        "What outcomes matter in the next 12 months?",
        "Who sponsors this initiative?",
      ],
      likelyNextStep: "Schedule a strategy workshop.",
    });
  });

  it("rejects missing needSummary", () => {
    expect(
      validateEnrichment({
        missingInformation: ["Timeline"],
        suggestedDiscoveryQuestions: ["What is the deadline?"],
        likelyNextStep: "Call the client.",
      })
    ).toBeNull();
  });

  it("rejects empty discovery questions array", () => {
    expect(
      validateEnrichment({
        needSummary: "Summary",
        missingInformation: ["Timeline"],
        suggestedDiscoveryQuestions: [],
        likelyNextStep: "Call the client.",
      })
    ).toBeNull();
  });

  it("rejects non-string array items", () => {
    expect(
      validateEnrichment({
        needSummary: "Summary",
        missingInformation: [123],
        suggestedDiscoveryQuestions: ["Question?"],
        likelyNextStep: "Call the client.",
      })
    ).toBeNull();
  });
});
