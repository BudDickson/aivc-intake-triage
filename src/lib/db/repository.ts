import "server-only";

import type {
  Complexity,
  EnquiryInput,
  LabeledEnquiry,
  ServiceLine,
  TriageDecision,
} from "@/lib/schemas";
import type { ReviewMap, ReviewRecord } from "@/lib/reviews";
import { triageEnquiryEnriched } from "@/lib/triage";
import { newId } from "@/lib/ids";
import { getDb } from "./connection";
import { updateTriageDecision } from "./decisionRepository";
import { parseStoredDecision, decisionForStorage } from "./decisionStorage";
import { insertEnquiryWithDecision } from "./seed";

export interface EnquiryWithDecision {
  enquiry: EnquiryInput & {
    expectedServiceLine?: ServiceLine;
    expectedComplexity?: Complexity;
    source?: "seed" | "live";
  };
  decision: TriageDecision;
}

interface EnquiryRow {
  id: string;
  submitted_at: string;
  description: string;
  industry: string;
  company_size: string;
  urgency: string;
  expected_service_line: ServiceLine | null;
  expected_complexity: Complexity | null;
  source: "seed" | "live";
}

interface DecisionRow {
  decision_json: string;
  enrichment_source?: string | null;
}

interface ReviewRow {
  enquiry_id: string;
  service_line: ServiceLine;
  complexity: Complexity;
  approved: number;
  approved_at: string;
}

function mapEnquiryRow(row: EnquiryRow): EnquiryWithDecision["enquiry"] {
  const enquiry: EnquiryWithDecision["enquiry"] = {
    id: row.id,
    submittedAt: row.submitted_at,
    description: row.description,
    industry: row.industry,
    companySize: row.company_size,
    urgency: row.urgency,
    source: row.source,
  };

  if (row.expected_service_line) {
    enquiry.expectedServiceLine = row.expected_service_line;
  }
  if (row.expected_complexity) {
    enquiry.expectedComplexity = row.expected_complexity;
  }

  return enquiry;
}

export function listEnquiriesWithDecisions(): EnquiryWithDecision[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT e.*, d.decision_json, d.enrichment_source
       FROM enquiries e
       JOIN triage_decisions d ON d.enquiry_id = e.id
       ORDER BY e.submitted_at DESC`
    )
    .all() as unknown as (EnquiryRow & DecisionRow)[];

  return rows.map((row) => ({
    enquiry: mapEnquiryRow(row),
    decision: parseStoredDecision(
      row.decision_json,
      row.enrichment_source
    ),
  }));
}

export function getEnquiryById(
  enquiryId: string
): EnquiryWithDecision | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT e.*, d.decision_json, d.enrichment_source
       FROM enquiries e
       JOIN triage_decisions d ON d.enquiry_id = e.id
       WHERE e.id = ?`
    )
    .get(enquiryId) as unknown as (EnquiryRow & DecisionRow) | undefined;

  if (!row) return null;

  return {
    enquiry: mapEnquiryRow(row),
    decision: parseStoredDecision(row.decision_json, row.enrichment_source),
  };
}

export async function reevaluateEnquiry(
  enquiryId: string
): Promise<EnquiryWithDecision | null> {
  const existing = getEnquiryById(enquiryId);
  if (!existing) return null;

  const { enquiry } = existing;
  const decision = await triageEnquiryEnriched({
    id: enquiry.id,
    submittedAt: enquiry.submittedAt,
    description: enquiry.description,
    industry: enquiry.industry,
    companySize: enquiry.companySize,
    urgency: enquiry.urgency,
  });

  const db = getDb();
  updateTriageDecision(db, enquiryId, decision);

  return { enquiry, decision: decisionForStorage(decision) };
}

export async function createEnquiry(input: {
  description: string;
  industry: string;
  companySize: string;
  urgency: string;
}): Promise<EnquiryWithDecision> {
  const db = getDb();
  const id = newId();
  const submittedAt = new Date().toISOString();

  const enquiryInput: EnquiryInput = {
    id,
    submittedAt,
    description: input.description,
    industry: input.industry,
    companySize: input.companySize,
    urgency: input.urgency,
  };

  const decision = await triageEnquiryEnriched(enquiryInput);

  insertEnquiryWithDecision(
    db,
    {
      ...enquiryInput,
      source: "live",
    },
    decision
  );

  return {
    enquiry: { ...enquiryInput, source: "live" },
    decision: decisionForStorage(decision),
  };
}

export function getReviews(): ReviewMap {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM reviews").all() as unknown as ReviewRow[];

  const map: ReviewMap = {};
  for (const row of rows) {
    map[row.enquiry_id] = {
      enquiryId: row.enquiry_id,
      serviceLine: row.service_line,
      complexity: row.complexity,
      approved: row.approved === 1,
      approvedAt: row.approved_at,
    };
  }
  return map;
}

export function upsertReview(record: ReviewRecord): ReviewRecord {
  const db = getDb();

  db.prepare(
    `INSERT INTO reviews (id, enquiry_id, service_line, complexity, approved, approved_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(enquiry_id) DO UPDATE SET
       service_line = excluded.service_line,
       complexity = excluded.complexity,
       approved = excluded.approved,
       approved_at = excluded.approved_at`
  ).run(
    newId(),
    record.enquiryId,
    record.serviceLine,
    record.complexity,
    record.approved ? 1 : 0,
    record.approvedAt
  );

  return record;
}

export function getLabeledEvaluationRows(): {
  enquiry: LabeledEnquiry;
  decision: TriageDecision;
}[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT e.*, d.decision_json, d.enrichment_source
       FROM enquiries e
       JOIN triage_decisions d ON d.enquiry_id = e.id
       WHERE e.expected_service_line IS NOT NULL
         AND e.expected_complexity IS NOT NULL
       ORDER BY e.submitted_at ASC`
    )
    .all() as unknown as (EnquiryRow & DecisionRow)[];

  return rows.map((row) => ({
    enquiry: {
      ...mapEnquiryRow(row),
      expectedServiceLine: row.expected_service_line!,
      expectedComplexity: row.expected_complexity!,
    },
    decision: parseStoredDecision(row.decision_json, row.enrichment_source),
  }));
}
