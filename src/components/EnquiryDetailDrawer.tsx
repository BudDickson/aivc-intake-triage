"use client";

import { useEffect, useState } from "react";
import type { EnquiryRow } from "./EnquiryTable";
import type { ReviewRecord } from "@/lib/reviews";
import type { Complexity, ServiceLine, TriageDecision } from "@/lib/schemas";
import {
  COMPLEXITY_LABELS,
  SERVICE_LINE_LABELS,
} from "@/lib/schemas";
import { shortId } from "@/lib/ids";
import { TriageResult } from "./TriageResult";
import { HighlightedText } from "./HighlightedText";

interface EnquiryDetailDrawerProps {
  row: EnquiryRow | null;
  review?: ReviewRecord;
  onApprove: (record: ReviewRecord) => void | Promise<void>;
  onDecisionUpdated?: (enquiryId: string, decision: TriageDecision) => void;
  onClose: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function EnquiryDetailDrawer({
  row,
  review,
  onApprove,
  onDecisionUpdated,
  onClose,
}: EnquiryDetailDrawerProps) {
  const [serviceLine, setServiceLine] = useState<ServiceLine>("unknown");
  const [complexity, setComplexity] = useState<Complexity>("simple");
  const [decision, setDecision] = useState<TriageDecision | null>(null);
  const [reevaluating, setReevaluating] = useState(false);
  const [reevaluateError, setReevaluateError] = useState<string | null>(null);
  const [reevaluateMessage, setReevaluateMessage] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!row) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [row, onClose]);

  useEffect(() => {
    if (!row) return;
    setDecision(row.decision);
    setReevaluateError(null);
    setReevaluateMessage(null);
  }, [row]);

  useEffect(() => {
    if (!row) return;

    if (review) {
      setServiceLine(review.serviceLine);
      setComplexity(review.complexity);
    } else {
      setServiceLine(row.decision.serviceLine);
      setComplexity(row.decision.complexity);
    }
  }, [row, review]);

  if (!row || !decision) return null;

  const { enquiry } = row;
  const predictedServiceLine = decision.serviceLine;
  const predictedComplexity = decision.complexity;
  const correctedServiceLine = serviceLine !== predictedServiceLine;
  const correctedComplexity = complexity !== predictedComplexity;
  const hasCorrection = correctedServiceLine || correctedComplexity;

  async function handleReevaluate() {
    setReevaluating(true);
    setReevaluateError(null);
    setReevaluateMessage(null);

    try {
      const response = await fetch(
        `/api/enquiries/${enquiry.id}/reevaluate`,
        { method: "POST" }
      );

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to re-evaluate enquiry");
      }

      const result = (await response.json()) as {
        decision: TriageDecision;
      };

      setDecision(result.decision);
      onDecisionUpdated?.(enquiry.id, result.decision);
      setReevaluateMessage(
        result.decision.enrichmentSource === "llm"
          ? "Re-evaluated with model"
          : "Re-evaluated (model unavailable — used rules fallback)"
      );
    } catch (err) {
      setReevaluateError(
        err instanceof Error ? err.message : "Failed to re-evaluate enquiry"
      );
    } finally {
      setReevaluating(false);
    }
  }

  function handleApprove() {
    onApprove({
      enquiryId: enquiry.id,
      serviceLine,
      complexity,
      approved: true,
      approvedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close detail panel"
        className="absolute inset-0 bg-black/20 backdrop-blur-[1px] dark:bg-black/30"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-detail-title"
        className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-xl dark:bg-slate-900 dark:shadow-black/40"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900">
          <h2 id="enquiry-detail-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Enquiry {shortId(enquiry.id)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Original Request
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">ID</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">{enquiry.id}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Submitted</dt>
                <dd className="text-slate-900 dark:text-slate-100">{formatDate(enquiry.submittedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Description</dt>
                <dd className="whitespace-pre-wrap text-slate-900 dark:text-slate-100">
                  <HighlightedText
                    text={enquiry.description}
                    signals={decision.enrichment.keySignals}
                  />
                </dd>
                {decision.enrichment.keySignals.length > 0 && (
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    Highlighted text matches classification signals
                  </p>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Industry</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{enquiry.industry}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Company Size</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{enquiry.companySize}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Urgency</dt>
                  <dd className="capitalize text-slate-900 dark:text-slate-100">{enquiry.urgency}</dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Reviewer Decision
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`review-service-line-${enquiry.id}`}
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Service Line
                </label>
                <select
                  id={`review-service-line-${enquiry.id}`}
                  value={serviceLine}
                  onChange={(e) =>
                    setServiceLine(e.target.value as ServiceLine)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                >
                  {Object.entries(SERVICE_LINE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor={`review-complexity-${enquiry.id}`}
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Complexity
                </label>
                <select
                  id={`review-complexity-${enquiry.id}`}
                  value={complexity}
                  onChange={(e) =>
                    setComplexity(e.target.value as Complexity)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                >
                  {Object.entries(COMPLEXITY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {enquiry.expectedServiceLine && enquiry.expectedComplexity && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Synthetic label reference:{" "}
                {SERVICE_LINE_LABELS[enquiry.expectedServiceLine]} /{" "}
                {COMPLEXITY_LABELS[enquiry.expectedComplexity]}
              </p>
            )}

            {hasCorrection && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                Corrected from classifier:{" "}
                {SERVICE_LINE_LABELS[predictedServiceLine]} /{" "}
                {COMPLEXITY_LABELS[predictedComplexity]}
              </p>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-700">
              {review?.approved ? (
                <p className="text-sm text-green-700 dark:text-green-400">
                  Approved {formatDate(review.approvedAt)}
                </p>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Not Yet Approved</p>
              )}
              <button
                type="button"
                onClick={handleApprove}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
              >
                {review?.approved ? "Update Approval" : "Approve"}
              </button>
            </div>
          </div>

          {reevaluateError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {reevaluateError}
            </p>
          )}
          {reevaluateMessage && (
            <p className="text-sm text-green-700 dark:text-green-400">
              {reevaluateMessage}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Re-run LLM enrichment for this enquiry. Classification and routing
              stay deterministic.
            </p>
            <button
              type="button"
              onClick={handleReevaluate}
              disabled={reevaluating}
              className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {reevaluating ? "Re-Evaluating..." : "Re-Evaluate With Model"}
            </button>
          </div>

          <TriageResult decision={decision} />
        </div>
      </div>
    </div>
  );
}
