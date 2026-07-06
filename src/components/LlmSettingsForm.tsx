"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_LLM_CONFIG,
  DEFAULT_LOCAL_BASE_URL,
  MASKED_TOKEN_PLACEHOLDER,
  type LLMConfig,
  type LLMMode,
} from "@/lib/llm/config";

interface ConnectionTestResult {
  ok: boolean;
  status: number | null;
  latencyMs: number;
  detail: string;
  models?: string[];
}

const MODE_OPTIONS: { value: LLMMode; label: string; enabled: boolean }[] = [
  { value: "disabled", label: "Disabled", enabled: false },
  { value: "cloud", label: "Cloud (API Token)", enabled: false },
  { value: "local", label: "Local (URL)", enabled: true },
];

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

function normalizeLoadedConfig(data: LLMConfig): LLMConfig {
  if (data.mode === "local") {
    return {
      mode: "local",
      baseUrl: data.baseUrl || DEFAULT_LOCAL_BASE_URL,
      model: data.model,
    };
  }

  return {
    mode: "local",
    baseUrl: DEFAULT_LOCAL_BASE_URL,
    model: data.model,
  };
}

function payloadForSave(config: LLMConfig): LLMConfig {
  if (config.mode === "local") {
    return {
      mode: "local",
      baseUrl: config.baseUrl,
      model: config.model,
    };
  }

  if (config.mode === "cloud") {
    return {
      mode: "cloud",
      baseUrl: "",
      model: config.model,
      apiToken: config.apiToken,
    };
  }

  return { mode: "disabled", baseUrl: "", model: "" };
}

function payloadForTest(config: LLMConfig): LLMConfig {
  if (config.mode === "local") {
    return {
      mode: "local",
      baseUrl: config.baseUrl,
      model: config.model,
    };
  }

  return payloadForSave(config);
}

function pickDefaultModel(
  models: string[],
  currentModel: string
): string {
  if (currentModel && models.includes(currentModel)) {
    return currentModel;
  }
  return models[0] ?? "";
}

export function LlmSettingsForm() {
  const [config, setConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(
    null
  );

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/settings/llm");
        if (!response.ok) {
          throw new Error("Failed to load LLM settings");
        }

        const data = (await response.json()) as LLMConfig;
        const normalized = normalizeLoadedConfig(data);
        setConfig(normalized);
        if (normalized.model) {
          setAvailableModels([normalized.model]);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load LLM settings"
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  function updateField<K extends keyof LLMConfig>(
    key: K,
    value: LLMConfig[K]
  ) {
    setConfig((current) => {
      const next = { ...current, [key]: value };

      if (key === "mode") {
        if (value === "local") {
          delete next.apiToken;
        }
        if (value === "cloud") {
          next.baseUrl = "";
        }
      }

      if (key === "baseUrl") {
        next.model = "";
        setAvailableModels([]);
        setTestResult(null);
      }

      return next;
    });
    setSaveMessage(null);
    if (key !== "baseUrl") {
      setTestResult(null);
    }
  }

  async function handleSave() {
    if (config.mode === "local" && !config.model) {
      setError("Test the connection and select a model before saving");
      return;
    }

    setSaving(true);
    setError(null);
    setSaveMessage(null);

    try {
      const response = await fetch("/api/settings/llm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadForSave(config)),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to save LLM settings");
      }

      const saved = (await response.json()) as LLMConfig;
      const normalized = normalizeLoadedConfig(saved);
      setConfig(normalized);
      if (normalized.model) {
        setAvailableModels((current) =>
          current.includes(normalized.model)
            ? current
            : [...current, normalized.model].sort()
        );
      }
      setSaveMessage("Settings saved");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save LLM settings"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setError(null);
    setTestResult(null);

    try {
      const response = await fetch("/api/settings/llm/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadForTest(config)),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to test connection");
      }

      const result = (await response.json()) as ConnectionTestResult;
      setTestResult(result);

      if (result.ok && result.models && result.models.length > 0) {
        setAvailableModels(result.models);
        setConfig((current) => ({
          ...current,
          model: pickDefaultModel(result.models!, current.model),
        }));
      } else if (result.ok) {
        setAvailableModels([]);
        setConfig((current) => ({ ...current, model: "" }));
        setError("Connected, but no models were returned from the endpoint");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to test connection"
      );
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Loading LLM settings...
      </p>
    );
  }

  const showConnectionFields = config.mode !== "disabled";
  const canSave =
    config.mode !== "local" || Boolean(config.model && config.baseUrl);

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
      {saveMessage && (
        <p className="text-sm text-green-700 dark:text-green-400">
          {saveMessage}
        </p>
      )}

      <div>
        <label
          htmlFor="llm-mode"
          className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          Mode
        </label>
        <select
          id="llm-mode"
          value={config.mode}
          onChange={(e) => updateField("mode", e.target.value as LLMMode)}
          className={inputClassName}
        >
          {MODE_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={!option.enabled}
            >
              {option.label}
              {!option.enabled ? " (Coming Soon)" : ""}
            </option>
          ))}
        </select>
      </div>

      {showConnectionFields && (
        <>
          {config.mode === "local" && (
            <div>
              <label
                htmlFor="llm-base-url"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Base URL
              </label>
              <input
                id="llm-base-url"
                type="url"
                value={config.baseUrl}
                onChange={(e) => updateField("baseUrl", e.target.value)}
                placeholder="http://localhost:11434/v1"
                className={inputClassName}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                OpenAI-compatible endpoint. Ollama uses{" "}
                <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">
                  /v1
                </code>
                . Test the connection to load available models.
              </p>
            </div>
          )}

          {config.mode === "local" && availableModels.length > 0 && (
            <div>
              <label
                htmlFor="llm-model"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Model
              </label>
              <select
                id="llm-model"
                value={config.model}
                onChange={(e) => updateField("model", e.target.value)}
                className={inputClassName}
              >
                <option value="">Select a Model</option>
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
          )}

          {config.mode === "cloud" && (
            <div>
              <label
                htmlFor="llm-api-token"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                API Token
              </label>
              <input
                id="llm-api-token"
                type="password"
                value={config.apiToken ?? ""}
                onChange={(e) => updateField("apiToken", e.target.value)}
                placeholder={
                  config.apiToken === MASKED_TOKEN_PLACEHOLDER
                    ? "Saved token (enter new value to replace)"
                    : "sk-..."
                }
                className={inputClassName}
              />
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !canSave}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>

        {showConnectionFields && (
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || (config.mode === "local" && !config.baseUrl)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {testing ? "Testing..." : "Test Connection"}
          </button>
        )}

        {testResult && (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
              testResult.ok
                ? "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200"
                : "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200"
            }`}
            title={testResult.detail}
          >
            {testResult.ok ? "Connected" : "Failed"} · {testResult.latencyMs}ms
            {testResult.ok && testResult.models
              ? ` · ${testResult.models.length} models`
              : ""}
          </span>
        )}
      </div>

      {testResult && !testResult.ok && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {testResult.detail}
        </p>
      )}
    </div>
  );
}
