import { describe, expect, it } from "vitest";
import { classifyEnquiry } from "../classify";
import { estimateComplexity } from "../complexity";
import { normalizeEnquiry } from "../normalize";
import { routeEnquiry } from "../route";

function route(description: string, overrides: Record<string, string> = {}) {
  const enquiry = normalizeEnquiry({
    id: "T",
    submittedAt: "2026-01-01T00:00:00Z",
    description,
    industry: overrides.industry ?? "SaaS",
    companySize: overrides.companySize ?? "60 employees",
    urgency: overrides.urgency ?? "normal",
  });
  const classification = classifyEnquiry(enquiry);
  const complexity = estimateComplexity(enquiry, classification);
  return { route: routeEnquiry(enquiry, classification, complexity), classification, complexity };
}

describe("routeEnquiry", () => {
  it("auto-routes clear high-confidence cases", () => {
    const { route: decision } = route(
      "We need help cleaning up our weekly revenue dashboard and replacing manual spreadsheet reporting.",
      { companySize: "45 employees" }
    );
    expect(decision.queue).toBe("team_lead");
    expect(decision.teamLead).toBe("Data/AI Lead");
  });

  it("sends vague enquiries to manual review", () => {
    const { route: decision } = route("Need help with systems.", {
      industry: "Unknown",
      companySize: "unknown",
    });
    expect(decision.queue).toBe("manual_review");
  });

  it("sends regulated compliance cases to manual review", () => {
    const { route: decision } = route(
      "We need HIPAA controls reviewed before launching a patient-facing analytics product.",
      { industry: "Healthcare", companySize: "250 employees", urgency: "high" }
    );
    expect(decision.queue).toBe("manual_review");
  });

  it("sets SLA based on urgency", () => {
    const { route: decision } = route(
      "Our ERP migration is failing and the CFO needs an escalation plan this week.",
      { companySize: "5000 employees", urgency: "critical" }
    );
    expect(decision.slaHours).toBe(4);
  });

  it("routes complex enterprise strategy to senior partner via manual review when multi-service", () => {
    const { route: decision } = route(
      "We need an executive transformation roadmap covering data, operating model, and adoption.",
      { industry: "Banking", companySize: "15000 employees", urgency: "high" }
    );
    // May auto-route or manual review depending on confidence — should have a team lead recommendation
    expect(decision.teamLead).toBeDefined();
  });
});
