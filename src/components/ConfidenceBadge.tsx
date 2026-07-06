interface ConfidenceBadgeProps {
  confidence: number;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const pct = Math.round(confidence * 100);
  const color =
    confidence >= 0.75
      ? "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200"
      : confidence >= 0.55
        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
        : "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200";

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {pct}% confidence
    </span>
  );
}
