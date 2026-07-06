import { NextResponse } from "next/server";
import { getReviews, upsertReview } from "@/lib/db/repository";
import type { ReviewRecord } from "@/lib/reviews";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID_SERVICE_LINES = new Set([
  "strategy_transformation",
  "data_ai",
  "technology_implementation",
  "risk_compliance",
  "operations_improvement",
  "financial_advisory",
  "people_change",
  "unknown",
]);

const VALID_COMPLEXITIES = new Set(["simple", "moderate", "complex"]);

function isValidReviewRecord(value: unknown): value is ReviewRecord {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.enquiryId === "string" &&
    typeof r.serviceLine === "string" &&
    VALID_SERVICE_LINES.has(r.serviceLine) &&
    typeof r.complexity === "string" &&
    VALID_COMPLEXITIES.has(r.complexity) &&
    typeof r.approved === "boolean" &&
    typeof r.approvedAt === "string"
  );
}

export async function GET() {
  try {
    const reviews = getReviews();
    return NextResponse.json(reviews);
  } catch (error) {
    console.error("GET /api/reviews failed:", error);
    return NextResponse.json(
      { error: "Failed to load reviews" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!isValidReviewRecord(body)) {
      return NextResponse.json(
        { error: "Invalid review record" },
        { status: 400 }
      );
    }

    const saved = upsertReview(body);
    return NextResponse.json(saved);
  } catch (error) {
    console.error("POST /api/reviews failed:", error);
    return NextResponse.json(
      { error: "Failed to save review" },
      { status: 500 }
    );
  }
}
