---
name: In-App Technical Docs
overview: "Add a Docs section to the app: a curated, in-app technical design document covering end-to-end build (data flow, model/API choices, integration points, and day-one instrumentation), with live-rendered Mermaid diagrams and a sticky table of contents."
todos:
  - id: dep-mermaid
    content: Add mermaid dependency and create client Mermaid.tsx component (dynamic import, theme-aware re-render, fallback)
    status: completed
  - id: docs-page
    content: Create src/app/docs/page.tsx with sticky TOC and all authored sections + Mermaid diagrams
    status: completed
  - id: nav-link
    content: Add Docs link to Nav.tsx
    status: completed
  - id: verify-docs
    content: Build/lint, restart dev server, verify /docs renders diagrams in light+dark, update learnings.md
    status: completed
isProject: false
---

# In-App Technical Documentation Section

## Goal
Add a `Docs` page to the app presenting a detailed, curated technical write-up of "how I'd build this end-to-end" — data flow, model/API choices, integration points, and what to instrument from day one — with live Mermaid diagrams and notes. Content is authored (no LLM), grounded in the real implementation and the `context/` design docs.

## Navigation + routing
- Add a `Docs` link to `[src/components/Nav.tsx](src/components/Nav.tsx)` (`{ href: "/docs", label: "Docs" }`).
- New route `[src/app/docs/page.tsx](src/app/docs/page.tsx)` (server component) rendering the document with a sticky in-page table of contents (anchor links) beside the content, consistent with existing Tailwind + dark-mode patterns used in `[src/app/settings/page.tsx](src/app/settings/page.tsx)`.

## Mermaid rendering
- Add `mermaid` dependency (client-side, latest v11).
- New client component `[src/components/Mermaid.tsx](src/components/Mermaid.tsx)`:
  - `"use client"`; dynamically `import("mermaid")` in `useEffect` to avoid SSR issues (Next 15 / React 19).
  - Initializes with theme based on current `.dark` class on `<html>`; re-renders on theme change via a `MutationObserver` on `document.documentElement` class list (theme toggle sets `.dark`).
  - Renders via `mermaid.render(id, chart)` into a container; shows the raw code as fallback while loading / on error.
  - Props: `chart: string`, optional `caption?: string`.

## Document structure (sections with anchors + TOC)
Rendered as styled section blocks (reuse a small local `DocSection` wrapper). Diagrams via `<Mermaid />`, prose in accessible slate/dark classes.

1. Overview and design principles — AI for interpretation/enrichment; deterministic code for validation, routing, thresholds, audit, fallback (from `context/05_model_strategy.md`).
2. End-to-end data flow — Mermaid flowchart of the actual pipeline: Intake -> Validation/Normalization -> Classification (rules, optional LLM) -> Complexity -> Enrichment (LLM w/ rules fallback) -> Routing policy -> Confidence/Risk gate -> Team Lead / Manual Review queues -> Audit log. Notes on each stage citing real files (`src/lib/triage.ts`, `classify.ts`, `route.ts`, `enrich.ts`, `llm/connector.ts`).
3. Prototype vs production architecture — two Mermaid diagrams (current Next.js + SQLite app; production extension with Intake API, durable queue, triage worker, LLM gateway, case DB, CRM/ticketing, metrics/tracing, review + feedback loop) adapted from `context/02_architecture.md`.
4. Model / API choices — rules-first baseline; optional OpenAI-compatible/local Ollama LLM for enrichment + second-opinion classification; strict JSON structured output + validation; settings-configurable connector; model benchmark harness for choosing a local model. References `src/lib/llm/`, `src/lib/benchmark/`.
5. Integration points — web form/marketing site, CRM (Salesforce/HubSpot), ticketing/case system, Slack/Teams for urgent cases, BI/analytics, human review + correction workflow; idempotency + store-decision-before-write.
6. Instrumentation from day one — audit record fields (inputs, normalized fields, model/taxonomy version, labels, confidence, risk flags, route, override, latency, failure reason) and operational/quality/business metrics (from `context/07_production_risks.md`), plus how `enrichment_source` and benchmark results already provide observability hooks.
7. Risks and fallback behavior — ambiguous inputs, taxonomy drift, overconfident output, integration failures, weak feedback loop, with mitigations and the deterministic fallback + manual-review gate.

## Content note
Prose is authored as JSX (no markdown renderer needed). Diagrams use the Mermaid syntax rules (camelCase node IDs, quoted labels with special chars, no custom styling so dark mode works).

## Verification
- `npm run build` succeeds; `next lint` / `ReadLints` clean on new files.
- Manually load `/docs`: TOC anchors scroll correctly; Mermaid diagrams render in both light and dark themes (toggle re-renders); no hydration warnings.
- Restart dev server after adding the dependency.
- Update `learnings.md` with the Docs page + Mermaid client-island pattern (dynamic import, theme-aware re-render).