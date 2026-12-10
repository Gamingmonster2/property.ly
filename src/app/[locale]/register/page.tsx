import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/register-form";
import { Link } from "@/i18n/navigation";
import { REGISTRATION_OPEN } from "@/lib/config";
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

export default async function RegisterPage({
  params,
}: PageProps<"/[locale]/register">) {
  const { locale } = await params;
  const isAr = locale === "ar";

  if (!REGISTRATION_OPEN) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center gap-4 px-4 py-14 text-center">
        <h1 className="text-2xl font-black tracking-tight">
          {isAr ? "التسجيل متوقف مؤقتاً" : "Registration is paused"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? "نراجع نظام الحسابات لحماية المنصة من الإعلانات الآلية. سيعود التسجيل قريباً."
            : "We are reviewing the account flow to keep automated spam out. Registration will return shortly."}
        </p>
        <Link
          href="/"
          className="text-sm font-semibold text-gold underline-offset-4 hover:underline"
        >
          {isAr ? "العودة إلى الرئيسية" : "Back to home"}
        </Link>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] w-full max-w-md px-4 py-14" />}>
      <RegisterForm />
    </Suspense>
  );
}
