import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/register-form";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/register">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/register",
    title: isAr ? "إنشاء حساب" : "Create account",
    description: isAr
      ? "أنشئ حسابك المجاني على Property.ly وابدأ نشر إعلاناتك العقارية فوراً."
      : "Create your free Property.ly account and start publishing property listings right away.",
    noindex: true,
  });
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] w-full max-w-md px-4 py-14" />}>
      <RegisterForm />
    </Suspense>
  );
}
