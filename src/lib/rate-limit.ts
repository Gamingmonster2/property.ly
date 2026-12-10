import { getDB } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

/** Cloudflare always sets CF-Connecting-IP; fall back for local dev. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/**
 * Fixed-window counter persisted in D1 (`rate_limits` table).
 *
 * Fails open: if the database is unreachable the request is allowed, so a
 * D1 hiccup never takes the whole site down.
 */
export async function consumeRateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const db = await getDB();
  if (!db) return { allowed: true, remaining: limit, retryAfter: windowSeconds };

  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  const key = `${bucket}:${clientIp(request)}`;

  try {
    const row = await db
      .prepare(
        `INSERT INTO rate_limits (key, window_start, count)
         VALUES (?, ?, 1)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start = excluded.window_start
                        THEN rate_limits.count + 1 ELSE 1 END,
           window_start = excluded.window_start
         RETURNING count, window_start`
      )
      .bind(key, windowStart)
      .first<{ count: number; window_start: number }>();

    const count = row?.count ?? 1;
    const startedAt = row?.window_start ?? windowStart;
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfter: Math.max(1, windowSeconds - (now - startedAt)),
    };
  } catch {
    return { allowed: true, remaining: limit, retryAfter: windowSeconds };
  }
}

export function rateLimitResponse(result: RateLimitResult): Response {
  return Response.json(
    { error: "rate_limited", retryAfter: result.retryAfter },
    { status: 429, headers: { "retry-after": String(result.retryAfter) } }
  );
}
