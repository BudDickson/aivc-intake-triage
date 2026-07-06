import { describe, expect, it } from "vitest";
import { parseReviewsJson, serializeReviews } from "../reviews";
import type { ReviewRecord } from "../reviews";

const SAMPLE_ENQUIRY_ID = "00000000-0000-4000-8000-000000000001";
const SAMPLE_ENQUIRY_ID_2 = "00000000-0000-4000-8000-000000000002";

describe("reviews persistence helpers", () => {
  it("round-trips review records through JSON", () => {
    const record: ReviewRecord = {
      enquiryId: SAMPLE_ENQUIRY_ID,
      serviceLine: "data_ai",
      complexity: "simple",
      approved: true,
      approvedAt: "2026-01-15T12:00:00Z",
    };

    const map = { [SAMPLE_ENQUIRY_ID]: record };
    const restored = parseReviewsJson(serializeReviews(map));

    expect(restored).toEqual(map);
  });

  it("filters invalid records on parse", () => {
    const restored = parseReviewsJson(
      JSON.stringify({
        [SAMPLE_ENQUIRY_ID]: {
          enquiryId: SAMPLE_ENQUIRY_ID,
          serviceLine: "invalid",
          complexity: "simple",
          approved: true,
          approvedAt: "x",
        },
        [SAMPLE_ENQUIRY_ID_2]: {
          enquiryId: SAMPLE_ENQUIRY_ID_2,
          serviceLine: "data_ai",
          complexity: "moderate",
          approved: true,
          approvedAt: "2026-01-15T12:00:00Z",
        },
      })
    );

    expect(restored[SAMPLE_ENQUIRY_ID]).toBeUndefined();
    expect(restored[SAMPLE_ENQUIRY_ID_2]?.serviceLine).toBe("data_ai");
  });
});
