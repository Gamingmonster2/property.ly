// Stage 3 of the refresh pipeline — the "publisher".
// Sends reviewed listings to the platform's ingest endpoint.
//
// Usage: node scripts/publish-listings.mjs <clean.json>

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const [, , input] = process.argv;
if (!input) {
  console.error("Usage: node scripts/publish-listings.mjs <clean.json>");
  process.exit(1);
}

const INGEST_URL = process.env.INGEST_URL ?? "https://property.ly/api/admin/ingest";
let key = process.env.ADMIN_INGEST_KEY;
if (!key) {
  try {
    const vars = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", ".dev.vars"), "utf8");
    key = vars.match(/^ADMIN_INGEST_KEY=(.+)$/m)?.[1]?.trim();
  } catch { /* ignore */ }
}
if (!key) {
  console.error("ADMIN_INGEST_KEY not found (env or .dev.vars)");
  process.exit(1);
}

const listings = JSON.parse(readFileSync(input, "utf8"));
if (!Array.isArray(listings) || listings.length === 0) {
  console.log("Nothing to publish.");
  process.exit(0);
}

const res = await fetch(INGEST_URL, {
  method: "POST",
  headers: { "content-type": "application/json", "x-admin-key": key },
  body: JSON.stringify({ listings: listings.slice(0, 200) }),
});
const result = await res.json();
console.log(`Publish: ${listings.length} sent →`, JSON.stringify(result));
if (!res.ok) process.exit(1);
