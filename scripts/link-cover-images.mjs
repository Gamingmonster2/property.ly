// Link one cover image per listing straight from the original ad (og:image).
//
// Nothing is downloaded or stored: the CDN URL is written to images.url and the
// site renders it as-is. That keeps the repo and D1 small, at the cost of the
// image disappearing when the source ad is removed.
//
// Usage:
//   node scripts/link-cover-images.mjs <listingId> [<listingId> ...]
//
// For every listing without an image it fetches the source page, extracts
// og:image and inserts a row into images (position 0, url = CDN link).

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WRANGLER = join(__dirname, "..", "node_modules", "wrangler", "bin", "wrangler.js");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const DB = process.env.D1_DB ?? "property-ly-db";

function sql(command) {
  // Run wrangler through node so SQL strings are passed as a single argument
  // (no shell quoting on Windows).
  const out = execFileSync(
    process.execPath,
    [WRANGLER, "d1", "execute", DB, "--remote", "--json", "--command", command],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }
  );
  return JSON.parse(out)[0].results;
}

function quote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function coverFor(sourceUrl) {
  const res = await fetch(sourceUrl, {
    headers: { "user-agent": UA, "accept-language": "ar,en;q=0.9" },
  });
  if (!res.ok) throw new Error(`ad page ${res.status}`);
  const html = await res.text();
  const match =
    html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) ??
    html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
  const og = match?.[1].replace(/&amp;/g, "&");

  // Some ads fall back to the OpenSooq logo as og:image — prefer a real photo.
  if (og && !/osLogo/i.test(og)) return og;

  const gallery = [
    ...html.matchAll(/https:\/\/opensooq-imagesv2\.os-cdn\.com\/previews\/\d+x0\/[^"'\\\s]+/g),
  ]
    .map((m) => m[0])
    .filter((url) => !/osLogo/i.test(url));
  if (gallery.length > 0) {
    return gallery[0].replace(/\/previews\/\d+x0\//, "/previews/1024x0/");
  }
  throw new Error("no cover image");
}

async function main() {
  // `--latest N` picks the newest N listings that still have no image.
  let ids;
  if (process.argv[2] === "--latest") {
    const limit = Math.max(1, Number(process.argv[3] ?? 10) || 10);
    ids = sql(
      `SELECT l.id FROM listings l
       WHERE NOT EXISTS (SELECT 1 FROM images i WHERE i.listing_id = l.id)
       ORDER BY l.created_at DESC, l.id DESC LIMIT ${limit}`
    ).map((r) => r.id);
  } else {
    ids = process.argv.slice(2).map(Number).filter(Number.isInteger);
  }

  if (ids.length === 0) {
    console.error("usage: node scripts/link-cover-images.mjs <listingId> [...] | --latest [N]");
    process.exit(1);
  }

  const rows = sql(
    `SELECT l.id, l.source_url,
            (SELECT COUNT(*) FROM images i WHERE i.listing_id = l.id) AS images
     FROM listings l WHERE l.id IN (${ids.join(",")})`
  );

  let linked = 0;
  for (const row of rows) {
    if (row.images > 0) {
      console.log(`id=${row.id} already has an image, skipped`);
      continue;
    }
    try {
      const url = await coverFor(row.source_url);
      sql(
        `INSERT INTO images (listing_id, position, url, content_type, data)
         VALUES (${row.id}, 0, ${quote(url)}, NULL, NULL)`
      );
      linked += 1;
      console.log(`id=${row.id} -> ${url}`);
    } catch (e) {
      console.error(`id=${row.id} failed: ${e.message}`);
    }
  }
  console.log(`linked ${linked}/${rows.length}`);
}

main();
