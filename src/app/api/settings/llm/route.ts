import { NextResponse } from "next/server";
import { getLlmConfig, saveLlmConfig } from "@/lib/db/settingsRepository";
import {
  maskConfig,
  mergeConfigWithStoredToken,
  validateLLMConfig,
} from "@/lib/llm/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const config = getLlmConfig();
    return NextResponse.json(maskConfig(config));
  } catch (error) {
    console.error("GET /api/settings/llm failed:", error);
    return NextResponse.json(
      { error: "Failed to load LLM settings" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validated = validateLLMConfig(body);

    if (!validated) {
      return NextResponse.json(
        { error: "Invalid LLM configuration" },
        { status: 400 }
      );
    }

    const stored = getLlmConfig();
    const merged = mergeConfigWithStoredToken(validated, stored);
    const saved = saveLlmConfig(merged);

    return NextResponse.json(maskConfig(saved));
  } catch (error) {
    console.error("POST /api/settings/llm failed:", error);
    return NextResponse.json(
      { error: "Failed to save LLM settings" },
      { status: 500 }
    );
  }
}
