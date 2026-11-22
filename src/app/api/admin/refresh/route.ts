import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAdminFromRequest } from "@/lib/auth";
import { collectRefreshListings } from "@/lib/refresh";

/**
 * Admin-triggered refresh: collects a small batch of fresh ads from the
 * source sites and hands them to the normal ingest endpoint. The scheduled
 * GitHub pipeline does the full 150-ad sweep every 12 hours; this is the
 * on-demand button in the admin console.
 */
export async function POST(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { env } = await getCloudflareContext({ async: true });
  if (!env.ADMIN_INGEST_KEY) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const listings = await collectRefreshListings(24);
  if (listings.length === 0) {
    return NextResponse.json({ ok: true, collected: 0, message: "no_new_ads" });
  }

  const ingestUrl = new URL("/api/admin/ingest", request.url).toString();
  const res = await fetch(ingestUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-admin-key": env.ADMIN_INGEST_KEY,
    },
    body: JSON.stringify({ listings }),
  });
  const result = (await res.json()) as Record<string, unknown>;
  return NextResponse.json({ ok: res.ok, collected: listings.length, result });
}
