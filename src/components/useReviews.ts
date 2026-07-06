"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReviewMap, ReviewRecord } from "@/lib/reviews";

export function useReviews() {
  const [reviews, setReviews] = useState<ReviewMap>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/reviews");
        if (response.ok) {
          const data = await response.json();
          setReviews(data);
        }
      } catch {
        // Keep empty map on failure
      } finally {
        setHydrated(true);
      }
    }
    load();
  }, []);

  const getReview = useCallback(
    (enquiryId: string): ReviewRecord | undefined => reviews[enquiryId],
    [reviews]
  );

  const upsertReview = useCallback(async (record: ReviewRecord) => {
    setReviews((prev) => ({ ...prev, [record.enquiryId]: record }));

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });

      if (!response.ok) {
        throw new Error("Failed to save review");
      }

      const saved = await response.json();
      setReviews((prev) => ({ ...prev, [saved.enquiryId]: saved }));
    } catch {
      // Optimistic update remains; could add error toast in production
    }
  }, []);

  return { reviews, hydrated, getReview, upsertReview };
}
