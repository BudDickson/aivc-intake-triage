import { describe, expect, it } from "vitest";
import {
  DEFAULT_LLM_CONFIG,
  MASKED_TOKEN_PLACEHOLDER,
  maskConfig,
  mergeConfigWithStoredToken,
  validateLLMConfig,
  validateLLMTestConfig,
} from "@/lib/llm/config";

describe("validateLLMConfig", () => {
  it("returns default shape for disabled mode", () => {
    expect(
      validateLLMConfig({
        mode: "disabled",
        baseUrl: "https://ignored.example/v1",
        model: "ignored",
      })
    ).toEqual({
      mode: "disabled",
      baseUrl: "",
      model: "",
    });
  });

  it("accepts valid cloud config without base URL", () => {
    expect(
      validateLLMConfig({
        mode: "cloud",
        model: "gpt-4o-mini",
        apiToken: "sk-test",
      })
    ).toEqual({
      mode: "cloud",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiToken: "sk-test",
    });
  });

  it("rejects local config without base URL", () => {
    expect(
      validateLLMConfig({
        mode: "local",
        model: "llama3.1",
      })
    ).toBeNull();
  });

  it("accepts valid local config without token", () => {
    expect(
      validateLLMConfig({
        mode: "local",
        baseUrl: "http://localhost:11434/v1",
        model: "llama3.1",
      })
    ).toEqual({
      mode: "local",
      baseUrl: "http://localhost:11434/v1",
      model: "llama3.1",
    });
  });

  it("rejects cloud config without token", () => {
    expect(
      validateLLMConfig({
        mode: "cloud",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
      })
    ).toBeNull();
  });

  it("rejects invalid mode", () => {
    expect(
      validateLLMConfig({
        mode: "hybrid",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
      })
    ).toBeNull();
  });
});

describe("validateLLMTestConfig", () => {
  it("accepts local config with base URL only", () => {
    expect(
      validateLLMTestConfig({
        mode: "local",
        baseUrl: "http://localhost:11434/v1",
      })
    ).toEqual({
      mode: "local",
      baseUrl: "http://localhost:11434/v1",
      model: "",
    });
  });

  it("rejects local test config without base URL", () => {
    expect(
      validateLLMTestConfig({
        mode: "local",
      })
    ).toBeNull();
  });
});

describe("maskConfig", () => {
  it("masks stored api token", () => {
    expect(
      maskConfig({
        mode: "cloud",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
        apiToken: "sk-secret",
      })
    ).toEqual({
      mode: "cloud",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiToken: MASKED_TOKEN_PLACEHOLDER,
    });
  });
});

describe("mergeConfigWithStoredToken", () => {
  it("preserves stored token when incoming token is masked", () => {
    const stored = {
      mode: "cloud" as const,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiToken: "sk-secret",
    };

    const incoming = {
      mode: "cloud" as const,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiToken: MASKED_TOKEN_PLACEHOLDER,
    };

    expect(mergeConfigWithStoredToken(incoming, stored)).toEqual(stored);
  });

  it("strips api token for local mode", () => {
    const incoming = {
      mode: "local" as const,
      baseUrl: "http://localhost:11434/v1",
      model: "llama3.1",
      apiToken: "should-not-keep",
    };

    expect(
      mergeConfigWithStoredToken(incoming, {
        mode: "cloud",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
        apiToken: "sk-secret",
      })
    ).toEqual({
      mode: "local",
      baseUrl: "http://localhost:11434/v1",
      model: "llama3.1",
    });
  });

  it("returns default config unchanged when no token merge needed", () => {
    expect(
      mergeConfigWithStoredToken(DEFAULT_LLM_CONFIG, DEFAULT_LLM_CONFIG)
    ).toEqual(DEFAULT_LLM_CONFIG);
  });
});
