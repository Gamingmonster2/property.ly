import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FolderHeart, History, Plus, UserRound } from "lucide-react";
import { getDB } from "@/lib/db";
import { SESSION_COOKIE, getUserByToken } from "@/lib/auth";
import { getCardsBySql } from "@/lib/listings";
import { PropertyCard } from "@/components/property-card";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { buildPageMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard">): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return buildPageMetadata({
    locale,
    path: "/dashboard",
    title: isAr ? "لوحة التحكم" : "Dashboard",
    description: isAr
      ? "لوحة التحكم الخاصة بك — إعلاناتك، مفضلتك وآخر مشاهداتك."
      : "Your personal dashboard — your listings, favorites and recent views.",
    noindex: true,
  });
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const user = await getUserByToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) {
    redirect("/login");
  }

  const t = await getTranslations("dashboard");
  const db = await getDB();
  const userId = user.id;

  const myListings = await getCardsBySql(
    "SELECT * FROM listings WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 12",
    [userId]
  );
  const favorites = await getCardsBySql(
    `SELECT l.* FROM favorites f JOIN listings l ON l.id = f.listing_id
     WHERE f.user_id = ? AND l.status = 'active'
     ORDER BY f.created_at DESC LIMIT 12`,
    [userId]
  );
  const history = await getCardsBySql(
    `SELECT l.* FROM view_history v JOIN listings l ON l.id = v.listing_id
     WHERE v.user_id = ? AND l.status = 'active'
     ORDER BY v.viewed_at DESC LIMIT 6`,
    [userId]
  );

  // Exact counts for the stat chips
  const stats = db
    ? {
        listings: (
          await db
            .prepare("SELECT COUNT(*) AS c FROM listings WHERE user_id = ?")
            .bind(userId)
            .first<{ c: number }>()
        )?.c ?? myListings.length,
        favorites: (
          await db
            .prepare(
              "SELECT COUNT(*) AS c FROM favorites f JOIN listings l ON l.id = f.listing_id WHERE f.user_id = ? AND l.status = 'active'"
            )
            .bind(userId)
            .first<{ c: number }>()
        )?.c ?? favorites.length,
        views: (
          await db
            .prepare("SELECT COUNT(*) AS c FROM view_history WHERE user_id = ?")
            .bind(userId)
            .first<{ c: number }>()
        )?.c ?? 0,
      }
    : { listings: myListings.length, favorites: favorites.length, views: 0 };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-gold/10 text-gold">
            <UserRound className="size-7" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("welcome")}، <span className="font-semibold">{user.name}</span>{" "}
              · {user.email}
            </p>
          </div>
        </div>
        <Button size="lg" className="gap-2" nativeButton={false} render={<Link href="/add-listing" />}>
          <Plus className="size-4" />
          {t("addNew")}
        </Button>
      </div>

      {/* Stats */}
      <div className="mt-8 grid grid-cols-3 gap-4">
        <StatChip icon={UserRound} label={t("statsListings")} value={stats.listings} />
        <StatChip icon={FolderHeart} label={t("statsFavorites")} value={stats.favorites} />
        <StatChip icon={History} label={t("statsViews")} value={stats.views} />
      </div>

      {/* My listings */}
      <Section
        title={t("myListings")}
        icon={<UserRound className="size-4 text-gold" />}
        empty={myListings.length === 0}
        emptyText={t("emptyListings")}
        cta={t("addNew")}
        ctaHref="/add-listing"
      >
        {myListings.map((item) => (
          <PropertyCard key={item.id} property={item} />
        ))}
      </Section>

      {/* Favorites */}
      <Section
        title={t("favorites")}
        icon={<FolderHeart className="size-4 text-gold" />}
        empty={favorites.length === 0}
        emptyText={t("emptyFavorites")}
        emptyHint={t("emptyFavoritesHint")}
      >
        {favorites.map((item) => (
          <PropertyCard key={item.id} property={item} />
        ))}
      </Section>

      {/* Recent views */}
      <Section
        title={t("recentViews")}
        icon={<History className="size-4 text-gold" />}
        empty={history.length === 0}
        emptyText={t("emptyViews")}
        emptyHint={t("emptyViewsHint")}
      >
        {history.map((item) => (
          <PropertyCard key={item.id} property={item} />
        ))}
      </Section>
    </div>
  );
}

function StatChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserRound;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-black leading-none">{value}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  empty,
  emptyText,
  emptyHint,
  cta,
  ctaHref,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  empty: boolean;
  emptyText: string;
  emptyHint?: string;
  cta?: string;
  ctaHref?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        {icon}
        {title}
      </h2>
      {empty ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed py-14 text-center">
          <p className="text-sm font-semibold text-muted-foreground">{emptyText}</p>
          {emptyHint && (
            <p className="max-w-md text-xs text-muted-foreground">{emptyHint}</p>
          )}
          {cta && ctaHref && (
            <Button className="mt-2" nativeButton={false} render={<Link href={ctaHref} />}>
              {cta}
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>
      )}
    </section>
  );
}
