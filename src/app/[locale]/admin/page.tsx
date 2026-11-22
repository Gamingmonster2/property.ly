import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  Building2, Database, Heart, Images, ShieldCheck, Users, Eye, RefreshCw,
} from "lucide-react";
import { getDB } from "@/lib/db";
import { SESSION_COOKIE, getUserByToken } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/metadata";
import { AdminListingsTable } from "@/components/admin/admin-listings-table";
import { AdminRefreshCard } from "@/components/admin/admin-refresh-card";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/admin",
    title: isAr ? "لوحة الأدمن" : "Admin console",
    description: isAr
      ? "لوحة تحكم المالك: إدارة الإعلانات وتحديث المحتوى."
      : "Owner console: manage listings and refresh site content.",
    noindex: true,
  });
}

export default async function AdminPage() {
  const cookieStore = await cookies();
  const user = await getUserByToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user || user.role !== "admin") redirect("/dashboard");

  const t = await getTranslations("admin");
  const db = await getDB();

  const one = async (sql: string, params: unknown[] = []) => {
    if (!db) return 0;
    const row = await db.prepare(sql).bind(...params).first<{ c: number }>();
    return row?.c ?? 0;
  };

  const stats = {
    listings: await one("SELECT COUNT(*) AS c FROM listings"),
    active: await one("SELECT COUNT(*) AS c FROM listings WHERE status='active'"),
    users: await one("SELECT COUNT(*) AS c FROM users"),
    images: await one("SELECT COUNT(*) AS c FROM images"),
    favorites: await one("SELECT COUNT(*) AS c FROM favorites"),
    views: await one("SELECT COUNT(*) AS c FROM view_history"),
    scraped: await one("SELECT COUNT(*) AS c FROM listings WHERE source='opensooq'"),
    userAds: await one("SELECT COUNT(*) AS c FROM listings WHERE source='user'"),
  };

  const cards = [
    { icon: Building2, label: t("statsListings"), value: stats.listings },
    { icon: ShieldCheck, label: t("statsActive"), value: stats.active },
    { icon: Database, label: t("statsScraped"), value: stats.scraped },
    { icon: Users, label: t("statsUserAds"), value: stats.userAds },
    { icon: Users, label: t("statsUsers"), value: stats.users },
    { icon: Images, label: t("statsImages"), value: stats.images },
    { icon: Heart, label: t("statsFavorites"), value: stats.favorites },
    { icon: Eye, label: t("statsViews"), value: stats.views },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-gold/10 text-gold">
            <ShieldCheck className="size-7" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("welcome")}، <span className="font-semibold">{user.name}</span>
              {" · "}
              <span dir="ltr" className="text-xs">{user.email}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-xs font-semibold text-gold">
          <RefreshCw className="size-3.5" />
          {t("autoRefresh")}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold">
              <card.icon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-black leading-none">{card.value}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {card.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <AdminRefreshCard />
      </div>

      <div className="mt-10">
        <h2 className="mb-4 text-lg font-bold">{t("listingsTitle")}</h2>
        <AdminListingsTable />
      </div>
    </div>
  );
}
