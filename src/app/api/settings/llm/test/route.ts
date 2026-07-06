import { NextResponse } from "next/server";
import { getLlmConfig } from "@/lib/db/settingsRepository";
import {
  isMaskedToken,
  mergeConfigWithStoredToken,
  validateLLMTestConfig,
} from "@/lib/llm/config";
import { testLLMConnection } from "@/lib/llm/connector";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validated = validateLLMTestConfig(body);

    if (!validated) {
      return NextResponse.json(
        { error: "Invalid LLM configuration" },
        { status: 400 }
      );
    }

    const stored = getLlmConfig();
    const config = mergeConfigWithStoredToken(validated, stored);

    if (
      config.mode === "cloud" &&
      (!config.apiToken || isMaskedToken(config.apiToken))
    ) {
      return NextResponse.json(
        { error: "API token is required for cloud mode" },
        { status: 400 }
      );
    }

    const result = await testLLMConnection(config);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/settings/llm/test failed:", error);
    return NextResponse.json(
      { error: "Failed to test LLM connection" },
      { status: 500 }
    );
  }
}
