import { highlightSignals } from "@/lib/highlightSignals";

interface HighlightedTextProps {
  text: string;
  signals: string[];
}

export function HighlightedText({ text, signals }: HighlightedTextProps) {
  const segments = highlightSignals(text, signals);

  return (
    <span>
      {segments.map((segment, i) =>
        segment.highlighted ? (
          <mark
            key={i}
            className="rounded bg-blue-100 px-0.5 font-medium text-blue-900 ring-1 ring-blue-200 dark:bg-blue-900/50 dark:text-blue-200 dark:ring-blue-700"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={i}>{segment.text}</span>
        )
      )}
    </span>
  );
}
