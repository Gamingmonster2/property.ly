import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/placeholder-page";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/about",
    title: isAr ? "من نحن" : "About us",
    description: isAr
      ? "تعرف على Property.ly — منصة عقارية ثنائية اللغة تبدأ من ليبيا وتمتد عبر الشرق الأوسط."
      : "Learn about Property.ly — a bilingual property platform starting from Libya and spanning the Middle East.",
  });
}

export default async function AboutPage() {
  const t = await getTranslations();
  return (
    <PlaceholderPage
      title={t("footer.about")}
      description={t("placeholder.aboutDesc")}
    />
  );
}
