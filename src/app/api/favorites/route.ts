import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDB } from "@/lib/db";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

async function getUserId(): Promise<number | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

// Returns the favorite listing ids of the current user.
export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ ids: [] });
  }
  const db = await getDB();
  if (!db) {
    return NextResponse.json({ ids: [] });
  }
  const { results } = await db
    .prepare("SELECT listing_id FROM favorites WHERE user_id = ?")
    .bind(userId)
    .all<{ listing_id: number }>();
  return NextResponse.json({ ids: results.map((r) => r.listing_id) });
}

// Toggles a favorite: POST { listing_id }
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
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

  // The listing must exist and be active
  const listing = await db
    .prepare("SELECT id FROM listings WHERE id = ? AND status = 'active'")
    .bind(listingId)
    .first<{ id: number }>();
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const existing = await db
    .prepare("SELECT id FROM favorites WHERE user_id = ? AND listing_id = ?")
    .bind(userId, listingId)
    .first<{ id: number }>();

  let favorited: boolean;
  if (existing) {
    await db
      .prepare("DELETE FROM favorites WHERE user_id = ? AND listing_id = ?")
      .bind(userId, listingId)
      .run();
    favorited = false;
  } else {
    await db
      .prepare(
        "INSERT INTO favorites (user_id, listing_id) VALUES (?, ?) ON CONFLICT(user_id, listing_id) DO NOTHING"
      )
      .bind(userId, listingId)
      .run();
    favorited = true;
  }

  return NextResponse.json({ ok: true, favorited });
}
