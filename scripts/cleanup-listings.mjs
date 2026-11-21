// Property.ly daily cleanup — removes listings that are no longer valid:
//  1. Scraped ads older than MAX_AGE_DAYS (likely sold/rented by now)
//  2. Scraped ads whose source page on OpenSooq no longer exists
// User-posted listings (source='user') are never touched.
//
// Usage:  node scripts/cleanup-listings.mjs [--dry]

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes("--dry");
const MAX_AGE_DAYS = Number(process.env.MAX_AGE_DAYS ?? 30);

const INGEST_URL =
  process.env.INGEST_URL ?? "https://property.ly/api/admin/ingest";

let KEY = process.env.ADMIN_INGEST_KEY;
if (!KEY) {
  try {
    const vars = readFileSync(join(__dirname, "..", ".dev.vars"), "utf8");
    const m = vars.match(/^ADMIN_INGEST_KEY=(.+)$/m);
    if (m) KEY = m[1].trim();
  } catch {
    /* ignore */
  }
}
if (!KEY) {
  console.error("ADMIN_INGEST_KEY not found (env or .dev.vars)");
  process.exit(1);
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ageDays(createdAt) {
  // D1 datetime('now') → "YYYY-MM-DD HH:MM:SS" (UTC)
  const iso = createdAt.includes("T")
    ? createdAt
    : createdAt.replace(" ", "T") + "Z";
  const ms = Date.now() - Date.parse(iso);
  return Number.isFinite(ms) ? ms / 86_400_000 : 0;
}

async function main() {
  // 1) Fetch all active scraped listings
  const metaRes = await fetch(INGEST_URL, { headers: { "x-admin-key": KEY } });
  if (!metaRes.ok) {
    console.error("meta fetch failed:", metaRes.status);
    process.exit(1);
  }
  const { listings } = await metaRes.json();
  const scraped = (listings ?? []).filter(
    (l) => l.source === "opensooq" && l.external_id
  );
  console.log(`Active scraped listings: ${scraped.length}`);

  const stale = [];
  const gone = [];
  const alive = [];
  let blocked = false;
  let checked = 0;

  for (const row of scraped) {
    const days = ageDays(row.created_at);

    // Age-based expiry: older than a month is presumed sold/rented
    if (days > MAX_AGE_DAYS) {
      stale.push(row.external_id);
      continue;
    }

    // Existence check against the source site
    if (blocked || !row.source_url) continue;
    try {
      const res = await fetch(row.source_url, {
        headers: {
          "user-agent": UA,
          "accept-language": "ar",
          accept: "text/html,application/xhtml+xml",
        },
        redirect: "follow",
      });
      if (res.status === 403 || res.status === 429 || res.status === 410) {
        console.log("  throttled — skipping existence checks this run");
        blocked = true;
        continue;
      }
      if (res.status === 404) {
        gone.push(row.external_id);
        continue;
      }
      const text = await res.text();
      // Strip scripts/styles — the "not found" string is embedded in the
      // page's JS templates even on valid pages.
      const bodyOnly = text
        .replace(/<script[\s\S]*?<\/script>/g, "")
        .replace(/<style[\s\S]*?<\/style>/g, "");
      const title = text.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
      const looksGone =
        bodyOnly.includes("الصفحة غير موجودة") ||
        bodyOnly.includes("هذا الإعلان غير موجود") ||
        bodyOnly.includes("لم يتم العثور على الإعلان") ||
        /^\s*404\s*[-–—]?/i.test(title) ||
        title.trim() === "";
      if (looksGone) {
        gone.push(row.external_id);
      } else {
        alive.push(row.external_id);
      }
      checked++;
    } catch {
      // network hiccup — leave for next run
    }
    await sleep(650);
  }

  const sourceBased = [...new Set(gone)];
  const suspicionRatio = checked > 0 ? sourceBased.length / checked : 0;
  if (suspicionRatio > 0.7 && sourceBased.length >= 20) {
    console.warn(
      `⚠️ ${sourceBased.length}/${checked} pages look removed (${Math.round(
        suspicionRatio * 100
      )}%) — suspicious, skipping source-based deletions this run.`
    );
    sourceBased.length = 0;
  }
  const finalToDelete = [...new Set([...stale, ...sourceBased])];

  console.log(
    `Result — alive: ${alive.length}, stale(>${MAX_AGE_DAYS}d): ${stale.length}, removed from source: ${sourceBased.length}`
  );

  if (finalToDelete.length === 0) {
    console.log("Nothing to delete.");
    return;
  }

  if (DRY) {
    console.log("DRY run — would delete:", finalToDelete.slice(0, 20), "...");
    return;
  }

  // 2) Delete via admin API (chunks of 50)
  let totalDeleted = 0;
  for (let i = 0; i < finalToDelete.length; i += 50) {
    const chunk = finalToDelete.slice(i, i + 50);
    const res = await fetch(INGEST_URL, {
      method: "DELETE",
      headers: { "content-type": "application/json", "x-admin-key": KEY },
      body: JSON.stringify({ external_ids: chunk }),
    });
    const result = await res.json();
    totalDeleted += result.deleted ?? 0;
  }
  console.log(`Deleted ${totalDeleted} listings.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
