"use client";

import { useEffect } from "react";

/**
 * Records a view of this listing for the signed-in user
 * (anonymous visitors are ignored server-side).
 */
export function TrackView({ listingId }: { listingId: number }) {
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      fetch("/api/history", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listing_id: listingId }),
      }).catch(() => {
        /* fire-and-forget */
      });
    }, 2000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [listingId]);

  return null;
}
