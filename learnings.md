# Learnings

## Classifier tuning (rules-v1.0.0)

### Generic keyword false positives
- The signal `"systems"` in `technology_implementation` caused vague enquiries like "Need help with systems." to classify as Technology instead of `unknown`.
- **Fix:** Removed overly generic single-word signals. Added a thin-description gate: if `descriptionQuality === "thin"` and `topScore < 2`, force `unknown` + `unclear_service_line`.

### Confidence calibration
- Clear Data & AI enquiries with 2–3 matched signals scored ~0.70 confidence (below the 0.75 auto-route threshold) because `confidence = topScore / MAX_SCORE_PER_LINE`.
- **Fix:** Added a +0.10 confidence boost when `matchedSignals.length >= 2` and `topScore >= 2` on a single service line.

### Multi-service detection
- Threshold of `score >= 1.5` across 3+ lines was too strict for broad transformation requests (e.g. "reporting, process, tech stack, org structure").
- **Fix:** Lowered active-line threshold to `score >= 1` with 3+ lines triggering `multi_service_scope`.

## Architecture decisions

- Routing policy is always in `route.ts`, never delegated to LLM output.
- `llmProvider.ts` provides a swappable seam; default is deterministic (no API key).
- Triage logic is pure TypeScript in `src/lib/`; runs server-side via API routes.

### SQLite storage migration
- Uses Node built-in `node:sqlite` (`DatabaseSync`) — `better-sqlite3` failed to compile on Node 26.
- DB at `data/app.db` with tables: `enquiries`, `triage_decisions`, `reviews`, `app_settings`.
- **UUID schema (v2):** All entity tables use UUID primary keys (`crypto.randomUUID()` via `src/lib/ids.ts`). `triage_decisions` and `reviews` have surrogate `id` PK plus UNIQUE `enquiry_id` FK. Seed synthetic data uses deterministic UUIDs (`00000000-0000-4000-8000-000000000001` … `030`). Live enquiries get random UUIDs (no more `LIVE-{timestamp}`).
- Timestamps stored as ISO-8601 strings in `TEXT` columns (`submitted_at`, `created_at`, `approved_at`, `updated_at`). `confidence` is `REAL`; `approved` is `INTEGER` (0/1).
- `app_settings.key` remains a semantic string (`llm_config`, `benchmark_results`) — not a UUID.
- One-time migration: if `triage_decisions` lacks `id` column, drop `reviews`/`triage_decisions`/`enquiries` and recreate (preserves `app_settings`). Live-submitted rows are lost; seed data re-inserted on next startup.
- UI shows `shortId()` (first 8 chars) in tables/headers; full UUID in `title` attribute and detail drawer.
- Seed data auto-inserted on first run from `syntheticEnquiries.ts`.
- Reviews moved from `localStorage` to SQLite via `/api/reviews`.
- Live form submissions persist via `POST /api/enquiries`; evaluation reads stored decisions for labeled seed rows only.

## UI patterns

### Batch Review row detail
- `EnquiryTable` rows are clickable and open `EnquiryDetailDrawer` — a right-side slide-over showing the full original request plus reused `TriageResult`.
- Close via backdrop click, X button, or Escape. Rows are keyboard-activatable (Enter/Space).
- `EnquiryRow` type is exported from `EnquiryTable.tsx` for drawer typing.

### Missing CSS in dev
- Running `npm run build` while `npm run dev` is active corrupts the `.next` cache (module-not-found errors, styles not loading).
- **Fix:** Stop dev server, `rm -rf .next`, then restart with `npm run dev`.
- Added `@source "../**/*.{js,ts,jsx,tsx}"` in `globals.css` so Tailwind v4 reliably scans all `src/` files.

### Signal highlighting in detail drawer
- `HighlightedText` component highlights `decision.enrichment.keySignals` in the original description.
- `highlightSignals.ts` matches longest phrases first (e.g. "spreadsheet reporting" over "reporting") to avoid nested double-highlighting.

### Reviewer correction + approval
- Reviewer decisions persist in SQLite `reviews` table via `/api/reviews`.
- Detail drawer dropdowns default to classifier prediction; reviewer can override Service Line / Complexity and click Approve.
- Table shows Approved/Pending badge and Corrected marker when review differs from prediction.

### Batch Review column sorting
- All table columns are sortable via clickable headers with asc/desc toggle.
- Complexity sorts ordinally (simple < moderate < complex); confidence numerically; review by approval status.

### Dark mode styling
- App had no `prefers-color-scheme: dark` support; Chrome/OS dark mode caused `hover:bg-slate-50` (near-white) on rows with light text → invisible hover state.
- **Fix:** CSS variables in `globals.css` for dark palette + `dark:` Tailwind variants on table, drawer, nav, and badges.
- Drawer backdrop was `bg-slate-900/40` — on a dark page this rendered as near-opaque black, hiding the table behind it in Chrome.
- **Fix:** Lighter scrim `bg-black/20 backdrop-blur-[1px] dark:bg-black/30` so the batch table remains visible when the detail panel is open.
- **Theme toggle:** `ThemeToggle` in nav sets `.dark` on `<html>`; preference stored in `localStorage` (`theme`). First visit defaults to OS preference via `beforeInteractive` script in `layout.tsx`. Tailwind v4 uses `@custom-variant dark (&:where(.dark, .dark *))` for class-based dark mode (not media query).
- **Settings:** Gear icon in nav header links to `/settings`; page includes appearance and application info sections.

### LLM connector (settings-configurable)
- Generic OpenAI-compatible connector in `src/lib/llm/connector.ts` with `OpenAICompatibleProvider`, `getConfiguredProvider()`, and `testLLMConnection()`.
- Settings UI (`LlmSettingsForm`) supports modes: `disabled`, `cloud` (API token), `local` (base URL e.g. Ollama `/v1`). Currently only **Local** is selectable in the UI; cloud uses a fixed OpenAI base URL (no URL field); local has no API token field. Model is not typed manually — **Test connection** fetches available models from `GET /v1/models` and populates a dropdown.
- Config persisted in SQLite `app_settings` table under key `llm_config` via `/api/settings/llm`; test endpoint at `/api/settings/llm/test`.
- API token masked in GET responses (`********`); POST preserves stored token when client round-trips masked value.
- **Prototype caveat:** API tokens stored plaintext in local `data/app.db` (gitignored). Not production-ready secret handling.
- Triage pipeline still uses deterministic classifier (`triageEnquiry`); `getConfiguredProvider()` is ready for future wiring.

### LLM-augmented enrichment (with deterministic fallback)
- Live intake (`POST /api/enquiries`) uses `triageEnquiryEnriched`: classify + route stay deterministic; enrichment tries configured Ollama/OpenAI-compatible model via `generateLlmEnrichment`.
- On LLM disabled, timeout, invalid JSON, or any error → falls back to `buildEnrichment` (templated rules). `enrichmentSource` on `TriageDecision` is `"llm"` or `"rules"`.
- Enrichment LLM calls use 45s timeout (local Ollama models can take 15–20s for JSON responses).
- Evaluation harness and seed data still use sync `triageEnquiry` (rules only) so metrics stay comparable.
- UI shows `Enriched by: model` / `Enriched by: rules` badge in `TriageResult`.
- Detail drawer **Re-evaluate with model** button calls `POST /api/enquiries/[id]/reevaluate` to re-run `triageEnquiryEnriched` and update stored decision.
- Model results persist in `triage_decisions.decision_json` (full enrichment payload) and `enrichment_source` column (`llm` | `rules`). Migration backfills existing rows from JSON.

### Model benchmark (settings page)
- Settings **Model Benchmark** section (`BenchmarkPanel`) lets users detect local models and select multiple for comparison.
- Benchmark runs classification against a curated 12-enquiry golden subset (`src/lib/benchmark/dataset.ts`) covering all 8 service lines.
- Per-model metrics: service-line accuracy, complexity accuracy, combined accuracy, valid rate, avg/p95 latency, balanced score.
- Recommendation uses balanced scoring: `0.85 * combinedAccuracy + 0.15 * speedScore`; ties broken by lower avg latency.
- Jobs run in-memory via `jobStore.ts` (module singleton); UI polls `GET /api/settings/benchmark?jobId=` every 1.5s for live status.
- Final results persist in `app_settings` key `benchmark_results` via `benchmarkRepository.ts` (survives page reload).
- **Caveat:** In-memory job state is lost on dev server restart; only completed results in DB persist.
- Classification benchmark uses `classifyWithModel` with 30s timeout per enquiry (`BENCHMARK_CLASSIFICATION_TIMEOUT_MS`).
- Only one benchmark job can run at a time (`409` if already running).

### In-app technical documentation (`/docs`)
- Curated Docs page with sticky table of contents — documents **current prototype only** (no production extension architecture or future CRM integration sections).
- **Data model & ontology** section: conceptual ontology diagram (Mermaid), SQLite ER diagram, core TypeScript types, controlled vocabulary table (enums from `schemas.ts`), service-line taxonomy with keyword signals and team-lead routing (from `taxonomy.ts`), routing thresholds.
- **API reference** section: all 11 endpoints documented with method, path, request/response JSON examples, and error codes — enquiries, reviews, evaluation, LLM settings, benchmark.
- Shared doc components in `src/components/docs/` (`DocPrimitives`, `ApiReferenceSection`, `DataModelSection`).
- Mermaid diagrams rendered client-side via `src/components/Mermaid.tsx` — dynamic `import("mermaid")` to avoid SSR issues; theme follows `.dark` class on `<html>` with `MutationObserver` re-render on theme toggle.

## Testing

- 61 unit tests cover normalization, classification, complexity, routing, evaluation, reviews, LLM config, enrichment validation, triage fallback, decision persistence, and benchmark scoring/dataset/runner.
- Evaluation harness reports service-line accuracy, complexity accuracy, manual-review rate, and high-confidence errors.
