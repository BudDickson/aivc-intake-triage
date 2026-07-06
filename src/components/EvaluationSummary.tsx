"use client";

import { useEffect, useState } from "react";
import type { EvaluationReport } from "@/lib/evaluate";
import {
  COMPLEXITY_LABELS,
  SERVICE_LINE_LABELS,
} from "@/lib/schemas";
import type { ServiceLine } from "@/lib/schemas";
import { shortId } from "@/lib/ids";

function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function EvaluationSummary() {
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/evaluation");
        if (!response.ok) {
          throw new Error("Failed to load evaluation");
        }
        const data = await response.json();
        setReport(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load evaluation"
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading evaluation...</p>;
  }

  if (error || !report) {
    return (
      <p className="text-sm text-red-600">{error ?? "Evaluation unavailable"}</p>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-xs text-slate-500">
        Metrics computed from labeled seed enquiries stored in SQLite. Live form
        submissions appear in Batch Review but are excluded here (no ground-truth
        labels).
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Examples"
          value={String(report.total)}
        />
        <MetricCard
          label="Service Line Accuracy"
          value={`${Math.round(report.serviceLineAccuracy * 100)}%`}
          sub={`${report.serviceLineCorrect} / ${report.total} correct`}
        />
        <MetricCard
          label="Complexity Accuracy"
          value={`${Math.round(report.complexityAccuracy * 100)}%`}
          sub={`${report.complexityCorrect} / ${report.total} correct`}
        />
        <MetricCard
          label="Manual Review Rate"
          value={`${Math.round(report.manualReviewRate * 100)}%`}
          sub={`${report.manualReviewCount} cases`}
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="font-medium text-slate-900">Quality Signals</h3>
        <p className="mt-1 text-sm text-slate-600">
          High-confidence errors: <strong>{report.highConfidenceErrors}</strong>{" "}
          (cases where confidence ≥ 75% but label disagrees — the most dangerous failure mode)
        </p>
      </div>

      {report.mismatches.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3">
            <h3 className="font-medium text-slate-900">
              Mismatches ({report.mismatches.length})
            </h3>
            <p className="text-xs text-slate-500">
              Cases where predicted labels differ from expected — useful for discussing failure modes.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {report.mismatches.map((m) => (
              <div key={m.enquiryId} className="px-4 py-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-slate-500" title={m.enquiryId}>
                      {shortId(m.enquiryId)}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{m.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{m.rationale}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <p>
                      <span className="text-slate-500">Expected: </span>
                      {SERVICE_LINE_LABELS[m.expectedServiceLine as ServiceLine]} /{" "}
                      {COMPLEXITY_LABELS[m.expectedComplexity as keyof typeof COMPLEXITY_LABELS]}
                    </p>
                    <p className="mt-1">
                      <span className="text-slate-500">Predicted: </span>
                      {SERVICE_LINE_LABELS[m.predictedServiceLine as ServiceLine]} /{" "}
                      {COMPLEXITY_LABELS[m.predictedComplexity as keyof typeof COMPLEXITY_LABELS]}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {Math.round(m.confidence * 100)}% conf
                      {m.routedToManualReview && " · manual review"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
        <h4 className="text-sm font-medium text-slate-700">Discussion Points</h4>
        <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-slate-600">
          <li>False confident routing is worse than manual review — watch high-confidence errors.</li>
          <li>Manual-review rate is not inherently bad early on; it builds trust and training data.</li>
          <li>Human overrides become the evaluation set for prompt/rule improvements.</li>
          <li>Compare rule-based vs LLM accuracy before switching the default classifier.</li>
        </ul>
      </div>
    </div>
  );
}
