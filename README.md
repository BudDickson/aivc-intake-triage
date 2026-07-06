# AIVC Intake Triage Agent

A Next.js prototype that demonstrates automated intake triage for inbound professional services enquiries. It classifies enquiries into service lines, estimates complexity, enriches them with structured metadata, and routes them to team leads or manual review — with a human approval workflow and evaluation harness.

**Stack:** Next.js 15 · React 19 · TypeScript · Tailwind CSS v4 · SQLite (`node:sqlite`) · optional local Ollama

---

## Prerequisites

| Requirement | Notes |
|-------------|-------|
| **Node.js 22.5+** | Uses the built-in [`node:sqlite`](https://nodejs.org/api/sqlite.html) module (no native addon compile step). Node 22 LTS or newer is recommended. |
| **npm** | Bundled with Node.js |
| **Ollama** (optional) | Only needed if you want LLM-augmented enrichment or the model benchmark. [Install Ollama](https://ollama.com/) and pull at least one model (e.g. `ollama pull llama3.2`). |

No `.env` file is required. Application and LLM settings are stored in the local SQLite database (`data/app.db`).

---

## Installation

On a fresh machine:

```bash
# 1. Clone the repository
git clone <repository-url>
cd aivc_intake_triage

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On first API access, the app creates `data/app.db`, runs any pending schema migrations, and seeds **30 synthetic labelled enquiries** for Batch Review and Evaluation.

### Production build (optional)

```bash
npm run build
npm start        # serves on http://localhost:3000
```

### Verify the install

```bash
npm test         # 61 unit tests (Vitest)
npm run lint     # ESLint via Next.js
```

---

## Configuration

All runtime configuration is done through the **Settings** page (`/settings`, gear icon in the nav). Values persist in SQLite under the `app_settings` table.

### LLM connector (optional)

Used for **enrichment** on live intake submissions and for **Re-Evaluate With Model** in Batch Review. Classification and routing remain deterministic rules — the LLM does not control routing.

1. Go to **Settings → LLM Connector**.
2. Mode **Local (URL)** is enabled in the prototype UI (Cloud and Disabled modes are marked “Coming Soon”).
3. Set **Base URL** to your OpenAI-compatible endpoint. Default for Ollama:
   ```
   http://localhost:11434/v1
   ```
4. Click **Test Connection** — available models are fetched from `GET /v1/models`.
5. Select a model from the dropdown and click **Save**.

**Ollama quick start:**

```bash
# In a separate terminal, ensure Ollama is running
ollama serve

# Pull a model if you have not already
ollama pull llama3.2
```

If the LLM is unavailable, times out, or returns invalid JSON, enrichment falls back to rule-based templates automatically (`enrichmentSource: "rules"` vs `"llm"`).

> **Security note:** API tokens (when Cloud mode is enabled in future) are stored in plaintext in `data/app.db`. This is acceptable for a local prototype only — not for production.

### Model benchmark (optional)

Compare local models on a curated 12-enquiry classification benchmark.

1. Go to **Settings → Model Benchmark**.
2. Confirm **Base URL** (same Ollama `/v1` endpoint as above).
3. Click **Detect Models**, select one or more models, then **Run Benchmark**.
4. Results (accuracy, latency, recommendation) persist across page reloads.

Benchmark jobs run in memory; restarting the dev server cancels an in-flight job, but completed results remain in the database.

### Appearance

Use the sun/moon toggle in the nav header to switch light/dark mode. Preference is saved in browser `localStorage`.

---

## Application screens

| Screen | Path | Purpose |
|--------|------|---------|
| **Intake** | `/` | Submit a new enquiry — triage runs server-side and persists to SQLite |
| **Batch Review** | `/inbox` | All enquiries with filters, sorting, detail drawer, reviewer approval, and optional re-evaluation |
| **Evaluation** | `/evaluation` | Classifier metrics from labelled seed data (rules classifier only) |
| **Docs** | `/docs` | In-app technical documentation (architecture, data model, API reference) |
| **Settings** | `/settings` | Theme, LLM connector, model benchmark, application info |

---

## Data storage (SQLite)

- **Database file:** `data/app.db` (gitignored, created automatically)
- **Tables:** `enquiries`, `triage_decisions`, `reviews`, `app_settings`
- **IDs:** UUID primary keys; seed enquiries use deterministic UUIDs (`00000000-0000-4000-8000-000000000001` … `030`); live submissions get random UUIDs
- **Seed data:** 30 labelled examples from `src/data/syntheticEnquiries.ts`, inserted on first run
- **Live submissions:** Stored with `source: "live"` via `POST /api/enquiries`

**Reset the database** (re-seeds synthetic data; preserves `app_settings` keys like LLM config and benchmark results only if you do not delete the file entirely):

```bash
rm -f data/app.db data/app.db-wal data/app.db-shm
npm run dev
```

> Schema migrations run automatically on startup. A major UUID schema migration drops and recreates enquiry/decision/review tables while preserving `app_settings`.

---

## API routes

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/enquiries` | List all enquiries with latest triage decisions |
| `POST` | `/api/enquiries` | Submit enquiry, run enriched triage, persist |
| `POST` | `/api/enquiries/[id]/reevaluate` | Re-run LLM enrichment for an existing enquiry |
| `GET` | `/api/reviews` | Load all reviewer approvals |
| `POST` | `/api/reviews` | Save or update reviewer decision |
| `GET` | `/api/evaluation` | Evaluation report from labelled seed data |
| `GET` | `/api/settings/llm` | Load LLM configuration (tokens masked) |
| `POST` | `/api/settings/llm` | Save LLM configuration |
| `POST` | `/api/settings/llm/test` | Test connector and list models |
| `GET` | `/api/settings/benchmark` | Load last benchmark result or poll job status |
| `POST` | `/api/settings/benchmark` | Start a model benchmark job |

Full request/response examples are documented on the **Docs** page (`/docs`).

---

## Architecture

```
Intake Form → POST /api/enquiries → triageEnquiryEnriched → SQLite
Batch Review → GET /api/enquiries + /api/reviews → detail drawer + approvals
Evaluation   → GET /api/evaluation → rules classifier vs labelled seed rows
Settings     → LLM config + model benchmark → app_settings in SQLite
```

Core triage logic lives in `src/lib/` as pure TypeScript modules:

| Module | Responsibility |
|--------|----------------|
| `normalize.ts` | Normalize urgency, company size, industry; assess description quality |
| `classify.ts` | Keyword-based service-line scoring with confidence heuristics |
| `complexity.ts` | Estimate simple / moderate / complex from signals |
| `enrich.ts` | Rule-based need summary, discovery questions, next steps |
| `llm/enrich.ts` | Optional LLM enrichment with JSON validation and fallback |
| `route.ts` | Deterministic routing policy (thresholds + blocking flags) |
| `triage.ts` | Pipeline orchestrator (`triageEnquiry` and `triageEnquiryEnriched`) |
| `evaluate.ts` | Evaluation harness over labelled seed data |
| `benchmark/` | Model detection, benchmark runner, scoring |
| `db/` | SQLite connection, schema, migrations, seed, repositories |

### Design principles

- **Deterministic routing** — the classifier advises; `route.ts` decides. An LLM never directly controls queue assignment.
- **Manual review is intentional** — low confidence (&lt; 75%), blocking risk flags, or unclear service lines route to manual review.
- **Rules-first baseline** — keyword scoring works offline and is fully testable; LLM augments enrichment when configured.
- **Auditable decisions** — every triage decision stores model version, taxonomy version, rationale, risk flags, and enrichment source.

---

## Project layout

```
src/
  app/              Next.js pages and API routes
  components/       UI (tables, drawer, settings, docs, Mermaid)
  data/             Synthetic seed enquiries
  lib/              Triage pipeline, LLM connector, benchmark, DB layer
context/            Product requirements, architecture notes, taxonomy
docs/               Architecture writeup drafts
cursor/             Implementation prompts and Cursor rules
data/app.db         Local SQLite database (created at runtime, gitignored)
```

---

## Tests

```bash
npm test              # run once
npm run test:watch    # watch mode
```

61 unit tests cover normalization, classification, complexity, routing, evaluation, reviews, LLM config, enrichment fallback, decision persistence, and benchmark scoring.

Example behaviours under test:

- Vague “Need help with systems.” → `unknown`, manual review
- Clear dashboard request → Data & AI, auto-route
- Enterprise healthcare AI → complex, regulated flags
- LLM failure → rules enrichment fallback

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Styles missing or module errors after `npm run build` while dev is running | Stop the dev server, run `rm -rf .next`, then `npm run dev` again |
| **Test Connection** fails | Ensure Ollama is running (`ollama serve`) and the base URL ends with `/v1` |
| Enrichment always shows **Rules** | Check Settings: model must be selected and saved; LLM calls can take 15–45s locally |
| Empty Batch Review after schema change | Delete `data/app.db` and restart to re-seed (live submissions are lost) |
| Benchmark stuck after server restart | In-flight jobs are in-memory only; start a new run from Settings |

See `learnings.md` in the repo root for additional implementation notes and past bug fixes.

---

## Context pack

This repo includes supporting material for building and discussing the prototype:

- `context/` — product requirements, architecture, data contracts, taxonomy, evaluation plan
- `docs/` — architecture writeup drafts
- `cursor/` — implementation prompts and Cursor rules
- `prompts/classifier_prompt.md` — structured LLM classifier prompt

For the most up-to-date technical reference (data model, ontology, API), use the in-app **Docs** page at `/docs`.
