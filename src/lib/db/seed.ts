import type { DatabaseSync } from "node:sqlite";
import { syntheticEnquiries } from "@/data/syntheticEnquiries";
import { triageEnquiry } from "@/lib/triage";
import type { TriageDecision } from "@/lib/schemas";
import { insertTriageDecision } from "./decisionRepository";

function insertEnquiryWithDecision(
  database: DatabaseSync,
  enquiry: {
    id: string;
    submittedAt: string;
    description: string;
    industry: string;
    companySize: string;
    urgency: string;
    expectedServiceLine?: string | null;
    expectedComplexity?: string | null;
    source: "seed" | "live";
  },
  decision: TriageDecision
) {
  const now = new Date().toISOString();

  database
    .prepare(
      `INSERT INTO enquiries (
        id, submitted_at, description, industry, company_size, urgency,
        expected_service_line, expected_complexity, source, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      enquiry.id,
      enquiry.submittedAt,
      enquiry.description,
      enquiry.industry,
      enquiry.companySize,
      enquiry.urgency,
      enquiry.expectedServiceLine ?? null,
      enquiry.expectedComplexity ?? null,
      enquiry.source,
      now
    );

  insertTriageDecision(database, enquiry.id, decision);
}

export function seedDatabase(database: DatabaseSync) {
  const count = database
    .prepare("SELECT COUNT(*) as count FROM enquiries")
    .get() as unknown as { count: number };

  if (count.count > 0) return;

  for (const labelled of syntheticEnquiries) {
    const decision = triageEnquiry(labelled);
    insertEnquiryWithDecision(
      database,
      {
        id: labelled.id,
        submittedAt: labelled.submittedAt,
        description: labelled.description,
        industry: labelled.industry,
        companySize: labelled.companySize,
        urgency: labelled.urgency,
        expectedServiceLine: labelled.expectedServiceLine,
        expectedComplexity: labelled.expectedComplexity,
        source: "seed",
      },
      decision
    );
  }
}

export { insertEnquiryWithDecision };
