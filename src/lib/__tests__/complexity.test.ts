import { describe, expect, it } from "vitest";
import { classifyEnquiry } from "../classify";
import { estimateComplexity } from "../complexity";
import { normalizeEnquiry } from "../normalize";

function estimate(
  description: string,
  overrides: Record<string, string> = {}
) {
  const enquiry = normalizeEnquiry({
    id: "T",
    submittedAt: "2026-01-01T00:00:00Z",
    description,
    industry: overrides.industry ?? "SaaS",
    companySize: overrides.companySize ?? "60 employees",
    urgency: overrides.urgency ?? "normal",
  });
  const classification = classifyEnquiry(enquiry);
  return estimateComplexity(enquiry, classification);
}

describe("estimateComplexity", () => {
  it("rates small dashboard cleanup as simple", () => {
    expect(
      estimate(
        "We need help cleaning up our weekly revenue dashboard and replacing manual spreadsheet reporting.",
        { companySize: "45 employees" }
      )
    ).toBe("simple");
  });

  it("escalates enterprise healthcare AI to complex", () => {
    expect(
      estimate(
        "Our hospital network wants to evaluate AI automation for prior authorization workflows across several departments.",
        { industry: "Healthcare", companySize: "8000 employees", urgency: "high" }
      )
    ).toBe("complex");
  });

  it("escalates critical ERP failure to complex", () => {
    expect(
      estimate(
        "Our ERP migration is failing and the CFO needs an escalation plan this week.",
        { companySize: "5000 employees", urgency: "critical" }
      )
    ).toBe("complex");
  });

  it("rates mid-market CRM implementation as moderate", () => {
    expect(
      estimate(
        "We need a partner to implement a new CRM and connect it to marketing automation.",
        { companySize: "220 employees" }
      )
    ).toBe("moderate");
  });
});
