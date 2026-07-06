import {
  ApiEndpoint,
  DocSection,
} from "./DocPrimitives";

export function ApiReferenceSection() {
  return (
    <DocSection id="api-reference" title="API Reference">
      <p>
        All endpoints are Next.js App Router API routes under{" "}
        <code className="rounded bg-slate-100 px-1 font-mono text-xs dark:bg-slate-800">
          /api/*
        </code>
        . Responses are JSON. Dynamic routes use{" "}
        <code className="rounded bg-slate-100 px-1 font-mono text-xs dark:bg-slate-800">
          runtime = nodejs
        </code>
        .
      </p>

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Enquiries
      </p>

      <ApiEndpoint
        method="GET"
        path="/api/enquiries"
        description="List all enquiries with their latest triage decisions, newest first."
        response={`[
  {
    "enquiry": {
      "id": "00000000-0000-4000-8000-000000000001",
      "submittedAt": "2026-01-15T10:00:00Z",
      "description": "...",
      "industry": "SaaS",
      "companySize": "45 employees",
      "urgency": "normal",
      "source": "seed",
      "expectedServiceLine": "data_ai",
      "expectedComplexity": "simple"
    },
    "decision": { /* TriageDecision */ }
  }
]`}
        errors={["500 — Failed to load enquiries"]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/enquiries"
        description="Submit a live enquiry, run the enriched triage pipeline (LLM enrichment with rules fallback), persist to SQLite, and return the result."
        request={`{
  "description": "We need help with ...",  // required
  "industry": "Healthcare",
  "companySize": "500 employees",
  "urgency": "normal"
}`}
        response={`{
  "enquiry": {
    "id": "a1b2c3d4-e5f6-4789-a012-3456789abcde",
    "submittedAt": "2026-07-06T01:00:00.000Z",
    "description": "...",
    "industry": "Healthcare",
    "companySize": "500 employees",
    "urgency": "normal",
    "source": "live"
  },
  "decision": { /* TriageDecision */ }
}`}
        errors={[
          "400 — description is required",
          "500 — Failed to create enquiry",
        ]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/enquiries/{id}/reevaluate"
        description="Re-run triageEnquiryEnriched for an existing enquiry and update the stored decision. Used by the Batch Review 'Re-Evaluate With Model' action."
        response={`{
  "enquiry": { /* EnquiryInput + source */ },
  "decision": { /* updated TriageDecision */ }
}`}
        errors={[
          "404 — Enquiry not found",
          "500 — Failed to re-evaluate enquiry",
        ]}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Reviews
      </p>

      <ApiEndpoint
        method="GET"
        path="/api/reviews"
        description="Return all reviewer decisions as a map keyed by enquiryId."
        response={`{
  "00000000-0000-4000-8000-000000000001": {
    "enquiryId": "00000000-0000-4000-8000-000000000001",
    "serviceLine": "data_ai",
    "complexity": "simple",
    "approved": true,
    "approvedAt": "2026-07-06T01:00:00.000Z"
  }
}`}
        errors={["500 — Failed to load reviews"]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/reviews"
        description="Upsert a reviewer decision (approve with optional service-line/complexity override)."
        request={`{
  "enquiryId": "00000000-0000-4000-8000-000000000001",
  "serviceLine": "data_ai",
  "complexity": "moderate",
  "approved": true,
  "approvedAt": "2026-07-06T01:00:00.000Z"
}`}
        response={`{ /* same as request body */ }`}
        errors={[
          "400 — Invalid review record",
          "500 — Failed to save review",
        ]}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Evaluation
      </p>

      <ApiEndpoint
        method="GET"
        path="/api/evaluation"
        description="Run the evaluation harness over labeled seed enquiries and return accuracy metrics plus mismatch details."
        response={`{
  "total": 30,
  "serviceLineCorrect": 24,
  "serviceLineAccuracy": 0.8,
  "complexityCorrect": 22,
  "complexityAccuracy": 0.733,
  "manualReviewCount": 8,
  "manualReviewRate": 0.267,
  "highConfidenceErrors": 2,
  "mismatches": [
    {
      "enquiryId": "00000000-0000-4000-8000-000000000009",
      "description": "...",
      "expectedServiceLine": "unknown",
      "predictedServiceLine": "technology_implementation",
      "expectedComplexity": "simple",
      "predictedComplexity": "simple",
      "confidence": 0.62,
      "routedToManualReview": true,
      "rationale": "..."
    }
  ]
}`}
        errors={["500 — Failed to run evaluation"]}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Settings — LLM Connector
      </p>

      <ApiEndpoint
        method="GET"
        path="/api/settings/llm"
        description="Load persisted LLM configuration. API tokens are masked as ******** in the response."
        response={`{
  "mode": "local",
  "baseUrl": "http://localhost:11434/v1",
  "model": "llama3.2:3b"
}`}
        errors={["500 — Failed to load LLM settings"]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/settings/llm"
        description="Save LLM configuration to app_settings. Merges stored API token when client sends masked placeholder."
        request={`{
  "mode": "local",
  "baseUrl": "http://localhost:11434/v1",
  "model": "llama3.2:3b"
}`}
        response={`{ /* saved config, token masked */ }`}
        errors={[
          "400 — Invalid LLM configuration",
          "500 — Failed to save LLM settings",
        ]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/settings/llm/test"
        description="Test connectivity to the OpenAI-compatible endpoint. Returns latency and detected model list from GET /v1/models."
        request={`{
  "mode": "local",
  "baseUrl": "http://localhost:11434/v1",
  "model": ""
}`}
        response={`{
  "ok": true,
  "status": 200,
  "latencyMs": 42,
  "detail": "Connected to http://localhost:11434/v1 · 5 model(s) found",
  "models": ["llama3.2:3b", "mistral:7b"]
}`}
        errors={[
          "400 — Invalid LLM configuration or missing API token (cloud mode)",
          "500 — Failed to test LLM connection",
        ]}
      />

      <p className="font-medium text-slate-800 dark:text-slate-200">
        Settings — Model Benchmark
      </p>

      <ApiEndpoint
        method="GET"
        path="/api/settings/benchmark"
        description="Return the last persisted benchmark result. No query params."
        response={`{
  "lastResult": {
    "jobId": "uuid",
    "completedAt": "2026-07-06T01:00:00.000Z",
    "models": ["llama3.2:3b"],
    "recommendedModel": "llama3.2:3b",
    "results": [ /* ModelBenchmarkResult[] */ ]
  }
}`}
        errors={["500 — Failed to load benchmark status"]}
      />

      <ApiEndpoint
        method="GET"
        path="/api/settings/benchmark?jobId={uuid}"
        description="Poll an in-flight benchmark job for live status and partial results."
        response={`{
  "jobId": "uuid",
  "status": "running",
  "models": ["llama3.2:3b", "mistral:7b"],
  "currentModelIndex": 0,
  "currentModel": "llama3.2:3b",
  "currentEnquiryIndex": 7,
  "totalEnquiries": 12,
  "startedAt": "2026-07-06T01:00:00.000Z",
  "results": [ /* ModelBenchmarkResult[] */ ]
}`}
        errors={[
          "404 — Benchmark job not found",
          "500 — Failed to load benchmark status",
        ]}
      />

      <ApiEndpoint
        method="POST"
        path="/api/settings/benchmark"
        description="Start a benchmark job comparing selected models on the 12-enquiry golden subset. Runs asynchronously; poll with jobId."
        request={`{
  "models": ["llama3.2:3b", "mistral:7b"]
}`}
        response={`{
  "jobId": "uuid",
  "job": { /* BenchmarkJob */ }
}`}
        errors={[
          "400 — At least one model must be selected, or LLM not configured",
          "409 — A benchmark is already running",
          "500 — Failed to start benchmark",
        ]}
      />
    </DocSection>
  );
}
