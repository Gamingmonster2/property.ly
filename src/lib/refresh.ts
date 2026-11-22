// On-demand refresh used by the admin console. Fetches a small set of source
// pages, parses the newest ads and returns them in the ingest payload shape.
// Kept deliberately small so it completes inside a single Worker request.

export interface RefreshTarget {
  host: string;
  countryAr: string;
  countryEn: string;
  currency: string;
  slug: string;
  purpose: "sale" | "rent";
}

export const REFRESH_TARGETS: RefreshTarget[] = [
  {
    host: "ly", countryAr: "ليبيا", countryEn: "Libya", currency: "LYD",
    slug: "%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA/%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA-%D9%84%D9%84%D8%A8%D9%8A%D8%B9",
    purpose: "sale",
  },
  {
    host: "ly", countryAr: "ليبيا", countryEn: "Libya", currency: "LYD",
    slug: "%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA/%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA-%D9%84%D9%84%D8%A5%D9%8A%D8%AC%D8%A7%D8%B1",
    purpose: "rent",
  },
  {
    host: "eg", countryAr: "مصر", countryEn: "Egypt", currency: "EGP",
    slug: "%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA/%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA-%D9%84%D9%84%D8%A8%D9%8A%D8%B9",
    purpose: "sale",
  },
  {
    host: "ae", countryAr: "الإمارات", countryEn: "UAE", currency: "AED",
    slug: "%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA/%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA-%D9%84%D9%84%D8%A8%D9%8A%D8%B9",
    purpose: "sale",
  },
];

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const CATS: Record<string, [string, string, string]> = {
  LandsForSale: ["land", "أرض", "Land"], LandsForRent: ["land", "أرض", "Land"],
  ApartmentsForSale: ["apartment", "شقة", "Apartment"], ApartmentsForRent: ["apartment", "شقة", "Apartment"],
  FlatsForSale: ["apartment", "شقة", "Apartment"], FlatsForRent: ["apartment", "شقة", "Apartment"],
  VillasForSale: ["villa", "فيلا", "Villa"], VillasForRent: ["villa", "فيلا", "Villa"],
  HousesForSale: ["villa", "منزل", "House"], HousesForRent: ["villa", "منزل", "House"],
  OfficesForSale: ["office", "مكتب", "Office"], OfficesForRent: ["office", "مكتب", "Office"],
  ShopsForSale: ["shop", "محل تجاري", "Retail"], ShopsForRent: ["shop", "محل تجاري", "Retail"],
  BuildingsForSale: ["building", "عمارة", "Building"], BuildingsForRent: ["building", "عمارة", "Building"],
  FarmsForSale: ["farm", "مزرعة", "Farm"], FarmsForRent: ["farm", "مزرعة", "Farm"],
  ChaletsForSale: ["chalet", "شاليه", "Chalet"], ChaletsForRent: ["chalet", "شاليه", "Chalet"],
  CommercialForSale: ["shop", "عقار تجاري", "Commercial"], CommercialForRent: ["shop", "عقار تجاري", "Commercial"],
};

const CITIES: Record<string, [string, string, string]> = {
  Tripoli: ["tripoli", "طرابلس", "Tripoli"], Benghazi: ["benghazi", "بنغازي", "Benghazi"],
  Misrata: ["misrata", "مصراتة", "Misrata"], Sabha: ["sabha", "سبها", "Sabha"],
  Cairo: ["cairo", "القاهرة", "Cairo"], Giza: ["giza", "الجيزة", "Giza"],
  Alexandria: ["alexandria", "الإسكندرية", "Alexandria"],
  Dubai: ["dubai", "دبي", "Dubai"], "Abu Dhabi": ["abu-dhabi", "أبوظبي", "Abu Dhabi"],
  Sharjah: ["sharjah", "الشارقة", "Sharjah"],
  Tunis: ["tunis", "تونس", "Tunis"], Casablanca: ["casablanca", "الدار البيضاء", "Casablanca"],
  Riyadh: ["riyadh", "الرياض", "Riyadh"], Jeddah: ["jeddah", "جدة", "Jeddah"],
};

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
const strip = (s: string) => decode(s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();

function price(text: string): number | null {
  const t = digits(text).replace(/[^\d.,]/g, "");
  const n = Number(t.includes(",") && !t.includes(".") ? t.replace(/,/g, "") : t.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function fetchPage(url: string, retry = 0): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "ar", accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
    });
    if (!res.ok) return "";
    const html = await res.text();
    if (!html.includes("data-id1=") && retry < 3) {
      await new Promise((r) => setTimeout(r, 700));
      return fetchPage(url, retry + 1);
    }
    return html;
  } catch {
    return "";
  }
}

export async function collectRefreshListings(max = 24) {
  const results: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  for (const target of REFRESH_TARGETS) {
    const url = `https://${target.host}.opensooq.com/ar/${target.slug}?page=1`;
    const html = await fetchPage(url);
    const marker = '<a class="postListItemData';
    let idx = 0;
    while (results.length < max) {
      const start = html.indexOf(marker, idx);
      if (start === -1) break;
      const next = html.indexOf(marker, start + 10);
      const chunk = html.slice(start, next === -1 ? html.length : next);
      idx = start + 10;

      const attr = (name: string) => chunk.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? null;
      const externalId = attr("data-id1");
      if (!externalId || seen.has(externalId)) continue;
      let imageUrl = "";
      let imageAlt = "";
      for (const m of chunk.matchAll(/<img\s+([^>]*?)\/?>/gi)) {
        const src = m[1].match(/src="([^"]+)"/)?.[1];
        if (!src || !/opensooq-images/i.test(src)) continue;
        imageUrl = src;
        imageAlt = decode(m[1].match(/alt="([^"]*)"/)?.[1] ?? "");
        break;
      }
      const h2 = strip(chunk.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? "");
      const title = h2 || imageAlt;
      const priceText = strip(chunk.match(/text-\[#c62828\][^"]*">([\s\S]*?)<\/span>/)?.[1] ?? "");
      const amount = price(priceText);
      if (!amount || title.length < 5 || /[?؟]{3,}/.test(title) || !imageUrl) continue;

      seen.add(externalId);
      const [propType, typeAr, typeEn] = CATS[attr("data-cat2-code") ?? ""] ?? ["other", "عقار", "Property"];
      const cityRaw = attr("data-city") ?? "";
      const [cityKey, cityAr, cityEn] = CITIES[cityRaw] ?? [
        cityRaw.toLowerCase().replace(/[^a-z]+/g, "-"), cityRaw, cityRaw,
      ];
      const areaNum = Number(price(strip(chunk.match(/alt="([^"]*مساحة[^"]*)"/)?.[1] ?? "")));

      results.push({
        external_id: externalId,
        source_name: "OpenSooq — السوق المفتوح",
        source_url: `https://${target.host}.opensooq.com/ar/search/${externalId}`,
        purpose: target.purpose,
        property_type: propType,
        type_ar: typeAr,
        type_en: typeEn,
        title_ar: title.slice(0, 300),
        title_en: `${typeEn}${cityEn ? ` · ${cityEn}` : ""}`,
        description_ar: `${typeAr} في ${cityAr || target.countryAr} — ${title}`,
        price: amount,
        currency: target.currency,
        area_sqm: Number.isFinite(areaNum) && areaNum >= 5 && areaNum <= 100000 ? areaNum : null,
        city_key: cityKey || "unknown",
        city_ar: cityAr || target.countryAr,
        city_en: cityEn || target.countryEn,
        neighborhood_en: attr("data-nhood") ?? null,
        country_ar: target.countryAr,
        country_en: target.countryEn,
        scraped_at: "جديد (OpenSooq)",
        image_urls: [imageUrl],
      });
    }
  }
  return results;
}
