import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import {
  decisionForStorage,
  parseStoredDecision,
  resolveEnrichmentSource,
} from "@/lib/db/decisionStorage";
import {
  insertTriageDecision,
  updateTriageDecision,
} from "@/lib/db/decisionRepository";
import type { TriageDecision } from "@/lib/schemas";

function sampleDecision(source: "llm" | "rules"): TriageDecision {
  return {
    enquiryId: "00000000-0000-4000-8000-00000000beef",
    serviceLine: "data_ai",
    complexity: "moderate",
    confidence: 0.82,
    route: {
      queue: "team_lead",
      teamLead: "Data/AI Lead",
      reason: "Auto-routed",
      slaHours: 48,
    },
    enrichment: {
      needSummary: "LLM-tailored summary for the client need.",
      keySignals: ["data warehouse"],
      missingInformation: ["Timeline"],
      suggestedDiscoveryQuestions: ["What systems hold the data today?"],
      likelyNextStep: "Schedule discovery workshop.",
    },
    enrichmentSource: source,
    rationale: "Classified as Data & AI",
    riskFlags: [],
    modelVersion: "rules-v1.0.0",
    createdAt: "2026-01-15T10:00:00.000Z",
  };
}

const TEST_ENQUIRY_ID = "00000000-0000-4000-8000-00000000beef";

function createTestDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE triage_decisions (
      id TEXT PRIMARY KEY,
      enquiry_id TEXT NOT NULL UNIQUE,
      decision_json TEXT NOT NULL,
      service_line TEXT NOT NULL,
      complexity TEXT NOT NULL,
      confidence REAL NOT NULL,
      queue TEXT NOT NULL,
      enrichment_source TEXT NOT NULL DEFAULT 'rules',
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

describe("decisionStorage", () => {
  it("defaults missing enrichment source to rules", () => {
    const decision = sampleDecision("llm");
    delete (decision as { enrichmentSource?: string }).enrichmentSource;
    expect(resolveEnrichmentSource(decision)).toBe("rules");
  });

  it("parses enrichment source from dedicated column when JSON lacks it", () => {
    const decision = sampleDecision("llm");
    delete (decision as { enrichmentSource?: string }).enrichmentSource;
    const json = JSON.stringify(decision);

    const parsed = parseStoredDecision(json, "llm");
    expect(parsed.enrichmentSource).toBe("llm");
    expect(parsed.enrichment.needSummary).toContain("LLM-tailored");
  });
});

describe("decisionRepository persistence", () => {
  it("stores enrichment_source column and full decision JSON on insert", () => {
    const db = createTestDb();
    const decision = sampleDecision("llm");

    insertTriageDecision(db, TEST_ENQUIRY_ID, decision);

    const row = db
      .prepare(
        "SELECT decision_json, enrichment_source FROM triage_decisions WHERE enquiry_id = ?"
      )
      .get(TEST_ENQUIRY_ID) as { decision_json: string; enrichment_source: string };

    expect(row.enrichment_source).toBe("llm");
    const parsed = parseStoredDecision(row.decision_json, row.enrichment_source);
    expect(parsed.enrichmentSource).toBe("llm");
    expect(parsed.enrichment.needSummary).toBe(decision.enrichment.needSummary);
  });

  it("updates enrichment_source when model re-evaluation stores new results", () => {
    const db = createTestDb();
    insertTriageDecision(db, TEST_ENQUIRY_ID, sampleDecision("rules"));

    const updated = sampleDecision("llm");
    updated.enrichment.needSummary = "Updated model summary after re-evaluation.";
    updateTriageDecision(db, TEST_ENQUIRY_ID, updated);

    const row = db
      .prepare(
        "SELECT decision_json, enrichment_source FROM triage_decisions WHERE enquiry_id = ?"
      )
      .get(TEST_ENQUIRY_ID) as { decision_json: string; enrichment_source: string };

    expect(row.enrichment_source).toBe("llm");
    const parsed = decisionForStorage(
      parseStoredDecision(row.decision_json, row.enrichment_source)
    );
    expect(parsed.enrichment.needSummary).toBe(
      "Updated model summary after re-evaluation."
    );
  });
});
