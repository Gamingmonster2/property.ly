import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/currency">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/currency",
    title: isAr ? "أسعار الصرف" : "Exchange rates",
    description: isAr
      ? "أسعار صرف العملات لتقييم العقارات — دينار ليبي، دولار، يورو وأكثر."
      : "Currency exchange rates for property prices — Libyan dinar, USD, EUR and more.",
  });
}

export default async function CurrencyPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("nav.currency")}
      description={t("placeholder.currencyDesc")}
    />
  );
}
