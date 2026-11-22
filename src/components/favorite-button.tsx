"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  listingId: number;
  /** "card" renders a span (safe inside link cards); "detail" a real button */
  variant?: "card" | "detail";
  className?: string;
}

export function FavoriteButton({
  listingId,
  variant = "detail",
  className,
}: FavoriteButtonProps) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [favorited, setFavorited] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/favorites")
      .then((r) => r.json() as Promise<{ ids: number[] }>)
      .then((data) => {
        if (!cancelled) {
          setFavorited((data.ids ?? []).includes(listingId));
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  async function toggle(e?: React.MouseEvent) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    // Check auth
    const meRes = await fetch("/api/auth/me");
    const me = (await meRes.json()) as { user: { id: number } | null };
    if (!me.user) {
      toast.info(t("loginToFavorite"));
      router.push("/login");
      return;
    }

    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ listing_id: listingId }),
    });
    const data = (await res.json()) as { ok?: boolean; favorited?: boolean };
    if (data.ok) {
      setFavorited(Boolean(data.favorited));
      toast.success(data.favorited ? t("addedToFavorites") : t("removedFromFavorites"));
    }
  }

  const baseClasses = cn(
    "flex items-center justify-center rounded-full transition-all",
    favorited
      ? "bg-gold text-navy-deep shadow-md shadow-gold/40"
      : "bg-white/85 text-navy-deep/70 backdrop-blur hover:text-navy-deep",
    className
  );

  if (variant === "card") {
    return (
      <span
        role="button"
        tabIndex={0}
        aria-label={t("favorite")}
        aria-pressed={favorited}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            toggle(e as unknown as React.MouseEvent);
          }
        }}
        className={cn(baseClasses, "size-8 cursor-pointer", !ready && "opacity-0")}
      >
        <Heart
          className={cn("size-4 transition-transform", favorited && "scale-110 fill-current")}
        />
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={t("favorite")}
      aria-pressed={favorited}
      onClick={toggle}
      className={cn(baseClasses, "size-10 cursor-pointer border border-border", !ready && "opacity-0")}
    >
      <Heart
        className={cn("size-5 transition-transform", favorited && "scale-110 fill-current")}
      />
    </button>
  );
}
