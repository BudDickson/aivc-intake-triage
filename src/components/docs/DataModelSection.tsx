import { Mermaid } from "@/components/Mermaid";
import {
  COMPLEXITY_LABELS,
  MODEL_VERSION,
  RISK_FLAG_LABELS,
  SERVICE_LINE_LABELS,
  TAXONOMY_VERSION,
  type Complexity,
  type ServiceLine,
} from "@/lib/schemas";
import {
  ROUTING_THRESHOLDS,
  SERVICE_LINE_SIGNALS,
  TEAM_LEAD_ROUTING,
} from "@/lib/taxonomy";
import {
  BulletList,
  CodeRef,
  DataTable,
  DocSection,
  JsonBlock,
} from "./DocPrimitives";

const ONTOLOGY_CHART = `flowchart TD
  subgraph intakeOntology [IntakeOntology]
    enquiry[EnquiryInput]
    normalized[NormalizedEnquiry]
    enquiry --> normalized
  end

  subgraph triageOntology [TriageOntology taxonomy-v1.0.0]
    serviceLine[ServiceLine enum]
    complexity[Complexity enum]
    riskFlag[RiskFlag enum]
    routeDecision[RouteDecision]
    enrichment[Enrichment]
    triageDecision[TriageDecision]
  end

  normalized --> serviceLine
  normalized --> complexity
  serviceLine --> routeDecision
  complexity --> routeDecision
  riskFlag --> routeDecision
  serviceLine --> enrichment
  complexity --> enrichment
  routeDecision --> triageDecision
  enrichment --> triageDecision

  subgraph reviewOntology [ReviewOntology]
    review[ReviewRecord]
  end

  enquiry --> triageDecision
  triageDecision --> review`;

const ER_DIAGRAM = `erDiagram
  ENQUIRIES {
    text id PK "UUID"
    text submitted_at "ISO-8601"
    text description
    text industry
    text company_size
    text urgency
    text expected_service_line
    text expected_complexity
    text source
    text created_at "ISO-8601"
  }

  TRIAGE_DECISIONS {
    text id PK "UUID"
    text enquiry_id FK "UUID UNIQUE"
    text decision_json
    text service_line
    text complexity
    real confidence
    text queue
    text enrichment_source
    text created_at "ISO-8601"
  }

  REVIEWS {
    text id PK "UUID"
    text enquiry_id FK "UUID UNIQUE"
    text service_line
    text complexity
    integer approved "0 or 1"
    text approved_at "ISO-8601"
  }

  APP_SETTINGS {
    text key PK "semantic"
    text value
    text updated_at "ISO-8601"
  }

  ENQUIRIES ||--|| TRIAGE_DECISIONS : has
  ENQUIRIES ||--o| REVIEWS : reviewed_by`;

const SERVICE_LINES = Object.keys(SERVICE_LINE_LABELS) as ServiceLine[];

function signalPreview(signals: string[]): string {
  const preview = signals.slice(0, 4).join(", ");
  return signals.length > 4 ? `${preview}, …` : preview;
}

export function DataModelSection() {
  const taxonomyRows = SERVICE_LINES.filter((line) => line !== "unknown").map(
    (line) => [
      line,
      SERVICE_LINE_LABELS[line],
      TEAM_LEAD_ROUTING[line].moderate,
      signalPreview(SERVICE_LINE_SIGNALS[line as Exclude<ServiceLine, "unknown">]),
    ]
  );

  const enumRows: string[][] = [
    ...SERVICE_LINES.map((line) => ["ServiceLine", line, SERVICE_LINE_LABELS[line]]),
    ...(Object.keys(COMPLEXITY_LABELS) as Complexity[]).map((level) => [
      "Complexity",
      level,
      COMPLEXITY_LABELS[level],
    ]),
    ...Object.entries(RISK_FLAG_LABELS).map(([key, label]) => [
      "RiskFlag",
      key,
      label,
    ]),
    ["Urgency", "low | normal | high | critical | unknown", "Normalized on intake"],
    ["CompanySize", "small | mid_market | enterprise | unknown", "Normalized on intake"],
    ["EnrichmentSource", "llm | rules", "Tracks enrichment origin"],
    ["Queue", "team_lead | manual_review", "Routing destination"],
  ];

  return (
    <DocSection id="data-model" title="Data Model & Ontology">
      <p>
        The triage ontology is versioned as <CodeRef>{TAXONOMY_VERSION}</CodeRef>{" "}
        with classifier <CodeRef>{MODEL_VERSION}</CodeRef>. Canonical TypeScript
        contracts live in <CodeRef>src/lib/schemas.ts</CodeRef>; keyword signals
        and routing tables in <CodeRef>src/lib/taxonomy.ts</CodeRef>.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Ontology Structure
      </p>
      <Mermaid
        chart={ONTOLOGY_CHART}
        caption="Conceptual ontology — how intake entities relate to triage outputs"
      />
      <p>
        An <CodeRef>EnquiryInput</CodeRef> is normalized into a{" "}
        <CodeRef>NormalizedEnquiry</CodeRef>, then classified into a{" "}
        <CodeRef>ServiceLine</CodeRef> and <CodeRef>Complexity</CodeRef> with
        optional <CodeRef>RiskFlag</CodeRef> values. These drive a{" "}
        <CodeRef>RouteDecision</CodeRef> and <CodeRef>Enrichment</CodeRef>,
        assembled into a versioned <CodeRef>TriageDecision</CodeRef>. Reviewers
        may override via <CodeRef>ReviewRecord</CodeRef>.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Persistence Model (SQLite)
      </p>
      <Mermaid
        chart={ER_DIAGRAM}
        caption="Physical schema at data/app.db"
      />
      <p>
        All entity tables use UUID primary keys (<CodeRef>crypto.randomUUID()</CodeRef>
        ). <CodeRef>triage_decisions</CodeRef> and <CodeRef>reviews</CodeRef> each
        have a surrogate <CodeRef>id</CodeRef> PK plus a UNIQUE{" "}
        <CodeRef>enquiry_id</CodeRef> FK. Timestamps are ISO-8601 strings in{" "}
        <CodeRef>TEXT</CodeRef> columns; <CodeRef>confidence</CodeRef> is{" "}
        <CodeRef>REAL</CodeRef>; <CodeRef>approved</CodeRef> is{" "}
        <CodeRef>INTEGER</CodeRef> (0/1).{" "}
        <CodeRef>app_settings.key</CodeRef> is a semantic lookup key (
        <CodeRef>llm_config</CodeRef>, <CodeRef>benchmark_results</CodeRef>) — not
        a UUID.
      </p>
      <p>
        <CodeRef>triage_decisions.decision_json</CodeRef> stores the full{" "}
        <CodeRef>TriageDecision</CodeRef> payload. Denormalized columns (
        <CodeRef>service_line</CodeRef>, <CodeRef>complexity</CodeRef>,{" "}
        <CodeRef>confidence</CodeRef>, <CodeRef>queue</CodeRef>,{" "}
        <CodeRef>enrichment_source</CodeRef>) support filtering and reporting.
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Core Types
      </p>
      <JsonBlock>{`interface TriageDecision {
  enquiryId: string;              // UUID FK to enquiries.id
  serviceLine: ServiceLine;
  complexity: Complexity;
  confidence: number;           // 0–1
  route: RouteDecision;
  enrichment: Enrichment;
  enrichmentSource?: "llm" | "rules";
  rationale: string;
  riskFlags: RiskFlag[];
  modelVersion: string;         // e.g. "${MODEL_VERSION}"
  createdAt: string;            // ISO 8601
}

interface RouteDecision {
  queue: "team_lead" | "manual_review";
  teamLead?: string;
  reason: string;
  slaHours: number;
}

interface Enrichment {
  needSummary: string;
  keySignals: string[];
  missingInformation: string[];
  suggestedDiscoveryQuestions: string[];
  likelyNextStep: string;
}`}</JsonBlock>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Controlled Vocabulary (Enums)
      </p>
      <DataTable
        headers={["Type", "Value", "Label / Meaning"]}
        rows={enumRows}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Service-Line Taxonomy & Routing
      </p>
      <DataTable
        headers={["Enum Value", "Display Label", "Default Team Lead", "Signal Keywords (Sample)"]}
        rows={taxonomyRows}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Routing Thresholds
      </p>
      <BulletList
        items={[
          `Auto-route when confidence ≥ ${ROUTING_THRESHOLDS.autoRouteMinConfidence} and no blocking risk flags.`,
          `Manual review with recommendation when confidence ${ROUTING_THRESHOLDS.manualReviewWithRecommendationMin}–${ROUTING_THRESHOLDS.autoRouteMinConfidence - 0.01}.`,
          `Manual review only when confidence < ${ROUTING_THRESHOLDS.manualReviewWithRecommendationMin}.`,
          "Blocking flags: unclear_service_line, thin_description, potential_legal_or_compliance_exposure, multi_service_scope (when confidence < 0.75).",
        ]}
      />
    </DocSection>
  );
}
