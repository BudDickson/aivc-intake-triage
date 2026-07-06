import { NextResponse } from "next/server";
import { getLabeledEvaluationRows } from "@/lib/db/repository";
import { buildEvaluationReport } from "@/lib/evaluate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const labeledRows = getLabeledEvaluationRows();
    const report = buildEvaluationReport(
      labeledRows.map(({ enquiry, decision }) => ({
        enquiryId: enquiry.id,
        description: enquiry.description,
        expectedServiceLine: enquiry.expectedServiceLine,
        expectedComplexity: enquiry.expectedComplexity,
        decision,
      }))
    );

    return NextResponse.json(report);
  } catch (error) {
    console.error("GET /api/evaluation failed:", error);
    return NextResponse.json(
      { error: "Failed to run evaluation" },
      { status: 500 }
    );
  }
}
