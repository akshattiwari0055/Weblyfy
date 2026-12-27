"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { BillingSettingsRecord } from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  createPosOrderAction,
  deleteHeldCartAction,
  holdPosCartAction,
} from "@/services/billing-actions";
import type { RestaurantOutlet } from "@/types/database";
import { PosShell } from "@/components/pos/pos-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PosMenuItem {
  id: string;
  category_id: string;
  name: string;
  image_url: string | null;
  base_price: number;
  discounted_price: number | null;
  use_variant_pricing: boolean;
  tags: string[];
  variants: Array<{ id: string; name: string; price: number }>;
  modifier_groups: Array<{
    id: string;
    name: string;
    is_required: boolean;
    min_selections: number;
    max_selections: number;
    options: Array<{ id: string; name: string; price: number }>;
  }>;
}

interface PosCartLine {
  key: string;
  menuItemId: string;
  name: string;
  variantId: string | null;
  variantName: string | null;
  unitPrice: number;
  modifierOptionIds: string[];
  modifierLabel: string;
  quantity: number;
  notes: string;
}

interface PosTerminalProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  categories: Array<{ id: string; name: string }>;
  items: PosMenuItem[];
  tables: Array<{ id: string; table_number: string; status: string }>;
  heldCarts: Array<{
    id: string;
    label: string;
    order_type: string;
    table_id: string | null;
    cart_payload: unknown;
    created_at: string;
  }>;
  settings: BillingSettingsRecord | null;
}

export function PosTerminal({
  outlet,
  outlets,
  staffName,
  isManager,
  categories,
  items,
  tables,
  heldCarts,
  settings,
}: PosTerminalProps) {
  const router = useRouter();
  const currency = settings?.default_currency ?? "INR";
  const taxRate = settings?.tax_percentage ?? 5;
  const serviceRate = settings?.service_charge_enabled
    ? settings.service_charge_percentage
    : 0;

  const [selectedCat, setSelectedCat] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [cart, setCart] = React.useState<PosCartLine[]>([]);
  const [orderType, setOrderType] = React.useState<
    "dine_in" | "takeaway" | "delivery"
  >("dine_in");
  const [tableId, setTableId] = React.useState(tables[0]?.id ?? "");
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [orderNotes, setOrderNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // Variant / modifier picker dialog
  const [customItem, setCustomItem] = React.useState<PosMenuItem | null>(null);
  const [variantId, setVariantId] = React.useState<string | null>(null);
  const [modIds, setModIds] = React.useState<string[]>([]);
  const [itemNote, setItemNote] = React.useState("");

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (selectedCat !== "all" && it.category_id !== selectedCat) return false;
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, selectedCat]);

  const totals = React.useMemo(() => {
    const subtotal = cart.reduce(
      (s, line) => s + line.unitPrice * line.quantity,
      0
    );
    const tax = Number(((subtotal * taxRate) / 100).toFixed(2));
    const service = Number(((subtotal * serviceRate) / 100).toFixed(2));
    return {
      subtotal,
      tax,
      service,
      grandTotal: subtotal + tax + service,
    };
  }, [cart, serviceRate, taxRate]);

  function quickAddItem(item: PosMenuItem) {
    if (item.variants.length > 0 || item.modifier_groups.length > 0) {
      setCustomItem(item);
      setVariantId(item.variants[0]?.id ?? null);
      setModIds([]);
      setItemNote("");
      return;
    }

    const price = Number(item.discounted_price ?? item.base_price);
    const key = `${item.id}::base::`;
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          variantId: null,
          variantName: null,
          unitPrice: price,
          modifierOptionIds: [],
          modifierLabel: "",
          quantity: 1,
          notes: "",
        },
      ];
    });
  }

  function addCustomItemToCart() {
    if (!customItem) return;
    const v = customItem.variants.find((x) => x.id === variantId);
    const base = v
      ? Number(v.price)
      : Number(customItem.discounted_price ?? customItem.base_price);

    let modTotal = 0;
    const modNames: string[] = [];
    for (const grp of customItem.modifier_groups) {
      for (const opt of grp.options) {
        if (modIds.includes(opt.id)) {
          modTotal += Number(opt.price);
          modNames.push(opt.name);
        }
      }
    }

    const key = `${customItem.id}::${v?.id ?? "base"}::${[...modIds].sort().join(",")}::${itemNote.trim()}`;
    setCart((prev) => [
      ...prev,
      {
        key: `${key}-${prev.length}`,
        menuItemId: customItem.id,
        name: customItem.name,
        variantId: v?.id ?? null,
        variantName: v?.name ?? null,
        unitPrice: base + modTotal,
        modifierOptionIds: modIds,
        modifierLabel: modNames.join(", "),
        quantity: 1,
        notes: itemNote.trim(),
      },
    ]);
    setCustomItem(null);
  }

  function updateQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.key === key ? { ...l, quantity: Math.max(0, l.quantity + delta) } : l
        )
        .filter((l) => l.quantity > 0)
    );
  }

  async function handleHoldCart() {
    if (cart.length === 0) return;
    const label =
      orderType === "dine_in"
        ? `Table ${tables.find((t) => t.id === tableId)?.table_number ?? ""}`
        : customerName || "Takeaway";
    const res = await holdPosCartAction({
      outletId: outlet.id,
      tableId: orderType === "dine_in" ? tableId : null,
      orderType,
      label,
      cartPayload: cart,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setCart([]);
    toast.success("Order placed on hold.");
    router.refresh();
  }

  async function handleResumeHeld(held: PosTerminalProps["heldCarts"][number]) {
    if (Array.isArray(held.cart_payload)) {
      setCart(held.cart_payload as PosCartLine[]);
      setOrderType(
        (held.order_type as "dine_in" | "takeaway" | "delivery") || "dine_in"
      );
      if (held.table_id) setTableId(held.table_id);
      await deleteHeldCartAction(held.id);
      toast.success("Held order resumed.");
      router.refresh();
    }
  }

  async function handleSubmitOrder(goToCheckout: boolean) {
    if (cart.length === 0 || submitting) return;
    if (orderType === "dine_in" && !tableId) {
      toast.error("Please select a table for dine-in.");
      return;
    }

    setSubmitting(true);
    const idempotencyKey =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `pos-${Date.now()}`;

    const res = await createPosOrderAction({
      outletId: outlet.id,
      orderType,
      tableId: orderType === "dine_in" ? tableId : null,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      specialInstructions: orderNotes.trim() || undefined,
      idempotencyKey,
      items: cart.map((l) => ({
        menu_item_id: l.menuItemId,
        variant_id: l.variantId,
        modifier_option_ids: l.modifierOptionIds,
        quantity: l.quantity,
        special_instructions: l.notes || undefined,
      })),
    });
    setSubmitting(false);

    if (res.error || !res.orderId) {
      toast.error(res.error ?? "Failed to create order.");
      return;
    }

    setCart([]);
    toast.success(`Order ${res.orderNumber} sent to kitchen!`);
    if (goToCheckout) {
      const emailParam = customerEmail.trim()
        ? `&email=${encodeURIComponent(customerEmail.trim())}`
        : "";
      router.push(`/pos/checkout/${res.orderId}?outlet=${outlet.id}${emailParam}`);
    } else {
      router.refresh();
    }
  }

  return (
    <PosShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: Categories & Menu Items */}
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 lg:col-span-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu items..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCat("all")}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                selectedCat === "all"
                  ? "bg-[#E62E4D] text-white"
                  : "bg-muted text-muted-foreground"
              )}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                  selectedCat === cat.id
                    ? "bg-[#E62E4D] text-white"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid max-h-[64vh] gap-2.5 overflow-y-auto sm:grid-cols-2">
            {filteredItems.map((item) => {
              const price =
                item.use_variant_pricing && item.variants.length > 0
                  ? Math.min(...item.variants.map((v) => v.price))
                  : Number(item.discounted_price ?? item.base_price);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => quickAddItem(item)}
                  className="flex flex-col justify-between rounded-xl border border-border bg-background p-3 text-left transition-colors hover:border-[#E62E4D]/60"
                >
                  <div>
                    <p className="font-semibold text-sm line-clamp-1">
                      {item.name}
                    </p>
                    {item.variants.length > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        {item.variants.length} options
                      </p>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-sm font-bold text-[#E62E4D]">
                    {formatMoney(price, currency)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* CENTER PANEL: Current Cart & Held Orders */}
        <section className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 lg:col-span-4 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#E62E4D]" />
                <h2 className="text-sm font-bold">Current Order ({cart.length})</h2>
              </div>
              {cart.length > 0 && (
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleHoldCart()}
                    className="h-7 text-xs"
                  >
                    <PauseCircle className="mr-1 h-3.5 w-3.5" />
                    Hold
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setCart([])}
                    className="h-7 text-xs text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                Tap items on the left to build an order.
              </div>
            ) : (
              <div className="max-h-[46vh] divide-y divide-border overflow-y-auto">
                {cart.map((line) => (
                  <div
                    key={line.key}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{line.name}</p>
                      {line.variantName && (
                        <p className="text-[11px] text-muted-foreground">
                          {line.variantName}
                        </p>
                      )}
                      {line.modifierLabel && (
                        <p className="text-[11px] text-muted-foreground">
                          + {line.modifierLabel}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(line.key, -1)}
                        className="rounded border border-border p-1"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-mono text-xs font-bold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(line.key, 1)}
                        className="rounded border border-border p-1"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="w-20 text-right font-mono text-xs font-semibold">
                      {formatMoney(line.unitPrice * line.quantity, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {heldCarts.length > 0 && (
            <div className="border-t border-border pt-3 space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Held Orders ({heldCarts.length})
              </p>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {heldCarts.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium">{h.label}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleResumeHeld(h)}
                      className="h-6 text-xs text-[#E62E4D]"
                    >
                      <PlayCircle className="mr-1 h-3.5 w-3.5" />
                      Resume
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Table, Customer, Totals & Checkout */}
        <section className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 lg:col-span-3 space-y-4">
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border p-1 bg-muted/40">
              {(["dine_in", "takeaway", "delivery"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOrderType(t)}
                  className={cn(
                    "rounded-md py-1.5 text-xs font-semibold capitalize",
                    orderType === t
                      ? "bg-[#E62E4D] text-white"
                      : "text-muted-foreground"
                  )}
                >
                  {t.replace("_", " ")}
                </button>
              ))}
            </div>

            {orderType === "dine_in" && (
              <div className="space-y-1">
                <Label className="text-xs">Table</Label>
                <select
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
                >
                  <option value="">Select table...</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Table {t.table_number} ({t.status})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="h-8 text-xs"
              />
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="h-8 text-xs"
              />
              <Input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Customer Gmail / email (optional)"
                className="h-8 text-xs"
              />
              <Input
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Kitchen / order notes"
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatMoney(totals.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>
                  {settings?.tax_label ?? "GST"} ({taxRate}%)
                </span>
                <span>{formatMoney(totals.tax, currency)}</span>
              </div>
              {serviceRate > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Service Charge ({serviceRate}%)</span>
                  <span>{formatMoney(totals.service, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                <span>Total</span>
                <span>{formatMoney(totals.grandTotal, currency)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                disabled={cart.length === 0 || submitting}
                onClick={() => void handleSubmitOrder(true)}
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                {submitting ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                )}
                Save &amp; Checkout
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={cart.length === 0 || submitting}
                onClick={() => void handleSubmitOrder(false)}
                className="w-full text-xs"
              >
                Send to Kitchen Only
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Item Variant/Modifier Modal */}
      <Dialog
        open={Boolean(customItem)}
        onOpenChange={(open) => {
          if (!open) setCustomItem(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{customItem?.name}</DialogTitle>
          </DialogHeader>
          {customItem && (
            <div className="space-y-4">
              {customItem.variants.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Variant</Label>
                  <div className="grid gap-1.5">
                    {customItem.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVariantId(v.id)}
                        className={cn(
                          "flex justify-between rounded-lg border p-2.5 text-sm",
                          variantId === v.id
                            ? "border-[#E62E4D] bg-[#E62E4D]/10"
                            : "border-border"
                        )}
                      >
                        <span>{v.name}</span>
                        <span className="font-semibold">
                          {formatMoney(v.price, currency)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {customItem.modifier_groups.map((grp) => (
                <div key={grp.id} className="space-y-1.5">
                  <Label className="text-xs">{grp.name}</Label>
                  <div className="grid gap-1.5">
                    {grp.options.map((opt) => {
                      const active = modIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setModIds((prev) =>
                              active
                                ? prev.filter((x) => x !== opt.id)
                                : [...prev, opt.id]
                            )
                          }
                          className={cn(
                            "flex justify-between rounded-lg border p-2 text-xs",
                            active
                              ? "border-[#E62E4D] bg-[#E62E4D]/10"
                              : "border-border"
                          )}
                        >
                          <span>{opt.name}</span>
                          <Badge variant="outline">
                            +{formatMoney(opt.price, currency)}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <Input
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="Special instructions..."
              />

              <Button
                type="button"
                onClick={addCustomItemToCart}
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                Add to Order
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PosShell>
  );
}
