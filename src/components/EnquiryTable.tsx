"use client";

import { useEffect, useMemo, useState } from "react";
import { isCorrectedFromPrediction } from "@/lib/reviews";
import type { ReviewRecord } from "@/lib/reviews";
import type {
  Complexity,
  EnquiryInput,
  ServiceLine,
  TriageDecision,
} from "@/lib/schemas";
import {
  COMPLEXITY_LABELS,
  SERVICE_LINE_LABELS,
} from "@/lib/schemas";
import { tableIdDisplay } from "@/lib/ids";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { EnquiryDetailDrawer } from "./EnquiryDetailDrawer";
import { useReviews } from "./useReviews";

export interface EnquiryRow {
  enquiry: EnquiryInput & {
    expectedServiceLine?: ServiceLine;
    expectedComplexity?: Complexity;
    source?: "seed" | "live";
  };
  decision: TriageDecision;
}

type SortKey =
  | "id"
  | "description"
  | "serviceLine"
  | "complexity"
  | "confidence"
  | "route"
  | "review";

type SortDir = "asc" | "desc";

const COMPLEXITY_RANK: Record<Complexity, number> = {
  simple: 0,
  moderate: 1,
  complex: 2,
};

const SORT_COLUMNS: { key: SortKey; label: string }[] = [
  { key: "id", label: "ID" },
  { key: "description", label: "Description" },
  { key: "serviceLine", label: "Service Line" },
  { key: "complexity", label: "Complexity" },
  { key: "confidence", label: "Confidence" },
  { key: "route", label: "Route" },
  { key: "review", label: "Review" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function compareValues(a: string | number, b: string | number): number {
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b));
}

function getSortValue(
  row: EnquiryRow,
  key: SortKey,
  getReview: (id: string) => ReviewRecord | undefined
): string | number {
  const { enquiry, decision } = row;

  switch (key) {
    case "id":
      return enquiry.id;
    case "description":
      return enquiry.description;
    case "serviceLine":
      return SERVICE_LINE_LABELS[decision.serviceLine as ServiceLine];
    case "complexity":
      return COMPLEXITY_RANK[decision.complexity];
    case "confidence":
      return decision.confidence;
    case "route":
      return `${decision.route.queue}|${decision.route.teamLead ?? ""}`;
    case "review": {
      const review = getReview(enquiry.id);
      return review?.approved ? 1 : 0;
    }
  }
}

function SortIndicator({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDir;
}) {
  if (!active) {
    return (
      <span className="ml-1 text-slate-300 dark:text-slate-600" aria-hidden="true">
        ↕
      </span>
    );
  }

  return (
    <span className="ml-1 text-slate-700 dark:text-slate-300" aria-hidden="true">
      {direction === "asc" ? "↑" : "↓"}
    </span>
  );
}

export function EnquiryTable() {
  const [filterServiceLine, setFilterServiceLine] = useState<string>("all");
  const [filterQueue, setFilterQueue] = useState<string>("all");
  const [filterComplexity, setFilterComplexity] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selected, setSelected] = useState<EnquiryRow | null>(null);
  const [rows, setRows] = useState<EnquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { getReview, upsertReview } = useReviews();

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await fetch("/api/enquiries");
        if (!response.ok) {
          throw new Error("Failed to load enquiries");
        }
        const data = await response.json();
        setRows(data);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Failed to load enquiries"
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = rows.filter(({ decision }) => {
    if (filterServiceLine !== "all" && decision.serviceLine !== filterServiceLine)
      return false;
    if (filterQueue !== "all" && decision.route.queue !== filterQueue) return false;
    if (filterComplexity !== "all" && decision.complexity !== filterComplexity)
      return false;
    return true;
  });

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const aVal = getSortValue(a, sortKey, getReview);
      const bVal = getSortValue(b, sortKey, getReview);
      const cmp = compareValues(aVal, bVal);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir, getReview]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const hasActiveFilters =
    filterServiceLine !== "all" ||
    filterQueue !== "all" ||
    filterComplexity !== "all";

  function clearFilters() {
    setFilterServiceLine("all");
    setFilterQueue("all");
    setFilterComplexity("all");
  }

  const selectedReview = selected ? getReview(selected.enquiry.id) : undefined;

  function handleDecisionUpdated(
    enquiryId: string,
    decision: TriageDecision
  ) {
    setRows((current) =>
      current.map((row) =>
        row.enquiry.id === enquiryId ? { ...row, decision } : row
      )
    );
    setSelected((current) =>
      current?.enquiry.id === enquiryId ? { ...current, decision } : current
    );
  }

  return (
    <div>
      {loadError && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400">{loadError}</p>
      )}
      {loading && (
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Loading enquiries...</p>
      )}
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={filterServiceLine}
          onChange={(e) => setFilterServiceLine(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="all">All Service Lines</option>
          {Object.entries(SERVICE_LINE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={filterQueue}
          onChange={(e) => setFilterQueue(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="all">All Queues</option>
          <option value="team_lead">Auto-Routed</option>
          <option value="manual_review">Manual Review</option>
        </select>
        <select
          value={filterComplexity}
          onChange={(e) => setFilterComplexity(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="all">All Complexity</option>
          {Object.entries(COMPLEXITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className={`rounded-lg border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white disabled:text-slate-400 disabled:opacity-50 dark:disabled:border-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 ${
            hasActiveFilters
              ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
              : ""
          }`}
        >
          Clear Filters
        </button>
        <span className="self-center text-sm text-slate-500 dark:text-slate-400">
          Showing {sorted.length} of {rows.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <table className="w-full text-left text-sm text-slate-900 dark:text-slate-100">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            <tr>
              {SORT_COLUMNS.map(({ key, label }) => (
                <th
                  key={key}
                  scope="col"
                  aria-sort={
                    sortKey === key
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => handleSort(key)}
                    className="inline-flex items-center rounded hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 dark:hover:text-slate-100 dark:focus:ring-offset-slate-800"
                  >
                    {label}
                    <SortIndicator
                      active={sortKey === key}
                      direction={sortDir}
                    />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {sorted.map((row) => {
              const { enquiry, decision } = row;
              const review = getReview(enquiry.id);
              const corrected =
                review?.approved &&
                isCorrectedFromPrediction(
                  review,
                  decision.serviceLine,
                  decision.complexity
                );

              return (
                <tr
                  key={enquiry.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`View details for enquiry ${enquiry.id}`}
                  className="cursor-pointer hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 dark:hover:bg-slate-700/60 dark:focus:bg-slate-700/60"
                  onClick={() => setSelected(row)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(row);
                    }
                  }}
                >
                  <td
                    className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300"
                    title={enquiry.id}
                  >
                    {tableIdDisplay(enquiry.id)}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-700 dark:text-slate-300">
                    {enquiry.description}
                  </td>
                  <td className="px-4 py-3">
                    {SERVICE_LINE_LABELS[decision.serviceLine as ServiceLine]}
                  </td>
                  <td className="px-4 py-3">
                    {COMPLEXITY_LABELS[decision.complexity]}
                  </td>
                  <td className="px-4 py-3">
                    <ConfidenceBadge confidence={decision.confidence} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        decision.route.queue === "manual_review"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                          : "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200"
                      }`}
                    >
                      {decision.route.queue === "manual_review"
                        ? "Manual Review"
                        : decision.route.teamLead ?? "Auto-Routed"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {review?.approved ? (
                        <span
                          className="inline-flex w-fit rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/50 dark:text-green-200"
                          title={`Approved ${formatDate(review.approvedAt)}`}
                        >
                          Approved
                        </span>
                      ) : (
                        <span className="inline-flex w-fit rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          Pending
                        </span>
                      )}
                      {corrected && (
                        <span className="inline-flex w-fit rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700">
                          Corrected
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <EnquiryDetailDrawer
        row={selected}
        review={selectedReview}
        onApprove={upsertReview}
        onDecisionUpdated={handleDecisionUpdated}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
