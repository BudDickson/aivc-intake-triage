import type { RiskFlag } from "@/lib/schemas";
import { RISK_FLAG_LABELS } from "@/lib/schemas";

interface RiskFlagsProps {
  flags: RiskFlag[];
}

export function RiskFlags({ flags }: RiskFlagsProps) {
  if (flags.length === 0) {
    return (
      <span className="text-sm text-slate-500 dark:text-slate-400">No risk flags</span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {flags.map((flag) => (
        <span
          key={flag}
          className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200 dark:bg-red-900/40 dark:text-red-200 dark:ring-red-700"
        >
          {RISK_FLAG_LABELS[flag]}
        </span>
      ))}
    </div>
  );
}
