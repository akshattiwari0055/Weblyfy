"use client";

import * as React from "react";
import { Monitor, Smartphone, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MENU_ITEM_TAGS,
  type MenuCategoryRecord,
  type MenuItemRecord,
  type MenuItemVariantRecord,
  type MenuRecord,
  type ModifierGroupRecord,
} from "@/constants/menu";
import { cn } from "@/lib/utils/cn";

interface MenuPreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organisationName: string;
  menu: MenuRecord;
  categories: MenuCategoryRecord[];
  items: MenuItemRecord[];
  variants: MenuItemVariantRecord[];
  modifierGroups: ModifierGroupRecord[];
}

export function MenuPreview({
  open,
  onOpenChange,
  organisationName,
  menu,
  categories,
  items,
  variants,
  modifierGroups,
}: MenuPreviewProps) {
  const [viewport, setViewport] = React.useState<"desktop" | "mobile">(
    "desktop"
  );
  const activeCategories = categories.filter((c) => c.is_active);
  const [selectedCatId, setSelectedCatId] = React.useState<string>(
    activeCategories[0]?.id ?? "all"
  );

  const visibleCategories =
    selectedCatId === "all"
      ? activeCategories
      : activeCategories.filter((c) => c.id === selectedCatId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between border-b border-border px-6 py-4">
          <div>
            <DialogTitle>Customer Menu Preview â€” {menu.name}</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Live preview of {organisationName}&apos;s menu structure.
            </p>
          </div>
          <div className="mr-8 inline-flex items-center rounded-lg border border-border bg-muted p-1">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
                viewport === "desktop"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground"
              )}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
                viewport === "mobile"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground"
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile
            </button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto bg-muted/40 p-4 sm:p-6">
          <div
            className={cn(
              "mx-auto rounded-2xl border border-border bg-background shadow-sm overflow-hidden transition-all",
              viewport === "mobile" ? "max-w-[390px]" : "max-w-4xl"
            )}
          >
            {/* Restaurant Banner */}
            <div className="border-b border-border bg-surface px-6 py-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E62E4D]">
                {organisationName}
              </p>
              <h2 className="mt-1 text-xl font-bold text-foreground">
                {menu.name}
              </h2>
              {menu.description && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {menu.description}
                </p>
              )}

              {/* Category Pills */}
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCatId("all")}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer",
                    selectedCatId === "all"
                      ? "border-[#E62E4D] bg-[#E62E4D] text-white"
                      : "border-border bg-surface text-muted-foreground"
                  )}
                >
                  All
                </button>
                {activeCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCatId(c.id)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer",
                      selectedCatId === c.id
                        ? "border-[#E62E4D] bg-[#E62E4D] text-white"
                        : "border-border bg-surface text-muted-foreground"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories & Items */}
            <div className="space-y-8 p-6">
              {visibleCategories.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No active categories in this menu yet.
                </p>
              ) : (
                visibleCategories.map((cat) => {
                  const catItems = items.filter(
                    (i) => i.category_id === cat.id && i.is_available
                  );
                  return (
                    <div key={cat.id} className="space-y-3">
                      <div className="border-b border-border pb-2">
                        <h3 className="text-base font-semibold text-foreground">
                          {cat.name}
                        </h3>
                        {cat.description && (
                          <p className="text-xs text-muted-foreground">
                            {cat.description}
                          </p>
                        )}
                      </div>

                      {catItems.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No available items in this category.
                        </p>
                      ) : (
                        <div
                          className={cn(
                            "grid gap-4",
                            viewport === "mobile"
                              ? "grid-cols-1"
                              : "grid-cols-1 sm:grid-cols-2"
                          )}
                        >
                          {catItems.map((item) => {
                            const itemVars = variants.filter(
                              (v) => v.item_id === item.id && v.is_available
                            );
                            const itemMods = modifierGroups.filter(
                              (g) => g.item_id === item.id
                            );

                            return (
                              <div
                                key={item.id}
                                className="flex gap-3.5 rounded-xl border border-border bg-surface p-3.5"
                              >
                                {item.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.image_url}
                                    alt={item.name}
                                    className="h-20 w-20 shrink-0 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                    <UtensilsCrossed className="h-5 w-5" />
                                  </div>
                                )}

                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-semibold text-foreground">
                                      {item.name}
                                    </p>
                                    <div className="text-right font-mono text-xs font-semibold text-foreground">
                                      {item.use_variant_pricing &&
                                      itemVars.length > 0 ? (
                                        <span>
                                          from â‚¹
                                          {Math.min(
                                            ...itemVars.map((v) =>
                                              Number(v.price)
                                            )
                                          )}
                                        </span>
                                      ) : item.discounted_price !== null ? (
                                        <span>
                                          â‚¹{Number(item.discounted_price)}{" "}
                                          <span className="line-through text-muted-foreground">
                                            â‚¹{Number(item.base_price)}
                                          </span>
                                        </span>
                                      ) : (
                                        <span>â‚¹{Number(item.base_price)}</span>
                                      )}
                                    </div>
                                  </div>

                                  {item.short_description && (
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                      {item.short_description}
                                    </p>
                                  )}

                                  {item.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                      {item.tags.map((t) => {
                                        const meta = MENU_ITEM_TAGS.find(
                                          (m) => m.id === t
                                        );
                                        return (
                                          <Badge
                                            key={t}
                                            variant="secondary"
                                            className="text-[10px]"
                                          >
                                            {meta?.label ?? t}
                                          </Badge>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {itemVars.length > 0 && (
                                    <p className="text-[11px] text-muted-foreground">
                                      Options:{" "}
                                      {itemVars
                                        .map((v) => `${v.name} (â‚¹${v.price})`)
                                        .join(" Â· ")}
                                    </p>
                                  )}

                                  {itemMods.length > 0 && (
                                    <p className="text-[11px] text-[#E62E4D]">
                                      Customisable ({itemMods.length} add-on
                                      group{itemMods.length === 1 ? "" : "s"})
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
