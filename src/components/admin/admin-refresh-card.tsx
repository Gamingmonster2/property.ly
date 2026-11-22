"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw, Sparkles, Clock3, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ShineBorder } from "@/components/ui/shine-border";

export function AdminRefreshCard() {
  const t = useTranslations("admin");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  async function refresh() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/refresh", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        collected?: number;
        result?: { inserted?: number; updated?: number };
        message?: string;
      };
      if (!res.ok || data.ok === false) throw new Error("refresh_failed");
      const added = data.result?.inserted ?? 0;
      const updated = data.result?.updated ?? 0;
      setLast(`${added} + ${updated}`);
      toast.success(t("refreshDone", { added, updated }));
    } catch {
      toast.error(t("refreshFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ShineBorder
      className="rounded-2xl border bg-card p-6"
      borderWidth={1}
      shineColor={["#d4af37", "#f5e6ad", "#d4af37"]}
    >
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold/10 text-gold">
            <Sparkles className="size-6" />
          </span>
          <div className="max-w-2xl">
            <h3 className="flex items-center gap-2 font-bold">
              {t("refreshTitle")}
              <Clock3 className="size-4 text-gold" />
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t("refreshDesc")}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>1 — {t("stageCollect")}</span>
              <span>2 — {t("stageReview")}</span>
              <span>3 — {t("stagePublish")}</span>
              <span>4 — {t("stageClean")}</span>
            </div>
            {last && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="size-3.5" />
                {t("refreshLast", { count: last })}
              </p>
            )}
          </div>
        </div>
        <Button size="lg" className="gap-2" onClick={refresh} disabled={busy}>
          <RefreshCw className={busy ? "size-4 animate-spin" : "size-4"} />
          {busy ? t("refreshing") : t("refreshNow")}
        </Button>
      </div>
      <p className="mt-4 flex items-center gap-1.5 border-t pt-3 text-[11px] text-muted-foreground">
        <AlertTriangle className="size-3.5 text-gold" />
        {t("refreshNote")}
      </p>
    </ShineBorder>
  );
}
