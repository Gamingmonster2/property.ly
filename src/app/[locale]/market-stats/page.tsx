import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/market-stats">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/market-stats",
    title: isAr ? "مؤشرات السوق العقاري" : "Real estate market stats",
    description: isAr
      ? "مؤشرات أسعار العقارات من مصادر حكومية مفتوحة في ليبيا والمنطقة والعالم."
      : "Property price indicators from open government sources across Libya, the region and the world.",
  });
}

export default async function MarketStatsPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("nav.marketStats")}
      description={t("placeholder.marketDesc")}
    />
  );
}
