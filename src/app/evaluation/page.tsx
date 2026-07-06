import { EvaluationSummary } from "@/components/EvaluationSummary";

export default function EvaluationPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Evaluation</h2>
        <p className="mt-1 text-sm text-slate-600">
          Classifier performance on the labeled synthetic dataset. Use mismatches
          to discuss failure modes and improvement strategies.
        </p>
      </div>
      <EvaluationSummary />
    </div>
  );
}
