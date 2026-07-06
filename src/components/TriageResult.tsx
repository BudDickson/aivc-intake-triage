import type { TriageDecision } from "@/lib/schemas";
import {
  COMPLEXITY_LABELS,
  SERVICE_LINE_LABELS,
} from "@/lib/schemas";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { RiskFlags } from "./RiskFlags";

interface TriageResultProps {
  decision: TriageDecision;
}

export function TriageResult({ decision }: TriageResultProps) {
  const isManualReview = decision.route.queue === "manual_review";

  return (
    <div className="space-y-4">
      {/* Route banner */}
      <div
        className={`rounded-lg border p-4 ${
          isManualReview
            ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/30"
            : "border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/30"
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            {isManualReview ? "Manual Review Required" : "Auto-Routed"}
          </h3>
          <ConfidenceBadge confidence={decision.confidence} />
        </div>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{decision.route.reason}</p>
        {decision.route.teamLead && (
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {isManualReview ? "Recommended: " : "Assigned to: "}
            {decision.route.teamLead}
            <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
              (SLA: {decision.route.slaHours}h)
            </span>
          </p>
        )}
      </div>

      {/* Classification output */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Classification
        </h4>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Service Line</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {SERVICE_LINE_LABELS[decision.serviceLine]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Complexity</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {COMPLEXITY_LABELS[decision.complexity]}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{decision.rationale}</p>
      </div>

      {/* Enrichment */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Enrichment
          </h4>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
              decision.enrichmentSource === "llm"
                ? "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200"
                : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            }`}
          >
            Enriched by: {decision.enrichmentSource === "llm" ? "Model" : "Rules"}
          </span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">{decision.enrichment.needSummary}</p>

        {decision.enrichment.keySignals.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Matched Signals</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {decision.enrichment.keySignals.map((s) => (
                <span
                  key={s}
                  className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-900/50 dark:text-blue-200"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Suggested Next Step</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            {decision.enrichment.likelyNextStep}
          </p>
        </div>

        {decision.enrichment.missingInformation.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Missing Information</p>
            <ul className="mt-1 list-inside list-disc text-sm text-slate-600 dark:text-slate-300">
              {decision.enrichment.missingInformation.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Discovery Questions</p>
          <ul className="mt-1 list-inside list-disc text-sm text-slate-600 dark:text-slate-300">
            {decision.enrichment.suggestedDiscoveryQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Risk flags */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Risk Flags
        </h4>
        <RiskFlags flags={decision.riskFlags} />
      </div>

      {/* Routing policy note */}
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-600 dark:bg-slate-800/30">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <strong>Design note:</strong> Classification uses keyword scoring; routing
          is deterministic (confidence ≥ 75% + no blocking flags → auto-route).
          Model version: {decision.modelVersion}.
        </p>
      </div>
    </div>
  );
}
