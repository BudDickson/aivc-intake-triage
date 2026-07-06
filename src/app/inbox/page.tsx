import { EnquiryTable } from "@/components/EnquiryTable";

export default function InboxPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Batch Review
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Triage results loaded from SQLite. Filter by service line, complexity,
          or routing queue. Click a row to review and approve.
        </p>
      </div>
      <EnquiryTable />
    </div>
  );
}
