import "server-only";

import { getLlmConfig } from "@/lib/db/settingsRepository";
import type { LLMConfig } from "@/lib/llm/config";
import {
  defaultClassifierProvider,
  type LLMClassifierProvider,
  type ModelClassification,
  validateModelClassification,
} from "@/lib/llmProvider";

const DEFAULT_TIMEOUT_MS = 5000;
const ENRICHMENT_TIMEOUT_MS = 45000;
export const BENCHMARK_CLASSIFICATION_TIMEOUT_MS = 30000;

export interface LLMConnectionTestResult {
  ok: boolean;
  status: number | null;
  latencyMs: number;
  detail: string;
  models?: string[];
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function parseModelsFromResponse(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];

  const obj = payload as Record<string, unknown>;
  if (!Array.isArray(obj.data)) return [];

  const models = obj.data
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const id = (item as Record<string, unknown>).id;
      return typeof id === "string" ? id : null;
    })
    .filter((id): id is string => Boolean(id));

  return [...new Set(models)].sort();
}

function buildAuthHeaders(config: LLMConfig): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config.apiToken) {
    headers.Authorization = `Bearer ${config.apiToken}`;
  }

  return headers;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function chatJson<T>(
  config: LLMConfig,
  messages: ChatMessage[],
  validate: (raw: unknown) => T | null,
  timeoutMs = ENRICHMENT_TIMEOUT_MS
): Promise<T | null> {
  if (config.mode === "disabled" || !config.baseUrl || !config.model) {
    return null;
  }

  const baseUrl = normalizeBaseUrl(config.baseUrl);

  try {
    const response = await fetchWithTimeout(
      `${baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: buildAuthHeaders(config),
        body: JSON.stringify({
          model: config.model,
          response_format: { type: "json_object" },
          messages,
          temperature: 0.2,
        }),
      },
      timeoutMs
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };

    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      return null;
    }

    const parsed = JSON.parse(content) as unknown;
    return validate(parsed);
  } catch {
    return null;
  }
}

export async function testLLMConnection(
  config: LLMConfig
): Promise<LLMConnectionTestResult> {
  if (config.mode === "disabled") {
    return {
      ok: false,
      status: null,
      latencyMs: 0,
      detail: "LLM connector is disabled",
    };
  }

  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const startedAt = Date.now();

  try {
    const response = await fetchWithTimeout(`${baseUrl}/models`, {
      method: "GET",
      headers: buildAuthHeaders(config),
    });

    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const body = await response.text();
      return {
        ok: false,
        status: response.status,
        latencyMs,
        detail: body.slice(0, 200) || response.statusText,
      };
    }

    const payload = (await response.json()) as unknown;
    const models = parseModelsFromResponse(payload);

    return {
      ok: true,
      status: response.status,
      latencyMs,
      detail:
        models.length > 0
          ? `Connected to ${baseUrl} · ${models.length} model(s) found`
          : `Connected to ${baseUrl}`,
      models,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const detail =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Connection timed out"
          : error.message
        : "Connection failed";

    return {
      ok: false,
      status: null,
      latencyMs,
      detail,
    };
  }
}

export const CLASSIFICATION_PROMPT = `You are an intake triage classifier for professional services enquiries.
Return ONLY valid JSON with these fields:
- serviceLine: one of strategy_transformation, data_ai, technology_implementation, risk_compliance, operations_improvement, financial_advisory, people_change, unknown
- complexity: one of simple, moderate, complex
- confidence: number between 0 and 1
- rationale: string
- keySignals: string[]
- riskFlags: string[] (use values from: multi_service_scope, unclear_service_line, high_urgency, thin_description, compliance_sensitive, large_enterprise)
- needSummary: string
- missingInformation: string[]
- suggestedDiscoveryQuestions: string[]`;

export async function classifyWithModel(
  config: LLMConfig,
  model: string,
  input: {
    description: string;
    industry: string;
    companySize: string;
    urgency: string;
  },
  timeoutMs = BENCHMARK_CLASSIFICATION_TIMEOUT_MS
): Promise<ModelClassification | null> {
  const modelConfig: LLMConfig = { ...config, model };
  const userContent = JSON.stringify(input);

  return chatJson(
    modelConfig,
    [
      { role: "system", content: CLASSIFICATION_PROMPT },
      { role: "user", content: userContent },
    ],
    validateModelClassification,
    timeoutMs
  );
}

export class OpenAICompatibleProvider implements LLMClassifierProvider {
  name: string;

  constructor(private readonly config: LLMConfig) {
    this.name = `openai-compatible:${config.model}`;
  }

  async classify(input: {
    description: string;
    industry: string;
    companySize: string;
    urgency: string;
  }): Promise<ModelClassification | null> {
    const userContent = JSON.stringify({
      description: input.description,
      industry: input.industry,
      companySize: input.companySize,
      urgency: input.urgency,
    });

    return chatJson(
      this.config,
      [
        { role: "system", content: CLASSIFICATION_PROMPT },
        { role: "user", content: userContent },
      ],
      validateModelClassification,
      DEFAULT_TIMEOUT_MS
    );
  }
}

export function getConfiguredProvider(): LLMClassifierProvider {
  const config = getLlmConfig();

  if (config.mode === "disabled") {
    return defaultClassifierProvider;
  }

  return new OpenAICompatibleProvider(config);
}
