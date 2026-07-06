import { describe, expect, it } from "vitest";
import { highlightSignals } from "../highlightSignals";

function highlightedText(segments: ReturnType<typeof highlightSignals>) {
  return segments
    .filter((s) => s.highlighted)
    .map((s) => s.text)
    .join("|");
}

describe("highlightSignals", () => {
  it("highlights matched signals in E001 description", () => {
    const text =
      "We need help cleaning up our weekly revenue dashboard and replacing manual spreadsheet reporting.";
    const segments = highlightSignals(text, [
      "dashboard",
      "spreadsheet reporting",
      "reporting",
    ]);

    expect(highlightedText(segments)).toBe(
      "dashboard|spreadsheet reporting"
    );
  });

  it("is case-insensitive", () => {
    const segments = highlightSignals("Need CRM implementation", ["crm"]);
    expect(highlightedText(segments)).toBe("CRM");
  });

  it("returns plain text when no signals match", () => {
    const segments = highlightSignals("Hello world", ["analytics"]);
    expect(segments).toEqual([{ text: "Hello world", highlighted: false }]);
  });

  it("returns plain text for empty signals", () => {
    const segments = highlightSignals("Hello world", []);
    expect(segments).toEqual([{ text: "Hello world", highlighted: false }]);
  });
});
