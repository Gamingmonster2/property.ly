import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AddListingForm } from "@/components/add-listing-form";
import { SESSION_COOKIE, getUserByToken } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/add-listing">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/add-listing",
    title: isAr ? "أضف عقارك مجاناً" : "List your property free",
    description: isAr
      ? "انشر إعلان عقارك مجاناً خلال دقيقتين — بدون عمولة، ويظهر فوراً لآلاف الباحثين."
      : "Publish your property ad free in two minutes — no commission, visible instantly to thousands of searchers.",
    noindex: true,
  });
}

export default async function AddListingPage() {
  const cookieStore = await cookies();
  const user = await getUserByToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) {
    redirect("/login");
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-[60vh] w-full max-w-3xl px-4 py-12" />
      }
    >
      <AddListingForm />
    </Suspense>
  );
}
