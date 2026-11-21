import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/login",
    title: isAr ? "تسجيل الدخول" : "Sign in",
    description: isAr
      ? "سجّل دخولك إلى حسابك على Property.ly لإدارة إعلاناتك العقارية."
      : "Sign in to your Property.ly account to manage your property listings.",
    noindex: true,
  });
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] w-full max-w-md px-4 py-14" />}>
      <LoginForm />
    </Suspense>
  );
}
