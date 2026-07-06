import { describe, expect, it } from "vitest";
import { classifyEnquiry } from "../classify";
import { normalizeEnquiry } from "../normalize";

function classify(description: string, overrides = {}) {
  return classifyEnquiry(
    normalizeEnquiry({
      id: "T",
      submittedAt: "2026-01-01T00:00:00Z",
      description,
      industry: "SaaS",
      companySize: "100 employees",
      urgency: "normal",
      ...overrides,
    })
  );
}

describe("classifyEnquiry", () => {
  it("classifies clear Data & AI request", () => {
    const result = classify(
      "We need help cleaning up our weekly revenue dashboard and replacing manual spreadsheet reporting."
    );
    expect(result.serviceLine).toBe("data_ai");
    expect(result.confidence).toBeGreaterThan(0.5);
    expect(result.matchedSignals.length).toBeGreaterThan(0);
  });

  it("classifies CRM implementation as Technology", () => {
    const result = classify(
      "We need a partner to implement a new CRM and connect it to marketing automation."
    );
    expect(result.serviceLine).toBe("technology_implementation");
  });

  it("classifies SOC 2 as Risk & Compliance", () => {
    const result = classify(
      "We are preparing for SOC 2 and need help mapping controls and evidence collection."
    );
    expect(result.serviceLine).toBe("risk_compliance");
  });

  it("routes vague description to unknown with low confidence", () => {
    const result = classify("Need help with systems.", {
      industry: "Unknown",
      companySize: "unknown",
    });
    expect(result.serviceLine).toBe("unknown");
    expect(result.riskFlags).toContain("thin_description");
    expect(result.riskFlags).toContain("unclear_service_line");
    expect(result.confidence).toBeLessThan(0.55);
  });

  it("flags multi-service scope for broad transformation requests", () => {
    const result = classify(
      "We want someone to tell us what to fix first across reporting, process, tech stack, and org structure.",
      { industry: "Healthcare", companySize: "6000 employees", urgency: "high" }
    );
    expect(result.riskFlags).toContain("multi_service_scope");
  });

  it("flags regulated industry for healthcare", () => {
    const result = classify(
      "Our hospital network wants to evaluate AI automation for prior authorization workflows.",
      { industry: "Healthcare", companySize: "8000 employees", urgency: "high" }
    );
    expect(result.riskFlags).toContain("regulated_industry");
  });
});
