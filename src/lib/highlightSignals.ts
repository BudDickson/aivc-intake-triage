export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Split text into segments, marking regions that match classification signals.
 * Longer signals are matched first so "spreadsheet reporting" wins over "reporting".
 */
export function highlightSignals(
  text: string,
  signals: string[]
): HighlightSegment[] {
  if (!text || signals.length === 0) {
    return [{ text, highlighted: false }];
  }

  const sorted = [...signals].sort((a, b) => b.length - a.length);
  const lower = text.toLowerCase();
  const ranges: { start: number; end: number }[] = [];

  for (const signal of sorted) {
    const needle = signal.toLowerCase();
    if (!needle) continue;

    let searchFrom = 0;
    while (searchFrom < lower.length) {
      const start = lower.indexOf(needle, searchFrom);
      if (start === -1) break;

      const end = start + needle.length;
      const overlaps = ranges.some(
        (r) => !(end <= r.start || start >= r.end)
      );

      if (!overlaps) {
        ranges.push({ start, end });
      }

      searchFrom = start + 1;
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const { start, end } of ranges) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlighted: false });
    }
    segments.push({ text: text.slice(start, end), highlighted: true });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }

  return segments;
}
