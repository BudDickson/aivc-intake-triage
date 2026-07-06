import type { DatabaseSync } from "node:sqlite";
import type { TriageDecision } from "@/lib/schemas";
import { newId } from "@/lib/ids";
import {
  decisionForStorage,
  resolveEnrichmentSource,
} from "./decisionStorage";

export function insertTriageDecision(
  database: DatabaseSync,
  enquiryId: string,
  decision: TriageDecision
) {
  const stored = decisionForStorage(decision);

  database
    .prepare(
      `INSERT INTO triage_decisions (
        id, enquiry_id, decision_json, service_line, complexity, confidence,
        queue, enrichment_source, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      newId(),
      enquiryId,
      JSON.stringify(stored),
      stored.serviceLine,
      stored.complexity,
      stored.confidence,
      stored.route.queue,
      resolveEnrichmentSource(stored),
      stored.createdAt
    );
}

export function updateTriageDecision(
  database: DatabaseSync,
  enquiryId: string,
  decision: TriageDecision
) {
  const stored = decisionForStorage(decision);

  const result = database
    .prepare(
      `UPDATE triage_decisions
       SET decision_json = ?,
           service_line = ?,
           complexity = ?,
           confidence = ?,
           queue = ?,
           enrichment_source = ?,
           created_at = ?
       WHERE enquiry_id = ?`
    )
    .run(
      JSON.stringify(stored),
      stored.serviceLine,
      stored.complexity,
      stored.confidence,
      stored.route.queue,
      resolveEnrichmentSource(stored),
      stored.createdAt,
      enquiryId
    );

  if (result.changes === 0) {
    throw new Error(`No triage decision found for enquiry ${enquiryId}`);
  }
}
