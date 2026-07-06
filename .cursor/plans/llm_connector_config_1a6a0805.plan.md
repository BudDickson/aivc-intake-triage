---
name: LLM Connector Config
overview: Add a generic, OpenAI-compatible LLM connector configurable from the Settings page, supporting either Cloud (API token) or Local (base URL, e.g. Ollama) modes, persisted in SQLite, with a "Test connection" action. The triage pipeline stays on the deterministic classifier; a provider factory makes future wiring trivial.
todos:
  - id: db-settings
    content: Add app_settings table to db connection migrate() and create settingsRepository.ts with getLlmConfig/saveLlmConfig
    status: completed
  - id: llm-config
    content: Create src/lib/llm/config.ts with LLMConfig type, validateLLMConfig, and maskConfig helpers
    status: completed
  - id: llm-connector
    content: "Create src/lib/llm/connector.ts: OpenAICompatibleProvider, getConfiguredProvider factory, and testLLMConnection with timeout"
    status: completed
  - id: api-routes
    content: Add /api/settings/llm (GET/POST with token-preserve) and /api/settings/llm/test (POST) route handlers
    status: completed
  - id: settings-form
    content: Create LlmSettingsForm client component and render it in a new section on the settings page
    status: completed
  - id: verify
    content: Run tests + build, restart dev server, smoke test persistence and test-connection, update learnings.md
    status: completed
isProject: false
---

# LLM Connector Configurable from Settings

## Goal
A generic LLM connector configurable in Settings as either **Cloud** (API token) or **Local** (base URL like Ollama), using one OpenAI-compatible chat protocol. Persist config in SQLite, add a **Test connection** button, and keep triage on the deterministic classifier for now (behind a factory so it can be wired in later).

## Data model
Reuse the existing SQLite + API-route + repository pattern.

- Add a generic key-value table in [src/lib/db/connection.ts](src/lib/db/connection.ts) `migrate()`:

```sql
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

- LLM config stored as one JSON row under key `llm_config`.

## New files

- `src/lib/llm/config.ts` - config type + validation + safe/masking helpers:

```ts
export type LLMMode = "disabled" | "cloud" | "local";
export interface LLMConfig {
  mode: LLMMode;
  baseUrl: string;   // e.g. https://api.openai.com/v1 or http://localhost:11434/v1
  model: string;     // e.g. gpt-4o-mini or llama3.1
  apiToken?: string; // cloud only
}
export const DEFAULT_LLM_CONFIG: LLMConfig = { mode: "disabled", baseUrl: "", model: "" };
export function validateLLMConfig(raw: unknown): LLMConfig | null; // enforces required fields per mode
export function maskConfig(c: LLMConfig): LLMConfig; // apiToken -> "" or "********" for GET responses
```

- `src/lib/llm/connector.ts` - OpenAI-compatible provider + test:
  - `class OpenAICompatibleProvider implements LLMClassifierProvider` (from [src/lib/llmProvider.ts](src/lib/llmProvider.ts)) that POSTs to `${baseUrl}/chat/completions` with a JSON-mode prompt and runs the response through the existing `validateModelClassification`.
  - `getConfiguredProvider()` factory: returns `OpenAICompatibleProvider` when `mode !== "disabled"`, else `defaultClassifierProvider` (deterministic). Not called by triage yet - just ready.
  - `testLLMConnection(config)`: lightweight `GET ${baseUrl}/models` (works for OpenAI, OpenRouter, LM Studio, Ollama `/v1`) with `Authorization: Bearer` when a token is present; returns `{ ok, status, latencyMs, detail }` with a short timeout.

- `src/lib/db/settingsRepository.ts` - `getLlmConfig(): LLMConfig` and `saveLlmConfig(c: LLMConfig): LLMConfig` (upsert JSON into `app_settings`). Server-only, mirrors [src/lib/db/repository.ts](src/lib/db/repository.ts).

- `src/app/api/settings/llm/route.ts` - `runtime = "nodejs"`, `dynamic = "force-dynamic"`:
  - `GET` returns `maskConfig(getLlmConfig())`.
  - `POST` validates body via `validateLLMConfig`; if `apiToken` is empty/omitted on update, preserve the previously stored token (so masking round-trips don't wipe it); saves and returns masked config. Mirrors error handling in [src/app/api/reviews/route.ts](src/app/api/reviews/route.ts).

- `src/app/api/settings/llm/test/route.ts` - `POST` runs `testLLMConnection` against the submitted config (falling back to the stored token when masked) and returns the result JSON.

- `src/components/LlmSettingsForm.tsx` - `"use client"` form:
  - Loads current config from `GET /api/settings/llm` on mount.
  - Mode selector: Disabled / Cloud / Local.
  - Fields: Base URL, Model, API token (password input; shown for Cloud, optional for Local).
  - Buttons: **Save** (`POST /api/settings/llm`) and **Test connection** (`POST /api/settings/llm/test`) with an inline status pill (ok / error + latency).
  - Dark-mode-aware classes consistent with existing settings sections.

## UI wiring
- In [src/app/settings/page.tsx](src/app/settings/page.tsx) add a new "LLM Connector" `<section>` (same card styling) rendering `<LlmSettingsForm />`. Page stays a server component; the form is the client island.

## Flow

```mermaid
flowchart LR
  form[LlmSettingsForm] -->|GET/POST| api[/api/settings/llm/]
  form -->|POST| testApi[/api/settings/llm/test/]
  api --> repo[settingsRepository]
  repo --> db[(app_settings SQLite)]
  testApi --> connector[testLLMConnection]
  connector -->|GET /models| provider[(OpenAI-compatible endpoint)]
```

## Security / notes
- API token stored plaintext in local SQLite `data/app.db` (consistent with this prototype; DB is gitignored). Token is masked in all GET responses and rendered as a password field. This will be called out in `learnings.md` as a known prototype trade-off.
- Test connection uses a short fetch timeout (e.g. 5s via `AbortController`) so a bad local URL fails fast.

## Verification
- `npm test` (existing 31 pass; add optional unit tests for `validateLLMConfig`/`maskConfig`).
- `npm run build`.
- Restart dev server (kill existing, `rm -rf .next`, `npm run dev`) per project convention, then smoke test: save a Local (Ollama) config and a Cloud config, reload to confirm persistence, and run Test connection for both.
- Update `learnings.md` with the connector design and the token-storage caveat.