// Stage 2 of the refresh pipeline — the "reviewer".
// Takes raw scraped listings, drops low-quality ads and normalizes the rest.
// Deterministic rules (no AI, no cost, no hallucination) make it reliable.
//
// Usage: node scripts/review-listings.mjs <raw.json> <clean.json>

import { readFileSync, writeFileSync } from "node:fs";

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error("Usage: node scripts/review-listings.mjs <raw.json> <clean.json>");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(input, "utf8"));
if (!Array.isArray(raw)) throw new Error("Input must be a JSON array");

const clean = (s, max = 300) =>
  String(s ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

function goodTitle(title) {
  const t = clean(title);
  if (t.length < 5) return false;
  // Reject corrupted / placeholder titles such as "?????" or "..." or all digits.
  const letters = (t.match(/[\p{L}]/gu) ?? []).length;
  if (letters < 3) return false;
  if (/[?؟]{3,}/.test(t)) return false;
  return true;
}

const rejected = {};
const reject = (reason) => { rejected[reason] = (rejected[reason] ?? 0) + 1; };
const seen = new Set();
const result = [];

for (const item of raw) {
  const externalId = clean(item.external_id, 64);
  if (!externalId || seen.has(externalId)) { reject("duplicate_or_missing_id"); continue; }

  const titleAr = clean(item.title_ar);
  if (!goodTitle(titleAr)) { reject("bad_title"); continue; }

  const price = Number(item.price);
  if (!Number.isFinite(price) || price <= 0) { reject("no_price"); continue; }

  const images = (Array.isArray(item.image_urls) ? item.image_urls : [])
    .filter((u) => typeof u === "string" && /^https:\/\//.test(u))
    .slice(0, 3);
  if (images.length === 0) { reject("no_image"); continue; }

  // Sane numeric ranges — corrupted area values (e.g. 999999999) are dropped.
  const area = Number(item.area_sqm);
  const areaSqm = Number.isFinite(area) && area >= 5 && area <= 100000 ? area : null;
  const beds = Number(item.bedrooms);
  const bedrooms = Number.isInteger(beds) && beds >= 1 && beds <= 20 ? beds : null;
  const baths = Number(item.bathrooms);
  const bathrooms = Number.isInteger(baths) && baths >= 1 && baths <= 20 ? baths : null;

  const cityAr = clean(item.city_ar, 80);
  const cityEn = clean(item.city_en, 80);
  const typeAr = clean(item.type_ar, 60) || "عقار";
  const typeEn = clean(item.type_en, 60) || "Property";

  // Build a short Arabic description from structured facts when the source has none.
  let descriptionAr = clean(item.description_ar, 2000);
  if (descriptionAr.length < 10) {
    const parts = [`${typeAr} في ${cityAr || "ليبيا"}`];
    if (areaSqm) parts.push(`المساحة ${areaSqm} م²`);
    if (bedrooms) parts.push(`${bedrooms} غرف`);
    if (bathrooms) parts.push(`${bathrooms} حمام`);
    parts.push("للتواصل والمزيد من التفاصيل تصفح الإعلان الأصلي في السوق المفتوح.");
    descriptionAr = parts.join(" · ");
  }

  seen.add(externalId);
  result.push({
    ...item,
    external_id: externalId,
    title_ar: titleAr,
    title_en: clean(item.title_en) || `${typeEn}${cityEn ? ` · ${cityEn}` : ""}`,
    description_ar: descriptionAr,
    price,
    area_sqm: areaSqm,
    bedrooms,
    bathrooms,
    city_ar: cityAr,
    city_en: cityEn,
    image_urls: images,
    scraped_at: clean(item.scraped_at, 80) || "حديث",
  });
}

writeFileSync(output, JSON.stringify(result, null, 2), "utf8");
console.log(`Review: ${raw.length} raw → ${result.length} approved`);
console.log("Rejected:", rejected);
