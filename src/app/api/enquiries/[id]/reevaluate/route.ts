import { NextResponse } from "next/server";
import { reevaluateEnquiry } from "@/lib/db/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await reevaluateEnquiry(id);

    if (!result) {
      return NextResponse.json(
        { error: "Enquiry not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/enquiries/[id]/reevaluate failed:", error);
    return NextResponse.json(
      { error: "Failed to re-evaluate enquiry" },
      { status: 500 }
    );
  }
}
