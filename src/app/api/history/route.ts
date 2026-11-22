import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDB } from "@/lib/db";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

async function getUserId(): Promise<number | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

// Records a view: POST { listing_id } — upserts the last-viewed timestamp.
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, anonymous: true });
  }
  const db = await getDB();
  if (!db) {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }

  let body: { listing_id?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const listingId = Number(body.listing_id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return NextResponse.json({ error: "invalid_listing" }, { status: 400 });
  }

  await db
    .prepare(
      `INSERT INTO view_history (user_id, listing_id, viewed_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(user_id, listing_id)
       DO UPDATE SET viewed_at = datetime('now')`
    )
    .bind(userId, listingId)
    .run();

  return NextResponse.json({ ok: true });
}
