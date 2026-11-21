import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/contact",
    title: isAr ? "اتصل بنا" : "Contact",
    description: isAr
      ? "تواصل مع فريق Property.ly لأي استفسار أو مساعدة."
      : "Get in touch with the Property.ly team for any question or help.",
  });
}

export default async function ContactPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("footer.contact")}
      description={t("placeholder.contactDesc")}
    />
  );
}
