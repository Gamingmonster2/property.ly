import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/auth";

// Admin-only listing management. Authorized by the signed admin session cookie
// (the x-admin-key path is reserved for the scraper / cleanup automation).

const EDITABLE_FIELDS = [
  "title_ar", "title_en", "description_ar", "description_en",
  "purpose", "property_type", "type_ar", "type_en",
  "price", "currency", "usd_price", "area_sqm", "bedrooms", "bathrooms",
  "city_key", "city_ar", "city_en", "neighborhood_ar", "neighborhood_en",
  "country_ar", "country_en", "phone", "source_url", "scraped_at", "status",
] as const;

const NUMERIC_FIELDS = new Set([
  "price", "usd_price", "area_sqm", "bedrooms", "bathrooms",
]);

function cleanValue(field: string, value: unknown): string | number | null {
  if (value === null || value === "" || value === undefined) return null;
  if (NUMERIC_FIELDS.has(field)) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  const s = String(value).trim();
  if (field === "purpose" && s !== "sale" && s !== "rent") return null;
  if (field === "status" && !["active", "pending", "removed"].includes(s)) return null;
  const max = field.startsWith("description") ? 5000 : field === "source_url" ? 800 : 300;
  return s.slice(0, max);
}

async function guard(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = await getDB();
  if (!db) {
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }
  return { db, admin };
}

// GET /api/admin/listings?q=&source=&status=&page=&limit=
export async function GET(request: Request) {
  const g = await guard(request);
  if (g instanceof NextResponse) return g;
  const { db } = g;

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const source = (url.searchParams.get("source") ?? "").trim().slice(0, 30);
  const status = (url.searchParams.get("status") ?? "").trim().slice(0, 30);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 20) || 20));
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    where.push("(l.title_ar LIKE ? OR l.title_en LIKE ? OR l.city_ar LIKE ? OR l.external_id LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (source) { where.push("l.source = ?"); params.push(source); }
  if (status) { where.push("l.status = ?"); params.push(status); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const count = await db
    .prepare(`SELECT COUNT(*) AS c FROM listings l ${clause}`)
    .bind(...params)
    .first<{ c: number }>();

  const { results } = await db
    .prepare(
      `SELECT l.*, (SELECT COUNT(*) FROM images i WHERE i.listing_id = l.id) AS image_count
       FROM listings l ${clause}
       ORDER BY l.id DESC LIMIT ? OFFSET ?`
    )
    .bind(...params, limit, offset)
    .all();

  return NextResponse.json({
    listings: results,
    total: count?.c ?? 0,
    page,
    limit,
  });
}

// PATCH /api/admin/listings  { id, ...editableFields }
export async function PATCH(request: Request) {
  const g = await guard(request);
  if (g instanceof NextResponse) return g;
  const { db } = g;

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  const fields: string[] = [];
  const values: (string | number | null)[] = [];
  for (const field of EDITABLE_FIELDS) {
    if (!(field in body)) continue;
    if (field === "purpose" || field === "status") {
      const v = cleanValue(field, body[field]);
      if (v === null) continue; // ignore invalid enum values
    }
    fields.push(`${field} = ?`);
    values.push(cleanValue(field, body[field]));
  }
  if (fields.length === 0) {
    return NextResponse.json({ error: "no_fields" }, { status: 400 });
  }

  const result = await db
    .prepare(`UPDATE listings SET ${fields.join(", ")} WHERE id = ?`)
    .bind(...values, id)
    .run();
  if (!result.meta?.changes) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id });
}

// DELETE /api/admin/listings  { id }  or { ids: number[] }
export async function DELETE(request: Request) {
  const g = await guard(request);
  if (g instanceof NextResponse) return g;
  const { db } = g;

  let body: { id?: number; ids?: number[] };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const ids = (Array.isArray(body.ids) ? body.ids : [body.id])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 100);
  if (ids.length === 0) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  let deleted = 0;
  for (let i = 0; i < ids.length; i += 25) {
    const chunk = ids.slice(i, i + 25);
    const ph = chunk.map(() => "?").join(",");
    // Explicit image cleanup — D1 FK cascades are not guaranteed on every version.
    await db.prepare(`DELETE FROM images WHERE listing_id IN (${ph})`).bind(...chunk).run();
    await db.prepare(`DELETE FROM favorites WHERE listing_id IN (${ph})`).bind(...chunk).run();
    await db.prepare(`DELETE FROM view_history WHERE listing_id IN (${ph})`).bind(...chunk).run();
    const res = await db.prepare(`DELETE FROM listings WHERE id IN (${ph})`).bind(...chunk).run();
    deleted += res.meta?.changes ?? 0;
  }
  return NextResponse.json({ ok: true, deleted });
}
