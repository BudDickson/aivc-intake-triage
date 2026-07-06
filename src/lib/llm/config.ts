export type LLMMode = "disabled" | "cloud" | "local";

export interface LLMConfig {
  mode: LLMMode;
  baseUrl: string;
  model: string;
  apiToken?: string;
}

export const DEFAULT_CLOUD_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_LOCAL_BASE_URL = "http://localhost:11434/v1";

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  mode: "local",
  baseUrl: DEFAULT_LOCAL_BASE_URL,
  model: "",
};

export const MASKED_TOKEN_PLACEHOLDER = "********";

const VALID_MODES = new Set<LLMMode>(["disabled", "cloud", "local"]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function validateLLMTestConfig(raw: unknown): LLMConfig | null {
  if (!raw || typeof raw !== "object") return null;

  const obj = raw as Record<string, unknown>;
  const mode = obj.mode;

  if (typeof mode !== "string" || !VALID_MODES.has(mode as LLMMode)) {
    return null;
  }

  const baseUrl =
    typeof obj.baseUrl === "string" ? normalizeBaseUrl(obj.baseUrl) : "";
  const model = typeof obj.model === "string" ? obj.model.trim() : "";
  const apiToken =
    typeof obj.apiToken === "string" && obj.apiToken.trim().length > 0
      ? obj.apiToken.trim()
      : undefined;

  if (mode === "disabled") {
    return { mode, baseUrl: "", model: "" };
  }

  if (mode === "local") {
    if (!isNonEmptyString(baseUrl)) {
      return null;
    }
    return model
      ? { mode: "local", baseUrl, model }
      : { mode: "local", baseUrl, model: "" };
  }

  if (!apiToken) {
    return null;
  }

  return {
    mode: "cloud",
    baseUrl: DEFAULT_CLOUD_BASE_URL,
    model,
    apiToken,
  };
}

export function validateLLMConfig(raw: unknown): LLMConfig | null {
  if (!raw || typeof raw !== "object") return null;

  const obj = raw as Record<string, unknown>;
  const mode = obj.mode;

  if (typeof mode !== "string" || !VALID_MODES.has(mode as LLMMode)) {
    return null;
  }

  const baseUrl =
    typeof obj.baseUrl === "string" ? normalizeBaseUrl(obj.baseUrl) : "";
  const model = typeof obj.model === "string" ? obj.model.trim() : "";
  const apiToken =
    typeof obj.apiToken === "string" && obj.apiToken.trim().length > 0
      ? obj.apiToken.trim()
      : undefined;

  if (mode === "disabled") {
    return { mode, baseUrl: "", model: "" };
  }

  if (!isNonEmptyString(model)) {
    return null;
  }

  if (mode === "local") {
    if (!isNonEmptyString(baseUrl)) {
      return null;
    }
    return { mode: "local", baseUrl, model };
  }

  // cloud: URL is fixed; token required
  if (!apiToken) {
    return null;
  }

  return {
    mode: "cloud",
    baseUrl: DEFAULT_CLOUD_BASE_URL,
    model,
    apiToken,
  };
}

export function maskConfig(config: LLMConfig): LLMConfig {
  if (!config.apiToken) {
    return { ...config, apiToken: undefined };
  }

  return {
    ...config,
    apiToken: MASKED_TOKEN_PLACEHOLDER,
  };
}

export function isMaskedToken(token: string | undefined): boolean {
  return token === MASKED_TOKEN_PLACEHOLDER;
}

export function mergeConfigWithStoredToken(
  incoming: LLMConfig,
  stored: LLMConfig
): LLMConfig {
  if (incoming.mode === "local") {
    const { apiToken: _removed, ...rest } = incoming;
    return rest;
  }

  if (
    incoming.mode === "cloud" &&
    (!incoming.apiToken || isMaskedToken(incoming.apiToken)) &&
    stored.apiToken
  ) {
    return { ...incoming, apiToken: stored.apiToken };
  }

  if (!incoming.apiToken || isMaskedToken(incoming.apiToken)) {
    const { apiToken: _removed, ...rest } = incoming;
    return rest;
  }

  return incoming;
}
