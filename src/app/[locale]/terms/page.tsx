import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/terms">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/terms",
    title: isAr ? "الشروط والأحكام" : "Terms & conditions",
    description: isAr
      ? "شروط وأحكام استخدام منصة Property.ly."
      : "The terms and conditions for using Property.ly.",
    noindex: true,
  });
}

export default async function TermsPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("footer.terms")}
      description={t("placeholder.legalDesc")}
    />
  );
}
