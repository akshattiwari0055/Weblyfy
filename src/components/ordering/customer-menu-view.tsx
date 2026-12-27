"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Check,
  ChefHat,
  Clock,
  Flame,
  Info,
  Leaf,
  Minus,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildTableSignature,
  formatMoney,
  SERVICE_REQUEST_META,
  type CartLineItem,
  type CartModifierSelection,
  type PublicMenuCategory,
  type PublicMenuItem,
  type PublicMenuPayload,
  type ServiceRequestType,
} from "@/constants/ordering";
import {
  buildCartItemKey,
  useTableCart,
} from "@/lib/utils/cart-storage";
import { createServiceRequestAction } from "@/services/ordering-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils/cn";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

type DietFilter = "all" | "veg" | "non_veg" | "vegan" | "spicy" | "bestseller";

function hasTag(item: PublicMenuItem, target: string): boolean {
  return item.tags.some((t) => t.toLowerCase() === target.toLowerCase());
}

function getEffectiveItemPrice(item: PublicMenuItem): number {
  if (item.use_variant_pricing && item.variants.length > 0) {
    return Math.min(...item.variants.map((v) => Number(v.price)));
  }
  return Number(item.discounted_price ?? item.base_price);
}

export function CustomerMenuView({
  qrToken,
  payload,
}: {
  qrToken: string;
  payload: PublicMenuPayload;
}) {
  const { table, settings, is_open_now, business_hours, menus } = payload;
  const tableSignature = React.useMemo(
    () => buildTableSignature(table),
    [table]
  );
  const { items: cartItems, setItems: setCartItems, clear: clearCart } =
    useTableCart(qrToken, tableSignature);
  const recentOrdersJson = React.useSyncExternalStore(
    () => () => {},
    () => window.localStorage.getItem(`weblyfy_table_orders_${qrToken}`),
    () => null
  );
  const recentOrders = React.useMemo(() => {
    if (!recentOrdersJson) return [] as Array<{ orderToken: string; orderNumber: string; placedAt: string }>;
    try {
      const parsed = JSON.parse(recentOrdersJson) as Array<{
        orderToken: string;
        orderNumber: string;
        placedAt: string;
      }>;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [recentOrdersJson]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem("weblyfy_last_qr_token", qrToken);
    } catch {
      // Ignore storage errors
    }
  }, [qrToken]);

  const [selectedMenuId, setSelectedMenuId] = React.useState<string>(
    () => menus[0]?.id ?? ""
  );
  const [activeCategoryId, setActiveCategoryId] = React.useState<string>(
    () => menus[0]?.categories[0]?.id ?? ""
  );
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [dietFilter, setDietFilter] = React.useState<DietFilter>("all");
  const [availableOnly, setAvailableOnly] = React.useState(false);

  // Item customisation sheet state
  const [customisingItem, setCustomisingItem] =
    React.useState<PublicMenuItem | null>(null);
  const [editingCartKey, setEditingCartKey] = React.useState<string | null>(
    null
  );
  const [selectedVariantId, setSelectedVariantId] = React.useState<
    string | null
  >(null);
  const [selectedModIds, setSelectedModIds] = React.useState<string[]>([]);
  const [itemQuantity, setItemQuantity] = React.useState(1);
  const [itemNotes, setItemNotes] = React.useState("");

  // Drawers / modals
  const [cartOpen, setCartOpen] = React.useState(false);
  const [hoursOpen, setHoursOpen] = React.useState(false);
  const [serviceOpen, setServiceOpen] = React.useState(false);
  const [serviceNotes, setServiceNotes] = React.useState("");
  const [sendingService, setSendingService] =
    React.useState<ServiceRequestType | null>(null);

  const activeMenu = React.useMemo(
    () => menus.find((m) => m.id === selectedMenuId) ?? menus[0] ?? null,
    [menus, selectedMenuId]
  );

  const filteredCategories = React.useMemo<PublicMenuCategory[]>(() => {
    if (!activeMenu) return [];
    const q = searchQuery.trim().toLowerCase();

    return activeMenu.categories
      .map((cat) => {
        const filteredItems = cat.items.filter((item) => {
          if (availableOnly && !item.is_orderable) return false;
          if (dietFilter === "veg" && !hasTag(item, "veg") && !hasTag(item, "vegetarian")) {
            return false;
          }
          if (
            dietFilter === "non_veg" &&
            !hasTag(item, "non_veg") &&
            !hasTag(item, "non-vegetarian")
          ) {
            return false;
          }
          if (dietFilter === "vegan" && !hasTag(item, "vegan")) return false;
          if (dietFilter === "spicy" && !hasTag(item, "spicy")) return false;
          if (dietFilter === "bestseller" && !hasTag(item, "bestseller")) {
            return false;
          }
          if (q) {
            const hay = `${item.name} ${item.short_description ?? ""} ${item.detailed_description ?? ""}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...cat, items: filteredItems };
      })
      .filter((cat) => cat.items.length > 0);
  }, [activeMenu, availableOnly, dietFilter, searchQuery]);

  // Cart totals
  const cartSummary = React.useMemo(() => {
    const count = cartItems.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = cartItems.reduce((sum, i) => {
      const modSum = i.modifiers.reduce((m, opt) => m + Number(opt.price), 0);
      return sum + (Number(i.unitPrice) + modSum) * i.quantity;
    }, 0);
    const taxAmount = Number(
      ((subtotal * Number(settings.tax_percentage)) / 100).toFixed(2)
    );
    const serviceAmount = settings.service_charge_enabled
      ? Number(
          (
            (subtotal * Number(settings.service_charge_percentage)) /
            100
          ).toFixed(2)
        )
      : 0;
    const total = subtotal + taxAmount + serviceAmount;
    return { count, subtotal, taxAmount, serviceAmount, total };
  }, [cartItems, settings]);

  function openCustomise(item: PublicMenuItem, existingLine?: CartLineItem) {
    if (!item.is_orderable) return;
    setCustomisingItem(item);
    if (existingLine) {
      setEditingCartKey(existingLine.cartKey);
      setSelectedVariantId(existingLine.variantId);
      setSelectedModIds(existingLine.modifiers.map((m) => m.optionId));
      setItemQuantity(existingLine.quantity);
      setItemNotes(existingLine.specialInstructions);
    } else {
      setEditingCartKey(null);
      setSelectedVariantId(
        item.variants.length > 0 ? item.variants[0].id : null
      );
      setSelectedModIds([]);
      setItemQuantity(1);
      setItemNotes("");
    }
  }

  function toggleModifierOption(
    groupId: string,
    optionId: string,
    maxSelections: number
  ) {
    const group = customisingItem?.modifier_groups.find((g) => g.id === groupId);
    if (!group) return;
    const groupOptionIds = new Set(group.options.map((o) => o.id));

    setSelectedModIds((prev) => {
      const isSelected = prev.includes(optionId);
      if (isSelected) {
        return prev.filter((id) => id !== optionId);
      }
      if (maxSelections === 1) {
        return [...prev.filter((id) => !groupOptionIds.has(id)), optionId];
      }
      const currentInGroup = prev.filter((id) => groupOptionIds.has(id));
      if (currentInGroup.length >= maxSelections) {
        toast.error(`Select up to ${maxSelections} options for ${group.name}.`);
        return prev;
      }
      return [...prev, optionId];
    });
  }

  const customisingTotal = React.useMemo(() => {
    if (!customisingItem) return 0;
    const variant = customisingItem.variants.find(
      (v) => v.id === selectedVariantId
    );
    const base = variant
      ? Number(variant.price)
      : Number(customisingItem.discounted_price ?? customisingItem.base_price);

    let mods = 0;
    for (const grp of customisingItem.modifier_groups) {
      for (const opt of grp.options) {
        if (selectedModIds.includes(opt.id)) {
          mods += Number(opt.price);
        }
      }
    }
    return (base + mods) * itemQuantity;
  }, [customisingItem, itemQuantity, selectedModIds, selectedVariantId]);

  function handleSaveToCart() {
    if (!customisingItem) return;
    if (!is_open_now) {
      toast.error("This outlet is currently closed for ordering.");
      return;
    }

    if (
      customisingItem.use_variant_pricing &&
      customisingItem.variants.length > 0 &&
      !selectedVariantId
    ) {
      toast.error("Please select an option size/variant.");
      return;
    }

    for (const grp of customisingItem.modifier_groups) {
      const selectedInGroup = grp.options.filter((o) =>
        selectedModIds.includes(o.id)
      ).length;
      const effectiveMin =
        grp.is_required && grp.min_selections === 0 ? 1 : grp.min_selections;
      if (selectedInGroup < effectiveMin) {
        toast.error(
          `Please select at least ${effectiveMin} option(s) for ${grp.name}.`
        );
        return;
      }
      if (selectedInGroup > grp.max_selections) {
        toast.error(
          `Maximum ${grp.max_selections} option(s) allowed for ${grp.name}.`
        );
        return;
      }
    }

    const variant = customisingItem.variants.find(
      (v) => v.id === selectedVariantId
    );
    const unitPrice = variant
      ? Number(variant.price)
      : Number(customisingItem.discounted_price ?? customisingItem.base_price);

    const modifiers: CartModifierSelection[] = [];
    for (const grp of customisingItem.modifier_groups) {
      for (const opt of grp.options) {
        if (selectedModIds.includes(opt.id)) {
          modifiers.push({
            groupId: grp.id,
            groupName: grp.name,
            optionId: opt.id,
            optionName: opt.name,
            price: Number(opt.price),
          });
        }
      }
    }

    const nextKey = buildCartItemKey(
      customisingItem.id,
      variant?.id ?? null,
      modifiers.map((m) => m.optionId),
      itemNotes
    );

    const nextLine: CartLineItem = {
      cartKey: nextKey,
      menuItemId: customisingItem.id,
      name: customisingItem.name,
      imageUrl: customisingItem.image_url,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      unitPrice,
      modifiers,
      quantity: itemQuantity,
      specialInstructions: itemNotes.trim(),
    };

    setCartItems((prev) => {
      const filtered = editingCartKey
        ? prev.filter((i) => i.cartKey !== editingCartKey)
        : prev;
      const existingIdx = filtered.findIndex((i) => i.cartKey === nextKey);
      if (existingIdx >= 0) {
        const updated = [...filtered];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: Math.min(99, updated[existingIdx].quantity + itemQuantity),
        };
        return updated;
      }
      return [...filtered, nextLine];
    });

    toast.success(
      editingCartKey ? "Updated item in cart" : `Added ${customisingItem.name} to cart`
    );
    setCustomisingItem(null);
    setEditingCartKey(null);
  }

  function updateCartQuantity(cartKey: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: Math.min(99, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function findMenuItemById(menuItemId: string): PublicMenuItem | undefined {
    for (const menu of menus) {
      for (const cat of menu.categories) {
        const found = cat.items.find((i) => i.id === menuItemId);
        if (found) return found;
      }
    }
    return undefined;
  }

  async function handleServiceRequest(requestType: ServiceRequestType) {
    setSendingService(requestType);
    const result = await createServiceRequestAction({
      qrToken,
      requestType,
      notes: serviceNotes,
    });
    setSendingService(null);

    if (result.rateLimited) {
      toast.info(result.message);
      return;
    }
    if (!result.success) {
      toast.error(result.error ?? "Unable to send request.");
      return;
    }

    toast.success(result.message ?? "Request sent to your server.");
    setServiceNotes("");
    setServiceOpen(false);
  }

  function scrollToCategory(catId: string) {
    setActiveCategoryId(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] pb-28">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {table.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={table.logo_url}
                alt={table.outlet_name}
                className="h-10 w-10 shrink-0 rounded-xl border border-[#E5E7EB] object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#E62E4D]">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold text-[#111827] sm:text-base">
                  {table.outlet_name}
                </h1>
                <Badge className="shrink-0 bg-[#FFF1F3] text-[#E62E4D] hover:bg-[#FFF1F3] border border-[#FECDD3] font-mono text-[11px]">
                  Table {table.table_number}
                </Badge>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-[#64748B]">
                <span className="truncate">{table.organisation_name}</span>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setHoursOpen(true)}
                  className={cn(
                    "inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline",
                    is_open_now ? "text-emerald-600" : "text-rose-600"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      is_open_now ? "bg-emerald-500" : "bg-rose-500"
                    )}
                  />
                  {is_open_now ? "Open now" : "Closed"}
                </button>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search menu"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex gap-1.5 border-[#E5E7EB]"
              onClick={() => setServiceOpen(true)}
            >
              <Bell className="h-3.5 w-3.5 text-[#E62E4D]" />
              Service
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              aria-label="Call waiter or request service"
              onClick={() => setServiceOpen(true)}
            >
              <Bell className="h-4 w-4 text-[#E62E4D]" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="relative gap-1.5 border-[#E5E7EB]"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="font-semibold">{cartSummary.count}</span>
            </Button>
          </div>
        </div>

        {/* Search & Filter Drawer inside header */}
        {searchOpen && (
          <div className="border-t border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5">
            <div className="mx-auto flex max-w-3xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes, ingredients, or descriptions..."
                  className="h-9 bg-white pl-9 pr-8 text-sm"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Menu Switcher + Horizontal Category Pills */}
        {activeMenu && (
          <div className="border-t border-[#E5E7EB] bg-white px-4 py-2">
            <div className="mx-auto max-w-3xl space-y-2">
              {menus.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {menus.map((menu) => (
                    <button
                      key={menu.id}
                      type="button"
                      onClick={() => {
                        setSelectedMenuId(menu.id);
                        setActiveCategoryId(menu.categories[0]?.id ?? "");
                      }}
                      className={cn(
                        "shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
                        activeMenu.id === menu.id
                          ? "bg-[#111827] text-white"
                          : "bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]"
                      )}
                    >
                      {menu.name}
                    </button>
                  ))}
                </div>
              )}

              {filteredCategories.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {filteredCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className={cn(
                        "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                        activeCategoryId === cat.id
                          ? "bg-[#E62E4D] text-white shadow-xs"
                          : "bg-[#F8FAFC] text-[#475569] border border-[#E5E7EB] hover:bg-[#FFF1F3]"
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5 space-y-5">
        {/* Recent / Active Orders Retrieval Banner */}
        {recentOrders.length > 0 && (
          <div className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F3] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E62E4D]">
                Your Recent Orders (Table {table.table_number})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentOrders.map((ord) => (
                <Link
                  key={ord.orderToken}
                  href={`/order/${ord.orderToken}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECDD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-2xs hover:border-[#E62E4D] hover:text-[#E62E4D]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#E62E4D]" />
                  <span>Track #{ord.orderNumber}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Closed Outlet Banner */}
        {!is_open_now && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="flex-1 text-sm">
              <p className="font-semibold">
                {table.outlet_name} is currently closed
              </p>
              <p className="mt-0.5 text-xs text-rose-700">
                {table.opening_hours_summary
                  ? `Opening hours: ${table.opening_hours_summary}. `
                  : ""}
                You can still browse the menu, but placing new orders is paused
                until opening.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-rose-200 bg-white text-xs"
              onClick={() => setHoursOpen(true)}
            >
              Hours
            </Button>
          </div>
        )}

        {/* Quick Table Info + Dietary Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "veg", label: "Veg" },
                { id: "non_veg", label: "Non-Veg" },
                { id: "vegan", label: "Vegan" },
                { id: "spicy", label: "Spicy" },
                { id: "bestseller", label: "Bestseller" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDietFilter(f.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  dietFilter === f.id
                    ? "border-[#E62E4D] bg-[#FFF1F3] text-[#E62E4D]"
                    : "border-[#E5E7EB] bg-white text-[#64748B] hover:text-[#111827]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAvailableOnly((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              availableOnly
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-[#E5E7EB] bg-white text-[#64748B]"
            )}
          >
            <Check className="h-3 w-3" />
            Available only
          </button>
        </div>

        {/* Menu Categories & Dishes */}
        {!activeMenu || filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center space-y-3">
            <ChefHat className="mx-auto h-10 w-10 text-[#94A3B8]" />
            <h2 className="text-base font-semibold text-[#111827]">
              No matching dishes found
            </h2>
            <p className="text-sm text-[#64748B]">
              {menus.length === 0
                ? "This outlet has not published a digital menu yet."
                : "Try clearing your search or dietary filters."}
            </p>
            {(searchQuery || dietFilter !== "all" || availableOnly) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setDietFilter("all");
                  setAvailableOnly(false);
                }}
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {filteredCategories.map((category) => (
              <section
                key={category.id}
                id={`cat-${category.id}`}
                className="scroll-mt-36 space-y-3"
              >
                <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-2">
                  <div>
                    <h2 className="text-lg font-bold text-[#111827]">
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="text-xs text-[#64748B]">
                        {category.description}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">
                    {category.items.length} item
                    {category.items.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {category.items.map((item) => {
                    const price = getEffectiveItemPrice(item);
                    const hasDiscount =
                      !item.use_variant_pricing &&
                      item.discounted_price !== null &&
                      Number(item.discounted_price) < Number(item.base_price);
                    const isVeg =
                      hasTag(item, "veg") ||
                      hasTag(item, "vegetarian") ||
                      hasTag(item, "vegan");
                    const isNonVeg =
                      hasTag(item, "non_veg") ||
                      hasTag(item, "non-vegetarian");

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-sm",
                          !item.is_orderable && "opacity-65"
                        )}
                      >
                        <div className="flex min-w-0 flex-1 flex-col justify-between space-y-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              {isVeg && (
                                <span
                                  title="Vegetarian"
                                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-emerald-600"
                                >
                                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                                </span>
                              )}
                              {isNonVeg && (
                                <span
                                  title="Non-Vegetarian"
                                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-rose-600"
                                >
                                  <span className="h-2 w-2 rounded-full bg-rose-600" />
                                </span>
                              )}
                              {hasTag(item, "bestseller") && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  Bestseller
                                </span>
                              )}
                              {hasTag(item, "spicy") && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                  <Flame className="h-2.5 w-2.5" />
                                  Spicy
                                </span>
                              )}
                            </div>

                            <h3 className="font-semibold text-[#111827] leading-snug">
                              {item.name}
                            </h3>

                            {item.short_description && (
                              <p className="line-clamp-2 text-xs text-[#64748B]">
                                {item.short_description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-bold text-[#111827]">
                                {item.use_variant_pricing &&
                                item.variants.length > 0
                                  ? `From ${formatMoney(price, settings.currency)}`
                                  : formatMoney(price, settings.currency)}
                              </span>
                              {hasDiscount && (
                                <span className="text-xs text-[#94A3B8] line-through">
                                  {formatMoney(
                                    Number(item.base_price),
                                    settings.currency
                                  )}
                                </span>
                              )}
                            </div>

                            {item.is_orderable ? (
                              <Button
                                size="sm"
                                disabled={!is_open_now}
                                onClick={() => openCustomise(item)}
                                className="h-8 rounded-lg bg-[#FFF1F3] px-3 text-xs font-semibold text-[#E62E4D] hover:bg-[#E62E4D] hover:text-white border border-[#FECDD3]"
                              >
                                <Plus className="mr-1 h-3.5 w-3.5" />
                                {item.variants.length > 0 ||
                                item.modifier_groups.length > 0
                                  ? "Customise"
                                  : "Add"}
                              </Button>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="text-[11px] font-medium"
                              >
                                Unavailable
                              </Badge>
                            )}
                          </div>
                        </div>

                        {item.image_url && (
                          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F1F5F9]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image_url}
                              alt={item.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Floating Bottom Cart Bar */}
      {cartSummary.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7EB] bg-white/95 px-4 py-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex flex-1 items-center justify-between rounded-xl bg-[#E62E4D] px-4 py-3 text-white shadow-sm transition-colors hover:bg-[#D12240]"
            >
              <div className="flex items-center gap-2.5 text-left">
                <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-white/20 px-1.5 text-xs font-bold">
                  {cartSummary.count}
                </span>
                <div>
                  <p className="text-xs font-medium text-white/85">
                    Table {table.table_number}
                  </p>
                  <p className="text-sm font-bold">
                    {formatMoney(cartSummary.total, settings.currency)}
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold">View Cart &rarr;</span>
            </button>
          </div>
        </div>
      )}

      {/* Item Customisation Modal */}
      <Dialog
        open={Boolean(customisingItem)}
        onOpenChange={(open) => {
          if (!open) {
            setCustomisingItem(null);
            setEditingCartKey(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {customisingItem && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-bold">
                  {customisingItem.name}
                </DialogTitle>
                <DialogDescription>
                  {customisingItem.detailed_description ||
                    customisingItem.short_description ||
                    "Customise your dish before adding to cart."}
                </DialogDescription>
              </DialogHeader>

              {customisingItem.image_url && (
                <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customisingItem.image_url}
                    alt={customisingItem.name}
                    className="h-44 w-full object-cover"
                  />
                </div>
              )}

              {/* Metadata chips */}
              <div className="flex flex-wrap gap-2 text-xs text-[#64748B]">
                {customisingItem.prep_time_minutes && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-1">
                    <Clock className="h-3 w-3" />
                    {customisingItem.prep_time_minutes} mins
                  </span>
                )}
                {customisingItem.serving_size && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-1">
                    {customisingItem.serving_size}
                  </span>
                )}
                {customisingItem.calories && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-1">
                    {customisingItem.calories} kcal
                  </span>
                )}
                {customisingItem.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700"
                  >
                    <Leaf className="h-3 w-3" />
                    {t}
                  </span>
                ))}
              </div>

              {customisingItem.allergen_info && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>Allergens: {customisingItem.allergen_info}</span>
                </div>
              )}

              {/* Variants */}
              {customisingItem.variants.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">
                      Choose Size / Option
                    </Label>
                    <Badge variant="secondary" className="text-[11px]">
                      Required
                    </Badge>
                  </div>
                  <div className="grid gap-2">
                    {customisingItem.variants.map((variant) => {
                      const active = selectedVariantId === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={cn(
                            "flex items-center justify-between rounded-xl border p-3 text-left text-sm transition-colors",
                            active
                              ? "border-[#E62E4D] bg-[#FFF1F3]"
                              : "border-[#E5E7EB] hover:bg-[#F8FAFC]"
                          )}
                        >
                          <span className="font-medium">{variant.name}</span>
                          <span className="font-semibold">
                            {formatMoney(Number(variant.price), settings.currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Modifier Groups */}
              {customisingItem.modifier_groups.map((group) => {
                const effectiveMin =
                  group.is_required && group.min_selections === 0
                    ? 1
                    : group.min_selections;
                return (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-semibold">
                          {group.name}
                        </Label>
                        <p className="text-xs text-[#64748B]">
                          {effectiveMin > 0
                            ? `Select ${effectiveMin} to ${group.max_selections}`
                            : `Optional (up to ${group.max_selections})`}
                        </p>
                      </div>
                      {effectiveMin > 0 && (
                        <Badge variant="secondary" className="text-[11px]">
                          Required
                        </Badge>
                      )}
                    </div>
                    <div className="grid gap-2">
                      {group.options.map((opt) => {
                        const checked = selectedModIds.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              toggleModifierOption(
                                group.id,
                                opt.id,
                                group.max_selections
                              )
                            }
                            className={cn(
                              "flex items-center justify-between rounded-xl border p-3 text-left text-sm transition-colors",
                              checked
                                ? "border-[#E62E4D] bg-[#FFF1F3]"
                                : "border-[#E5E7EB] hover:bg-[#F8FAFC]"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  "flex h-4 w-4 items-center justify-center rounded border",
                                  checked
                                    ? "border-[#E62E4D] bg-[#E62E4D] text-white"
                                    : "border-[#CBD5E1]"
                                )}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                              <span className="font-medium">{opt.name}</span>
                            </div>
                            <span className="text-xs font-semibold text-[#475569]">
                              {Number(opt.price) > 0
                                ? `+${formatMoney(Number(opt.price), settings.currency)}`
                                : "Included"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Special instructions */}
              <div className="space-y-1.5">
                <Label htmlFor="item-notes" className="text-xs font-semibold">
                  Special instructions (optional)
                </Label>
                <textarea
                  id="item-notes"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="E.g. less spicy, no onions, extra crispy..."
                  maxLength={300}
                  rows={2}
                  className="flex w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#E62E4D]/25 focus:border-[#E62E4D]"
                />
              </div>

              {/* Quantity & Add button */}
              <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
                <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] p-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setItemQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <span className="w-6 text-center text-sm font-bold">
                    {itemQuantity}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setItemQuantity((q) => Math.min(99, q + 1))}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <Button
                  type="button"
                  onClick={handleSaveToCart}
                  className="flex-1 bg-[#E62E4D] text-white hover:bg-[#D12240]"
                >
                  {editingCartKey ? "Update Item" : "Add to Cart"} •{" "}
                  {formatMoney(customisingTotal, settings.currency)}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cart Drawer Modal */}
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Your Table Cart</span>
              {cartItems.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-rose-600 hover:text-rose-700"
                  onClick={() => {
                    clearCart();
                    toast.success("Cart cleared");
                  }}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </DialogTitle>
            <DialogDescription>
              {table.outlet_name} • Table {table.table_number}
            </DialogDescription>
          </DialogHeader>

          {cartItems.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <ShoppingBag className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <p className="text-sm font-medium text-[#111827]">
                Your cart is empty
              </p>
              <p className="text-xs text-[#64748B]">
                Add dishes from the menu to place your order.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="divide-y divide-[#E5E7EB]">
                {cartItems.map((line) => {
                  const modSum = line.modifiers.reduce(
                    (s, m) => s + Number(m.price),
                    0
                  );
                  const lineTotal =
                    (Number(line.unitPrice) + modSum) * line.quantity;
                  const sourceItem = findMenuItemById(line.menuItemId);

                  return (
                    <div key={line.cartKey} className="py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#111827]">
                            {line.name}
                          </p>
                          {line.variantName && (
                            <p className="text-xs text-[#64748B]">
                              Option: {line.variantName}
                            </p>
                          )}
                          {line.modifiers.length > 0 && (
                            <p className="text-xs text-[#64748B]">
                              Add-ons:{" "}
                              {line.modifiers
                                .map((m) => m.optionName)
                                .join(", ")}
                            </p>
                          )}
                          {line.specialInstructions && (
                            <p className="text-xs italic text-[#64748B]">
                              Note: {line.specialInstructions}
                            </p>
                          )}
                        </div>
                        <p className="text-sm font-semibold">
                          {formatMoney(lineTotal, settings.currency)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        {sourceItem ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCartOpen(false);
                              openCustomise(sourceItem, line);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#E62E4D] hover:underline"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(line.cartKey, -1)}
                            className="p-1 text-[#64748B] hover:text-[#111827]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(line.cartKey, 1)}
                            className="p-1 text-[#64748B] hover:text-[#111827]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-sm space-y-1.5">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>
                    {formatMoney(cartSummary.subtotal, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>
                    {settings.tax_label} ({settings.tax_percentage}%)
                  </span>
                  <span>
                    {formatMoney(cartSummary.taxAmount, settings.currency)}
                  </span>
                </div>
                {settings.service_charge_enabled && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>
                      Service Charge ({settings.service_charge_percentage}%)
                    </span>
                    <span>
                      {formatMoney(
                        cartSummary.serviceAmount,
                        settings.currency
                      )}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5E7EB] pt-2 font-bold text-[#111827]">
                  <span>Estimated Total</span>
                  <span>{formatMoney(cartSummary.total, settings.currency)}</span>
                </div>
              </div>

              <Button
                asChild
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
                disabled={!is_open_now}
              >
                <Link href={`/menu/${qrToken}/checkout`}>
                  Proceed to Checkout &rarr;
                </Link>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Service Requests Modal */}
      <Dialog open={serviceOpen} onOpenChange={setServiceOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Table {table.table_number} Service</DialogTitle>
            <DialogDescription>
              Send a quick request directly to the {table.outlet_name} team.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="service-notes" className="text-xs font-medium">
                Optional note
              </Label>
              <Input
                id="service-notes"
                value={serviceNotes}
                onChange={(e) => setServiceNotes(e.target.value)}
                placeholder="E.g. extra napkins, high chair, UPI bill..."
                maxLength={200}
              />
            </div>

            <div className="grid gap-2">
              {SERVICE_REQUEST_META.map((req) => (
                <Button
                  key={req.type}
                  type="button"
                  variant="outline"
                  disabled={sendingService !== null}
                  onClick={() => handleServiceRequest(req.type)}
                  className="h-auto justify-between px-4 py-3 text-left"
                >
                  <div>
                    <p className="text-sm font-semibold">{req.label}</p>
                    <p className="text-xs text-[#64748B]">{req.description}</p>
                  </div>
                  <Bell className="h-4 w-4 shrink-0 text-[#E62E4D]" />
                </Button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Opening Hours Modal */}
      <Dialog open={hoursOpen} onOpenChange={setHoursOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{table.outlet_name} Hours</DialogTitle>
            <DialogDescription>
              {table.outlet_address || table.outlet_city || table.organisation_name}
            </DialogDescription>
          </DialogHeader>

          {business_hours.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              {table.opening_hours_summary || "Open daily"}
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB] text-sm">
              {business_hours.map((row) => (
                <div
                  key={row.day_of_week}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-medium">
                    {DAY_NAMES[row.day_of_week] ?? `Day ${row.day_of_week}`}
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {row.is_open && row.slots.length > 0
                      ? row.slots.map((s) => `${s.open} - ${s.close}`).join(", ")
                      : "Closed"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
