import type {
  CompanySize,
  EnquiryInput,
  NormalizedEnquiry,
  Urgency,
} from "./schemas";

const THIN_DESCRIPTION_THRESHOLD = 30;

function parseEmployeeCount(text: string): number | null {
  const match = text.match(/(\d[\d,]*)\s*(employees|staff|people|fte|headcount)?/i);
  if (match) {
    return parseInt(match[1].replace(/,/g, ""), 10);
  }
  const numOnly = text.match(/^(\d+)$/);
  if (numOnly) return parseInt(numOnly[1], 10);
  return null;
}

export function normalizeCompanySize(raw: string): CompanySize {
  const lower = raw.trim().toLowerCase();
  if (!lower || lower === "unknown" || lower === "n/a") return "unknown";

  if (
    lower.includes("enterprise") ||
    lower.includes("large") ||
    lower.includes("5000+") ||
    lower.includes("10,000")
  ) {
    return "enterprise";
  }
  if (lower.includes("mid") || lower.includes("medium")) return "mid_market";
  if (lower.includes("small") || lower.includes("startup")) return "small";

  const count = parseEmployeeCount(lower);
  if (count !== null) {
    if (count < 100) return "small";
    if (count < 1000) return "mid_market";
    return "enterprise";
  }

  return "unknown";
}

export function normalizeUrgency(raw: string): Urgency {
  const lower = raw.trim().toLowerCase();
  if (!lower || lower === "unknown") return "unknown";
  if (lower.includes("critical") || lower.includes("urgent") || lower === "asap")
    return lower.includes("critical") ? "critical" : "high";
  if (lower.includes("high")) return "high";
  if (lower.includes("low")) return "low";
  return "normal";
}

export function normalizeIndustry(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === "unknown") return "unknown";
  return trimmed.toLowerCase();
}

export function assessDescriptionQuality(
  description: string
): "adequate" | "thin" | "empty" {
  const trimmed = description.trim();
  if (!trimmed) return "empty";
  if (trimmed.length < THIN_DESCRIPTION_THRESHOLD) return "thin";
  return "adequate";
}

export function normalizeEnquiry(input: EnquiryInput): NormalizedEnquiry {
  return {
    id: input.id,
    submittedAt: input.submittedAt,
    description: input.description.trim(),
    originalIndustry: input.industry,
    normalizedIndustry: normalizeIndustry(input.industry),
    originalCompanySize: input.companySize,
    normalizedCompanySize: normalizeCompanySize(input.companySize),
    originalUrgency: input.urgency,
    normalizedUrgency: normalizeUrgency(input.urgency),
    descriptionQuality: assessDescriptionQuality(input.description),
  };
}
