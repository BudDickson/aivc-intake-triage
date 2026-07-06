import { NextResponse } from "next/server";
import { getBenchmarkJob, startBenchmarkJob } from "@/lib/benchmark/orchestrator";
import { getBenchmarkResult } from "@/lib/db/benchmarkRepository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId");

    if (jobId) {
      const job = getBenchmarkJob(jobId);
      if (!job) {
        return NextResponse.json({ error: "Benchmark job not found" }, { status: 404 });
      }
      return NextResponse.json(job);
    }

    const lastResult = getBenchmarkResult();
    return NextResponse.json({ lastResult });
  } catch (error) {
    console.error("GET /api/settings/benchmark failed:", error);
    return NextResponse.json(
      { error: "Failed to load benchmark status" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const models = (body as { models?: unknown }).models;

    if (!isStringArray(models)) {
      return NextResponse.json(
        { error: "At least one model must be selected" },
        { status: 400 }
      );
    }

    const uniqueModels = [...new Set(models.map((model) => model.trim()))];

    const job = startBenchmarkJob(uniqueModels);
    return NextResponse.json({ jobId: job.jobId, job });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start benchmark";

    const status = message.includes("already running") ? 409 : 400;

    console.error("POST /api/settings/benchmark failed:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
