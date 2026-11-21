import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { HeroSection } from "@/components/home/hero-section";
import { StatsSection } from "@/components/home/stats-section";
import { CitiesSection } from "@/components/home/cities-section";
import { FeaturedProperties } from "@/components/home/featured-properties";
import { AddListingCta } from "@/components/home/add-listing-cta";
import { MarketStatsSection } from "@/components/home/market-stats-section";
import { CurrencySection } from "@/components/home/currency-section";
import { PartnersMarquee } from "@/components/home/partners-marquee";
import { getListings } from "@/lib/listings";
import { seedCards } from "@/lib/seed";
import { SITE, buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/",
    title: isAr
      ? "بروبرتي.لاي | بوابتك العقارية في ليبيا والشرق الأوسط"
      : "Property.ly | Your Property Gateway in Libya & the Middle East",
    description: isAr
      ? "تصفح آلاف العقارات للبيع والإيجار في ليبيا ومصر والإمارات وتونس والمغرب — أضف إعلانك مجاناً خلال دقائق."
      : "Browse thousands of properties for sale and rent across Libya, Egypt, UAE, Tunisia and Morocco — list yours for free in minutes.",
    image: SITE.defaultImage,
    keywords: isAr
      ? ["عقارات", "ليبيا", "شقق", "فلل", "بيع", "إيجار", "طرابلس", "بنغازي"]
      : ["real estate", "Libya", "apartments", "villas", "for sale", "for rent", "Tripoli", "Benghazi"],
  });
}

export default async function HomePage() {
  const locale = await getLocale();
  const isAr = locale === "ar";

  // Live listings from D1; fall back to seed data while the DB is empty
  // (e.g. local dev without bindings).
  const live = await getListings({ limit: 6 });
  const items = live.length > 0 ? live : seedCards;

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: isAr ? SITE.nameAr : SITE.name,
    url: `${SITE.url}/${locale}`,
    inLanguage: locale,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE.url}/${locale}/properties?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <HeroSection />
      <StatsSection />
      <CitiesSection />
      <FeaturedProperties items={items} />
      <AddListingCta />
      <MarketStatsSection />
      <CurrencySection />
      <PartnersMarquee />
    </>
  );
}
