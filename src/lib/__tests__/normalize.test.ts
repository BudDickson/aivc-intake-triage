import { describe, expect, it } from "vitest";
import {
  assessDescriptionQuality,
  normalizeCompanySize,
  normalizeEnquiry,
  normalizeUrgency,
} from "../normalize";

describe("normalizeCompanySize", () => {
  it("parses employee counts", () => {
    expect(normalizeCompanySize("45 employees")).toBe("small");
    expect(normalizeCompanySize("8000 employees")).toBe("enterprise");
    expect(normalizeCompanySize("220 employees")).toBe("mid_market");
    expect(normalizeCompanySize("1200 employees")).toBe("enterprise");
  });

  it("handles unknown values", () => {
    expect(normalizeCompanySize("unknown")).toBe("unknown");
    expect(normalizeCompanySize("")).toBe("unknown");
  });

  it("handles keyword sizes", () => {
    expect(normalizeCompanySize("small startup")).toBe("small");
    expect(normalizeCompanySize("enterprise")).toBe("enterprise");
  });
});

describe("normalizeUrgency", () => {
  it("maps urgency levels", () => {
    expect(normalizeUrgency("low")).toBe("low");
    expect(normalizeUrgency("normal")).toBe("normal");
    expect(normalizeUrgency("high")).toBe("high");
    expect(normalizeUrgency("critical")).toBe("critical");
  });

  it("handles unknown", () => {
    expect(normalizeUrgency("unknown")).toBe("unknown");
    expect(normalizeUrgency("")).toBe("unknown");
  });
});

describe("assessDescriptionQuality", () => {
  it("detects empty and thin descriptions", () => {
    expect(assessDescriptionQuality("")).toBe("empty");
    expect(assessDescriptionQuality("Need help with systems.")).toBe("thin");
    expect(
      assessDescriptionQuality(
        "We need help cleaning up our weekly revenue dashboard and replacing manual spreadsheet reporting."
      )
    ).toBe("adequate");
  });
});

describe("normalizeEnquiry", () => {
  it("preserves original values while normalizing", () => {
    const result = normalizeEnquiry({
      id: "T1",
      submittedAt: "2026-01-01T00:00:00Z",
      description: "Need help with systems.",
      industry: "Healthcare",
      companySize: "8000 employees",
      urgency: "high",
    });

    expect(result.originalIndustry).toBe("Healthcare");
    expect(result.normalizedIndustry).toBe("healthcare");
    expect(result.normalizedCompanySize).toBe("enterprise");
    expect(result.normalizedUrgency).toBe("high");
    expect(result.descriptionQuality).toBe("thin");
  });
});
