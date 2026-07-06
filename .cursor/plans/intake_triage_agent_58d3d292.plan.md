---
name: Intake Triage Agent
overview: Build a local Next.js + TypeScript prototype of an intake triage agent that classifies inbound enquiries into a service line, estimates complexity, enriches with rationale/next-step/confidence/risk flags, and deterministically routes to a team lead or manual review — with a synthetic dataset, an evaluation harness, and unit tests.
todos:
  - id: scaffold
    content: Scaffold Next.js + TypeScript + Tailwind + Vitest with config files
    status: completed
  - id: schemas-data
    content: Implement schemas.ts, taxonomy.ts, and typed synthetic dataset
    status: completed
  - id: pipeline
    content: Implement normalize, classify, complexity, enrich, route, triage modules with tests
    status: completed
  - id: eval-llm
    content: Implement evaluate.ts harness and optional LLM provider seam
    status: completed
  - id: ui
    content: Build Intake, Inbox/Batch, and Evaluation screens with components
    status: completed
  - id: verify-readme
    content: Run tests to green, verify dev server, update README with run + tradeoffs
    status: completed
isProject: false
---

# Intake Triage Agent — Implementation Plan

## Goal

A minimal, polished, locally-runnable web app demonstrating the intake triage workflow from the context pack. Depth over breadth: clear separated triage logic, deterministic routing, visible uncertainty, synthetic data, evaluation view, and tests.

## Stack decision

Next.js (App Router) + TypeScript + Tailwind. This is effectively prescribed by the repo: `.gitignore` already lists `.next/`, and [.cursor/rules.md](.cursor/rules.md) specifies the exact `src/app` + `src/lib` layout. All triage logic runs in pure TS modules (no DB, no external API needed).

## Architecture (matches [context/02_architecture.md](context/02_architecture.md))

```mermaid
flowchart LR
    Form[Intake Form] --> Norm[normalize.ts]
    Norm --> Classify[classify.ts]
    Classify --> Complexity[complexity.ts]
    Complexity --> Enrich[enrich.ts]
    Enrich --> Route[route.ts]
    Route --> Gate{Confidence / Risk Gate}
    Gate -->|High conf, no blocking flags| Lead[Team Lead Queue]
    Gate -->|Low conf or risky| Manual[Manual Review Queue]
```

The full pipeline is orchestrated by one `triage.ts` function and runs client-side (deterministic, instant). Routing thresholds and the team-lead table live in explicit, testable code — never inside a prompt.

## Module design (`src/lib/`)

- `schemas.ts` — all types from [context/03_data_contracts.md](context/03_data_contracts.md): `EnquiryInput`, `NormalizedEnquiry`, `ServiceLine`, `Complexity`, `TriageDecision`, `RouteDecision`, `Enrichment`, `RiskFlag`. Include `MODEL_VERSION` and `TAXONOMY_VERSION` constants for auditability.
- `taxonomy.ts` — service-line keyword/signal groups, regulated-industry list, and the team-lead routing table from [context/04_taxonomy_and_routing.md](context/04_taxonomy_and_routing.md).
- `normalize.ts` — normalize urgency (`low|normal|high|critical|unknown`), company size (`small|mid_market|enterprise|unknown`, parsed from free-text like "8000 employees"), industry (keep original + normalized), and description quality (`empty|thin|adequate`).
- `classify.ts` — score each service line by matched signals; return top service line, competing lines, matched signals, and a heuristic `confidence` using the formula in [context/05_model_strategy.md](context/05_model_strategy.md) (penalize near-ties, thin descriptions, unknown fields; clamp to [0,1]).
- `complexity.ts` — `simple|moderate|complex` from company size, urgency, regulated industry, multi-service scope, integration/transformation language.
- `enrich.ts` — deterministic `needSummary`, `keySignals`, `missingInformation`, `suggestedDiscoveryQuestions`, `likelyNextStep`.
- `route.ts` — apply thresholds (>=0.75 auto-route, 0.55-0.74 manual review w/ recommendation, <0.55 manual only) and blocking flags (`unclear_service_line`, `thin_description`, `potential_legal_or_compliance_exposure`, `multi_service_scope` at low/moderate conf). Maps to team lead via the routing table; sets `slaHours` from urgency.
- `triage.ts` — orchestrates normalize -> classify -> complexity -> enrich -> route into a `TriageDecision`, builds `rationale`.
- `llmProvider.ts` — optional provider **interface/seam** with a deterministic default impl. No live API call in the prototype (satisfies "works without external API"); documented as the extension point.
- `evaluate.ts` — runs the pipeline over labeled synthetic data; reports service-line agreement, complexity agreement, manual-review rate, high-confidence error count, and a mismatch list.

## Data (`src/data/syntheticEnquiries.ts`)

Port the 30 rows from [data/synthetic_enquiries.csv](data/synthetic_enquiries.csv) into a typed array with `expectedServiceLine` / `expectedComplexity` labels (covers all service lines, all complexity levels, thin/ambiguous, regulated, urgent-enterprise).

## UI (App Router, Tailwind)

- `src/app/page.tsx` — **Intake**: form (description, industry, company size, urgency) + `TriageResult` card showing service line, complexity, team lead / manual-review queue, confidence bar, rationale, matched signals, risk flags, missing info, discovery questions. Clearly separates model output from deterministic routing output.
- `src/app/inbox/page.tsx` — **Batch Review**: table over synthetic enquiries with status (auto-routed vs manual review) and filters by service line / complexity / urgency / confidence.
- `src/app/evaluation/page.tsx` — **Evaluation**: summary metrics + mismatch list with rationale.
- `src/components/` — `IntakeForm`, `TriageResult`, `EnquiryTable`, `EvaluationSummary`, plus small `ConfidenceBadge` / `RiskFlags` helpers. Short inline notes explaining design tradeoffs (deterministic routing, uncertainty display, manual-review fallback).

## Tests (`src/lib/__tests__/`, Vitest)

- `normalize.test.ts` — company-size parsing, urgency mapping, thin/empty description detection.
- `classify.test.ts` — clear single-service cases, ambiguous multi-service, vague "Need help with systems" -> unknown/low confidence.
- `complexity.test.ts` — enterprise/urgent/regulated cases escalate to complex.
- `route.test.ts` — auto-route vs manual-review paths, blocking flags force manual review.
- `evaluate.test.ts` — harness runs and returns metrics over the dataset.

## README

Update root [README.md](README.md) with an "App" section: prerequisites, `npm install`, `npm run dev`, `npm test`, screen descriptions, and a short "Design tradeoffs" section for interview discussion.

## Build order

1. Scaffold Next.js + TS + Tailwind + Vitest; config files.
2. `schemas.ts`, `taxonomy.ts`, synthetic data.
3. `normalize.ts` -> `classify.ts` -> `complexity.ts` -> `enrich.ts` -> `route.ts` -> `triage.ts` (+ tests alongside).
4. `evaluate.ts` + LLM seam.
5. UI: Intake, Inbox, Evaluation.
6. Run `npm test` to green, run dev server, verify, update README.

## Notes / assumptions

- LLM integration is a validated seam only (no live API key required) — deterministic classifier is the default and fallback, per [context/05_model_strategy.md](context/05_model_strategy.md).
- No DB: synthetic data is in-code; audit fields are represented on the decision object for demo/discussion rather than persisted.