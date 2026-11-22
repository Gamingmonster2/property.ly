"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ExternalLink, Pencil, Search, Trash2, ChevronLeft, ChevronRight, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

interface AdminListing {
  id: number;
  slug: string;
  title_ar: string;
  title_en: string | null;
  description_ar: string | null;
  city_ar: string | null;
  price: number | null;
  currency: string | null;
  purpose: string;
  status: string;
  source: string;
  phone: string | null;
  area_sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  image_count?: number;
}

const PAGE_SIZE = 20;

export function AdminListingsTable() {
  const t = useTranslations("admin");
  const [rows, setRows] = useState<AdminListing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [source, setSource] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<AdminListing | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page), limit: String(PAGE_SIZE),
        ...(q ? { q } : {}),
        ...(source !== "all" ? { source } : {}),
        ...(status !== "all" ? { status } : {}),
      });
      const res = await fetch(`/api/admin/listings?${params}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { listings: AdminListing[]; total: number };
      setRows(data.listings ?? []);
      setTotal(data.total ?? 0);
    } catch {
      toast.error(t("loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [page, q, source, status, t]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function remove(ids: number[]) {
    if (ids.length === 0) return;
    if (!window.confirm(t("deleteConfirm", { count: ids.length }))) return;
    const res = await fetch("/api/admin/listings", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      toast.success(t("deleteDone", { count: ids.length }));
      setSelected([]);
      load();
    } else {
      toast.error(t("actionFailed"));
    }
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    const res = await fetch("/api/admin/listings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: editing.id,
        title_ar: editing.title_ar,
        title_en: editing.title_en,
        description_ar: editing.description_ar,
        city_ar: editing.city_ar,
        price: editing.price,
        currency: editing.currency,
        purpose: editing.purpose,
        status: editing.status,
        area_sqm: editing.area_sqm,
        bedrooms: editing.bedrooms,
        bathrooms: editing.bathrooms,
        phone: editing.phone,
      }),
    });
    setSaving(false);
    if (res.ok) {
      toast.success(t("saveDone"));
      setEditing(null);
      load();
    } else {
      toast.error(t("actionFailed"));
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 border-b p-4">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder={t("searchPlaceholder")}
            className="ps-9"
          />
        </div>
        <Select value={source} onValueChange={(v) => { setSource(String(v ?? "all")); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allSources")}</SelectItem>
            <SelectItem value="opensooq">OpenSooq</SelectItem>
            <SelectItem value="user">{t("userAds")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => { setStatus(String(v ?? "all")); setPage(1); }}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allStatuses")}</SelectItem>
            <SelectItem value="active">{t("active")}</SelectItem>
            <SelectItem value="pending">{t("pending")}</SelectItem>
            <SelectItem value="removed">{t("removed")}</SelectItem>
          </SelectContent>
        </Select>
        {selected.length > 0 && (
          <Button variant="destructive" size="sm" className="gap-2" onClick={() => remove(selected)}>
            <Trash2 className="size-4" />
            {t("deleteSelected", { count: selected.length })}
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-start">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(v) =>
                    setSelected(v ? rows.map((r) => r.id) : [])
                  }
                  aria-label={t("selectAll")}
                />
              </th>
              <th className="p-3 text-start">{t("colAd")}</th>
              <th className="p-3 text-start">{t("colCity")}</th>
              <th className="p-3 text-start">{t("colPrice")}</th>
              <th className="p-3 text-start">{t("colSource")}</th>
              <th className="p-3 text-start">{t("colImages")}</th>
              <th className="p-3 text-start">{t("colStatus")}</th>
              <th className="p-3 text-start">{t("colActions")}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="p-10 text-center text-muted-foreground">
                <Loader2 className="mx-auto size-5 animate-spin" />
              </td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={8} className="p-10 text-center text-muted-foreground">
                {t("noResults")}
              </td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="border-t hover:bg-muted/30">
                <td className="p-3">
                  <Checkbox
                    checked={selected.includes(row.id)}
                    onCheckedChange={(v) =>
                      setSelected((prev) =>
                        v ? [...prev, row.id] : prev.filter((id) => id !== row.id)
                      )
                    }
                    aria-label={t("selectAd")}
                  />
                </td>
                <td className="max-w-72 p-3">
                  <p className="truncate font-semibold" title={row.title_ar}>
                    <span className="text-muted-foreground">#{row.id} · </span>
                    {row.title_ar}
                  </p>
                </td>
                <td className="p-3">{row.city_ar ?? "—"}</td>
                <td className="p-3 whitespace-nowrap" dir="ltr">
                  {row.price ? `${row.price.toLocaleString()} ${row.currency ?? ""}` : "—"}
                </td>
                <td className="p-3">
                  <Badge variant={row.source === "user" ? "secondary" : "outline"}>
                    {row.source === "user" ? t("userAds") : "OpenSooq"}
                  </Badge>
                </td>
                <td className="p-3">{row.image_count ?? 0}</td>
                <td className="p-3">
                  <Badge
                    variant={row.status === "active" ? "default" : "destructive"}
                    className={row.status === "active" ? "bg-emerald-600" : ""}
                  >
                    {row.status === "active" ? t("active") : row.status === "pending" ? t("pending") : t("removed")}
                  </Badge>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" title={t("edit")} onClick={() => setEditing({ ...row })}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" title={t("view")} nativeButton={false}
                      render={<Link href={`/property/${row.slug}`} target="_blank" />}>
                      <ExternalLink className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" title={t("delete")}
                      className="text-destructive" onClick={() => remove([row.id])}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t p-4 text-xs text-muted-foreground">
        <span>{t("results", { total })}</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span>{page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Edit dialog */}
      <Dialog open={Boolean(editing)} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("editTitle")} #{editing?.id}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>{t("fieldTitle")}</Label>
                <Input value={editing.title_ar ?? ""} onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>{t("fieldDescription")}</Label>
                <Textarea rows={3} value={editing.description_ar ?? ""}
                  onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })} />
              </div>
              <div>
                <Label>{t("fieldPrice")}</Label>
                <Input type="number" value={editing.price ?? ""}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div>
                <Label>{t("fieldCurrency")}</Label>
                <Input value={editing.currency ?? ""} onChange={(e) => setEditing({ ...editing, currency: e.target.value })} />
              </div>
              <div>
                <Label>{t("fieldCity")}</Label>
                <Input value={editing.city_ar ?? ""} onChange={(e) => setEditing({ ...editing, city_ar: e.target.value })} />
              </div>
              <div>
                <Label>{t("fieldPhone")}</Label>
                <Input value={editing.phone ?? ""} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
              </div>
              <div>
                <Label>{t("fieldPurpose")}</Label>
                <Select value={editing.purpose} onValueChange={(v) => setEditing({ ...editing, purpose: String(v ?? "sale") })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sale">{t("sale")}</SelectItem>
                    <SelectItem value="rent">{t("rent")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("fieldStatus")}</Label>
                <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: String(v ?? "active") })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("active")}</SelectItem>
                    <SelectItem value="pending">{t("pending")}</SelectItem>
                    <SelectItem value="removed">{t("removed")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("fieldArea")}</Label>
                <Input type="number" value={editing.area_sqm ?? ""}
                  onChange={(e) => setEditing({ ...editing, area_sqm: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div>
                <Label>{t("fieldRooms")}</Label>
                <Input type="number" value={editing.bedrooms ?? ""}
                  onChange={(e) => setEditing({ ...editing, bedrooms: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>{t("cancel")}</Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="me-2 size-4 animate-spin" />}
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
