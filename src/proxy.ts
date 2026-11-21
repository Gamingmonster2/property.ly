import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Brand network: each companion domain is a smart gateway to its themed
// section of the main platform (301 → consolidates link equity and gives
// every domain a functional purpose beyond type-in traffic).
const DOMAIN_TARGETS: Record<string, string> = {
  "explore.ly": "/properties", // استكشف العقارات
  "market.com.ly": "/market-stats", // مؤشرات السوق
  "order.com.ly": "/add-listing", // اطلب نشر إعلانك
  "hotel.com.ly": "/", // بوابة الضيافة (قسم قادم)
};

const intlMiddleware = createMiddleware(routing);

function bareHost(host: string): string {
  return host
    .toLowerCase()
    .replace(/^www\./, "")
    .split(":")[0];
}

export default function proxy(request: NextRequest) {
  const host = bareHost(request.headers.get("host") ?? "");
  const target = DOMAIN_TARGETS[host];

  // Companion domain → 301 to its themed section on the canonical domain
  if (target && host !== "property.ly") {
    const acceptLanguage = request.headers.get("accept-language") ?? "";
    const locale = acceptLanguage.toLowerCase().startsWith("ar") ? "ar" : "en";
    const url = new URL(`/${locale}${target}`, "https://property.ly");
    return NextResponse.redirect(url, 301);
  }

  return intlMiddleware(request);
}

export const config = {
  // Skip internal paths and static assets
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
