# Cursor Implementation Prompts

Use these prompts sequentially. Keep each step small and commit after each working milestone.

## Prompt 1 — Scaffold the app

Create a small Next.js TypeScript app for an intake triage agent. Use the context files in this repository as product requirements. Implement a clean local-only prototype with no authentication and no external database. Use typed data structures and keep business logic in `src/lib`. Create placeholder screens for intake, batch review, and evaluation.

## Prompt 2 — Add schemas and synthetic data

Implement TypeScript schemas/types for `EnquiryInput`, `NormalizedEnquiry`, `TriageDecision`, `RouteDecision`, `Enrichment`, `RiskFlag`, `ServiceLine`, and `Complexity`. Add a synthetic dataset of at least 25 enquiries covering all service lines, all complexity levels, ambiguous inputs, thin descriptions, and regulated/high-urgency examples.

## Prompt 3 — Implement normalization

Create `normalize.ts` to normalize urgency, company size, industry, and description quality. Preserve original values. Add unit tests for normalization edge cases.

## Prompt 4 — Implement rule-based classification

Create `classify.ts` that scores service lines using keyword/signal groups. Return the selected service line, confidence, matched signals, competing service lines, and risk flags. Reduce confidence for thin descriptions, unknown fields, and multi-service ambiguity. Add unit tests for clear and ambiguous examples.

## Prompt 5 — Implement complexity estimation

Create `complexity.ts` that estimates `simple`, `moderate`, or `complex` based on company size, urgency, regulated industry, multi-service scope, integration language, and transformation/risk language. Add unit tests that prove enterprise/urgent/regulated cases are escalated.

## Prompt 6 — Implement enrichment

Create `enrich.ts` that generates a need summary, missing information, likely next step, and suggested discovery questions. Keep this deterministic for now. Make the enrichment useful for a team lead reviewing the case.

## Prompt 7 — Implement routing policy

Create `route.ts` that maps service line and complexity to a team lead. Route to manual review when confidence is low, the description is thin, the service line is unknown, or blocking risk flags are present. Keep thresholds configurable. Add tests for auto-route and manual-review paths.

## Prompt 8 — Build the intake UI

Create an intake form that captures description, industry, company size, and urgency. On submit, run the full triage pipeline and display a result card with service line, complexity, team lead or manual-review queue, confidence, rationale, matched signals, risk flags, missing information, and discovery questions.

## Prompt 9 — Build batch review and evaluation

Create a batch review table over synthetic enquiries. Add an evaluation page that runs the classifier over labeled synthetic data and reports service-line agreement, complexity agreement, manual-review rate, and mismatches.

## Prompt 10 — Add optional LLM provider seam

Add an interface for a future LLM classifier, but keep the deterministic classifier as default. The LLM provider must return structured JSON and be validated before use. If validation fails, fall back to deterministic classification and manual-review gating.

## Prompt 11 — Polish for interview discussion

Add README instructions, screenshots if possible, and short notes in the UI explaining the design tradeoffs: deterministic routing, uncertainty display, manual-review fallback, and production monitoring.
