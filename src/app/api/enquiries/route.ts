import { NextResponse } from "next/server";
import {
  createEnquiry,
  listEnquiriesWithDecisions,
} from "@/lib/db/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = listEnquiriesWithDecisions();
    return NextResponse.json(rows);
  } catch (error) {
    console.error("GET /api/enquiries failed:", error);
    return NextResponse.json(
      { error: "Failed to load enquiries" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { description, industry, companySize, urgency } = body;

    if (!description || typeof description !== "string") {
      return NextResponse.json(
        { error: "description is required" },
        { status: 400 }
      );
    }

    const result = await createEnquiry({
      description,
      industry: industry ?? "",
      companySize: companySize ?? "",
      urgency: urgency ?? "normal",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/enquiries failed:", error);
    return NextResponse.json(
      { error: "Failed to create enquiry" },
      { status: 500 }
    );
  }
}
