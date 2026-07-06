import "server-only";

import {
  DEFAULT_LLM_CONFIG,
  type LLMConfig,
  validateLLMConfig,
} from "@/lib/llm/config";
import { getDb } from "./connection";

const LLM_CONFIG_KEY = "llm_config";

interface SettingRow {
  value: string;
}

export function getLlmConfig(): LLMConfig {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = ?")
    .get(LLM_CONFIG_KEY) as SettingRow | undefined;

  if (!row) {
    return { ...DEFAULT_LLM_CONFIG };
  }

  try {
    const parsed = JSON.parse(row.value) as unknown;
    const validated = validateLLMConfig(parsed);
    return validated ?? { ...DEFAULT_LLM_CONFIG };
  } catch {
    return { ...DEFAULT_LLM_CONFIG };
  }
}

export function saveLlmConfig(config: LLMConfig): LLMConfig {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`
  ).run(LLM_CONFIG_KEY, JSON.stringify(config), now);

  return config;
}
