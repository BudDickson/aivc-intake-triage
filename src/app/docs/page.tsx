import { Mermaid } from "@/components/Mermaid";
import { ApiReferenceSection } from "@/components/docs/ApiReferenceSection";
import { DataModelSection } from "@/components/docs/DataModelSection";
import { ProductionReadinessSection } from "@/components/docs/ProductionReadinessSection";
import {
  BulletList,
  CodeRef,
  DocSection,
} from "@/components/docs/DocPrimitives";

const TOC_ITEMS = [
  { id: "overview", label: "Overview & Principles" },
  { id: "data-flow", label: "End-to-End Data Flow" },
  { id: "data-model", label: "Data Model & Ontology" },
  { id: "architecture", label: "Application Architecture" },
  { id: "api-reference", label: "API Reference" },
  { id: "integrations", label: "Potential Integration Points" },
  { id: "instrumentation", label: "Instrumentation" },
  { id: "risks", label: "Risks & Fallback Behavior" },
  { id: "production-readiness", label: "Prototype to Production" },
] as const;

const DATA_FLOW_CHART = `flowchart LR
  intake[IntakeForm] --> validate[ValidationNormalization]
  validate --> classify[ClassificationEngine]
  classify --> complexity[ComplexityEstimator]
  complexity --> enrich[EnrichmentBuilder]
  enrich --> route[RoutingPolicy]
  route --> gate[ConfidenceRiskGate]
  gate -->|"high confidence"| teamLead[TeamLeadQueue]
  gate -->|"low confidence or risky"| manualReview[ManualReviewQueue]
  route --> audit[AuditLog]
  gate --> audit`;

const PROTOTYPE_ARCHITECTURE_CHART = `flowchart TD
  browser[BrowserUI] --> nextApi[NextjsAPIRoutes]
  nextApi --> triage[TriagePipeline]
  triage --> rules[RulesClassifier]
  triage --> llm[OpenAICompatibleLLM]
  triage --> sqlite[(SQLiteAppDb)]
  nextApi --> settings[SettingsAndBenchmark]
  settings --> llm`;

export default function DocsPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Technical Documentation
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          How to build the Intake Triage Agent end-to-end — data flow, data model,
          API reference, integration points, and what to instrument from day one.
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <nav
          aria-label="Table of contents"
          className="lg:sticky lg:top-8 lg:w-56 lg:shrink-0"
        >
          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              On this page
            </p>
            <ul className="mt-3 space-y-2">
              {TOC_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block text-sm text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="min-w-0 flex-1 space-y-6">
          <DocSection id="overview" title="Overview & Design Principles">
            <p>
              The Intake Triage Agent classifies professional-services enquiries,
              estimates complexity, enriches them for human reviewers, and routes
              them to the right team lead or manual-review queue. The core design
              principle is clear separation of concerns: use AI where semantic
              interpretation helps, and use deterministic code where correctness,
              auditability, and testability matter.
            </p>
            <BulletList
              items={[
                "AI (LLM): semantic classification second opinion, need summaries, discovery questions, missing-information detection.",
                "Deterministic code: input validation, normalization, routing policy, confidence thresholds, risk gates, audit logging, and fallbacks.",
                "Routing is never delegated to an LLM prompt — it lives in explicit, testable policy code.",
                "Every decision is versioned (model + taxonomy) and persisted in SQLite.",
              ]}
            />
          </DocSection>

          <DocSection id="data-flow" title="End-to-End Data Flow">
            <Mermaid
              chart={DATA_FLOW_CHART}
              caption="MVP triage pipeline — each stage is a pure TypeScript module"
            />
            <p>Stage-by-stage implementation in this prototype:</p>
            <BulletList
              items={[
                "Intake: web form (Intake) or seeded CSV examples (Batch Review) submit enquiry fields via POST /api/enquiries.",
                "Validation & normalization (src/lib/normalize.ts): map urgency, company size, industry; detect thin descriptions.",
                "Classification (src/lib/classify.ts): keyword/rule scoring across service lines; confidence from matched signals.",
                "Complexity (src/lib/complexity.ts): heuristic from company size, urgency, regulated industry, multi-service scope.",
                "Enrichment (src/lib/enrich.ts + src/lib/llm/enrich.ts): LLM-augmented when configured; rules fallback on failure.",
                "Routing (src/lib/route.ts): maps service line + complexity to team-lead queue; manual review on low confidence or risk flags.",
                "Orchestration (src/lib/triage.ts): triageEnquiry (sync rules) and triageEnquiryEnriched (async LLM enrichment).",
                "Persistence (src/lib/db/repository.ts): enquiries + triage_decisions stored in SQLite; enrichment_source column tracks LLM vs rules.",
              ]}
            />
          </DocSection>

          <DataModelSection />

          <DocSection id="architecture" title="Application Architecture">
            <Mermaid
              chart={PROTOTYPE_ARCHITECTURE_CHART}
              caption="Next.js 15 monolith — API routes, SQLite, optional local Ollama"
            />
            <p>
              The prototype is a single Next.js application. API routes call the
              triage pipeline synchronously (or with a short LLM timeout for
              enrichment). SQLite at <CodeRef>data/app.db</CodeRef> stores
              enquiries, decisions, reviews, LLM config, and benchmark results.
              Settings exposes LLM connector configuration and a model benchmark
              harness.
            </p>
          </DocSection>

          <ApiReferenceSection />

          <DocSection id="integrations" title="Potential Integration Points">
            <p>
              The prototype integrates these components only — there are no
              external CRM or ticketing writes.
            </p>
            <BulletList
              items={[
                "Intake page — POST /api/enquiries submits live enquiries through the enriched triage pipeline.",
                "Batch Review — GET /api/enquiries loads stored enquiries; detail drawer calls POST /api/enquiries/{id}/reevaluate and POST /api/reviews.",
                "Evaluation page — GET /api/evaluation runs the rules classifier against labeled seed data.",
                "Settings — GET/POST /api/settings/llm configures the connector; POST /api/settings/llm/test detects models; POST /api/settings/benchmark compares models.",
                "Local Ollama — optional OpenAI-compatible LLM at /v1 for enrichment and benchmark classification calls.",
                "SQLite (data/app.db) — single source of truth for enquiries, decisions, reviews, and app settings.",
              ]}
            />
          </DocSection>

          <DocSection id="instrumentation" title="Instrumentation in the Prototype">
            <p className="font-medium text-slate-800 dark:text-slate-200">
              Captured Per Triage Decision
            </p>
            <BulletList
              items={[
                "Raw input fields and normalized fields (in decision_json).",
                "Model version (rules-v1.0.0) and taxonomy version.",
                "Predicted service line, complexity, confidence, risk flags.",
                "Route selected (team lead vs manual review) and reason.",
                "Enrichment payload and enrichment_source (llm | rules).",
                "Reviewer override (service line, complexity, approved) in the reviews table.",
              ]}
            />

            <p className="font-medium text-slate-800 dark:text-slate-200">
              Available Today via the UI
            </p>
            <BulletList
              items={[
                "Evaluation page — service-line/complexity accuracy, manual-review rate, mismatch list.",
                "Batch Review — enrichment source badge, confidence, risk flags, reviewer approval state.",
                "Settings benchmark — per-model accuracy, latency (avg/p95), and valid rate.",
                "Triage decisions table — denormalized service_line, complexity, confidence, queue, enrichment_source columns for reporting.",
              ]}
            />
          </DocSection>

          <DocSection id="risks" title="Risks & Fallback Behavior">
            <BulletList
              items={[
                "Ambiguous inputs — clients describe symptoms, not service needs. Mitigation: missing-information prompts, manual-review gate, capture corrections.",
                "Taxonomy drift — service lines and team ownership change. Mitigation: version taxonomy, log version with every decision, admin-editable routing rules.",
                "Overconfident LLM output — persuasive rationales when wrong. Mitigation: validate JSON, deterministic confidence gates, route low-confidence cases to manual review.",
                "Weak feedback loop — overrides not captured means no improvement. Mitigation: reviewer workflow in Batch Review stores corrections in the reviews table.",
              ]}
            />
            <p>
              Fallback chain: if the LLM is disabled, times out, or returns
              invalid JSON, the system uses rules enrichment and deterministic
              classification. Low-confidence, high-risk, or unknown
              classifications always route to manual review — never silently
              auto-route. If the model provider is entirely unavailable, the
              rules classifier continues to operate offline.
            </p>
          </DocSection>

          <ProductionReadinessSection />
        </div>
      </div>
    </div>
  );
}
