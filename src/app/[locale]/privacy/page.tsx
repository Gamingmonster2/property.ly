import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/privacy",
    title: isAr ? "سياسة الخصوصية" : "Privacy policy",
    description: isAr
      ? "سياسة خصوصية منصة Property.ly."
      : "The Property.ly platform privacy policy.",
    noindex: true,
  });
}

export default async function PrivacyPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("footer.privacy")}
      description={t("placeholder.legalDesc")}
    />
  );
}
