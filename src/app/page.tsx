import { IntakeForm } from "@/components/IntakeForm";

export default function IntakePage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">New Enquiry</h2>
        <p className="mt-1 text-sm text-slate-600">
          Submit an inbound enquiry to see classification, complexity, enrichment,
          and routing decisions. Submissions are saved to SQLite.
        </p>
      </div>
      <IntakeForm />
    </div>
  );
}
