"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Copy,
  Eye,
  Globe,
  Plus,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  MENU_TYPE_OPTIONS,
  type MenuCategoryRecord,
  type MenuItemRecord,
  type MenuRecord,
} from "@/constants/menu";
import {
  duplicateMenuAction,
  updateMenuStatusAction,
} from "@/services/menu-actions";

interface MenuDashboardProps {
  menus: MenuRecord[];
  categories: MenuCategoryRecord[];
  items: MenuItemRecord[];
  assignments: { outlet_id: string; menu_id: string }[];
}

export function MenuDashboard({
  menus,
  categories,
  items,
  assignments,
}: MenuDashboardProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<"newest" | "name" | "items">(
    "newest"
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const publishedCount = menus.filter((m) => m.status === "published").length;
  const draftCount = menus.filter((m) => m.status === "draft").length;
  const unavailableItems = items.filter((i) => !i.is_available).length;

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = menus.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.description ?? "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "items") {
        const countA = items.filter((i) => i.menu_id === a.id).length;
        const countB = items.filter((i) => i.menu_id === b.id).length;
        return countB - countA;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }, [menus, items, search, statusFilter, sortBy]);

  async function handleStatusChange(
    menuId: string,
    nextStatus: "draft" | "published" | "archived"
  ) {
    setBusyId(menuId);
    const res = await updateMenuStatusAction(menuId, nextStatus);
    setBusyId(null);
    if (res.error) return toast.error(res.error);
    toast.success(`Menu marked as ${nextStatus}.`);
    router.refresh();
  }

  async function handleDuplicate(menuId: string) {
    setBusyId(menuId);
    const res = await duplicateMenuAction(menuId);
    setBusyId(null);
    if (res.error) return toast.error(res.error);
    toast.success("Menu duplicated as draft.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: "Total Categories", value: categories.length },
          { label: "Total Menu Items", value: items.length },
          { label: "Published Menus", value: publishedCount },
          { label: "Draft Menus", value: draftCount },
          { label: "Unavailable Items", value: unavailableItems },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-surface p-4 shadow-2xs"
          >
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-foreground">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menus..."
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs focus:border-[#E62E4D] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Sort menus"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "newest" | "name" | "items")
            }
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
          >
            <option value="newest">Sort: Newest</option>
            <option value="name">Sort: Name Aâ€“Z</option>
            <option value="items">Sort: Most Items</option>
          </select>

          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/dashboard/menu/new">
              <Plus className="h-4 w-4" />
              Create Menu
            </Link>
          </Button>
        </div>
      </div>

      {/* Menus Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No menus created yet"
          description="Create your first digital menu, organise categories, add dishes with variants and add-ons, and assign it to outlets."
          action={
            <Button asChild className="bg-[#E62E4D] text-white">
              <Link href="/dashboard/menu/new">
                <Plus className="h-4 w-4" />
                Create First Menu
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((menu) => {
            const catCount = categories.filter(
              (c) => c.menu_id === menu.id
            ).length;
            const itemCount = items.filter((i) => i.menu_id === menu.id).length;
            const outletCount = assignments.filter(
              (a) => a.menu_id === menu.id
            ).length;
            const typeLabel =
              MENU_TYPE_OPTIONS.find((t) => t.value === menu.menu_type)
                ?.label ?? menu.menu_type;

            return (
              <div
                key={menu.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        {menu.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {typeLabel} Â· {outletCount} outlet
                        {outletCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Badge
                      variant={
                        menu.status === "published"
                          ? "success"
                          : menu.status === "draft"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {menu.status}
                    </Badge>
                  </div>

                  {menu.description && (
                    <p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">
                      {menu.description}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{catCount} categories</span>
                    <span>{itemCount} items</span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-border pt-3.5">
                  <Button asChild size="sm" variant="outline" className="flex-1">
                    <Link href={`/dashboard/menu/${menu.id}`}>Edit Menu</Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost" title="Preview">
                    <Link href={`/dashboard/menu/${menu.id}?preview=1`}>
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === menu.id}
                    onClick={() => void handleDuplicate(menu.id)}
                    title="Duplicate"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  {menu.status !== "published" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === menu.id}
                      onClick={() => void handleStatusChange(menu.id, "published")}
                      title="Publish"
                    >
                      <Globe className="h-3.5 w-3.5 text-emerald-600" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === menu.id}
                      onClick={() => void handleStatusChange(menu.id, "archived")}
                      title="Archive"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
