"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildTableSignature,
  formatMoney,
  type PublicMenuPayload,
} from "@/constants/ordering";
import { useTableCart } from "@/lib/utils/cart-storage";
import { placePublicOrderAction } from "@/services/ordering-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CheckoutView({
  qrToken,
  payload,
}: {
  qrToken: string;
  payload: PublicMenuPayload;
}) {
  const router = useRouter();
  const { table, settings, is_open_now } = payload;
  const tableSignature = React.useMemo(
    () => buildTableSignature(table),
    [table]
  );
  const { items: cartItems, clear: clearCart } = useTableCart(
    qrToken,
    tableSignature
  );

  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [specialInstructions, setSpecialInstructions] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Stable idempotency key per checkout session to prevent duplicate orders
  const [idempotencyKey] = React.useState(() =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const summary = React.useMemo(() => {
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
    return { subtotal, taxAmount, serviceAmount, total };
  }, [cartItems, settings]);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cartItems.length === 0 || isSubmitting) return;

    if (
      settings.require_customer_name &&
      customerName.trim().length < 2
    ) {
      setErrorMessage("Please enter your name to place this order.");
      return;
    }
    if (
      settings.require_customer_phone &&
      customerPhone.trim().length < 6
    ) {
      setErrorMessage("Please enter a valid mobile number.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    const result = await placePublicOrderAction({
      qrToken,
      idempotencyKey,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      specialInstructions: specialInstructions.trim() || undefined,
      items: cartItems.map((line) => ({
        menu_item_id: line.menuItemId,
        variant_id: line.variantId,
        modifier_option_ids: line.modifiers.map((m) => m.optionId),
        quantity: line.quantity,
        special_instructions: line.specialInstructions || undefined,
      })),
    });

    if (!result.success || !result.orderToken) {
      setIsSubmitting(false);
      setErrorMessage(result.error ?? "Unable to place order.");
      toast.error(result.error ?? "Unable to place order.");
      return;
    }

    try {
      const storageKey = `weblyfy_table_orders_${qrToken}`;
      const existingRaw = window.localStorage.getItem(storageKey);
      const existing = existingRaw
        ? (JSON.parse(existingRaw) as Array<{ orderToken: string; orderNumber: string; placedAt: string }>)
        : [];
      const updated = [
        {
          orderToken: result.orderToken,
          orderNumber: result.orderNumber ?? "ORDER",
          placedAt: new Date().toISOString(),
        },
        ...existing.filter((o) => o.orderToken !== result.orderToken),
      ].slice(0, 5);
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
      window.localStorage.setItem("weblyfy_last_qr_token", qrToken);
    } catch {
      // Ignore storage quota errors
    }

    clearCart();
    toast.success(`Order ${result.orderNumber} placed!`);
    router.replace(`/order/${result.orderToken}`);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] pb-12">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5">
          <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
            <Link href={`/menu/${qrToken}`}>
              <ArrowLeft className="h-4 w-4" />
              Back to Menu
            </Link>
          </Button>
          <Badge className="bg-[#FFF1F3] text-[#E62E4D] hover:bg-[#FFF1F3] border border-[#FECDD3] font-mono">
            Table {table.table_number}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#E62E4D]">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#111827]">
              Review &amp; Place Order
            </h1>
            <p className="text-xs text-[#64748B]">
              {table.outlet_name} • {table.section_name} • Table{" "}
              {table.table_number}
            </p>
          </div>
        </div>

        {!is_open_now && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Outlet is currently closed</p>
              <p className="text-xs text-rose-700">
                Orders cannot be submitted while the outlet is closed.
              </p>
            </div>
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center space-y-4">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#94A3B8]" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Your cart is empty</h2>
              <p className="text-sm text-[#64748B]">
                Add dishes from the menu before checking out.
              </p>
            </div>
            <Button asChild className="bg-[#E62E4D] text-white hover:bg-[#D12240]">
              <Link href={`/menu/${qrToken}`}>Browse Menu</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            {/* Order Summary */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
                Order Summary
              </h2>
              <div className="divide-y divide-[#E5E7EB]">
                {cartItems.map((line) => {
                  const modSum = line.modifiers.reduce(
                    (s, m) => s + Number(m.price),
                    0
                  );
                  const lineTotal =
                    (Number(line.unitPrice) + modSum) * line.quantity;
                  return (
                    <div
                      key={line.cartKey}
                      className="flex items-start justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-semibold text-[#111827]">
                          {line.quantity} &times; {line.name}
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
                      <span className="shrink-0 font-semibold">
                        {formatMoney(lineTotal, settings.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3 text-sm">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>{formatMoney(summary.subtotal, settings.currency)}</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>
                    {settings.tax_label} ({settings.tax_percentage}%)
                  </span>
                  <span>{formatMoney(summary.taxAmount, settings.currency)}</span>
                </div>
                {settings.service_charge_enabled && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>
                      Service Charge ({settings.service_charge_percentage}%)
                    </span>
                    <span>
                      {formatMoney(summary.serviceAmount, settings.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold text-[#111827]">
                  <span>Total Payable</span>
                  <span>{formatMoney(summary.total, settings.currency)}</span>
                </div>
              </div>
            </section>

            {/* Customer Details */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
                  Your Details
                </h2>
                <p className="text-xs text-[#64748B]">
                  No account required.{" "}
                  {settings.require_customer_name ||
                  settings.require_customer_phone
                    ? "Required fields are marked."
                    : "Optional details help our staff serve you faster."}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="customer-name">
                    Name{settings.require_customer_name ? " *" : " (optional)"}
                  </Label>
                  <Input
                    id="customer-name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="E.g. Aarav"
                    required={settings.require_customer_name}
                    maxLength={100}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="customer-phone">
                    Mobile Number
                    {settings.require_customer_phone ? " *" : " (optional)"}
                  </Label>
                  <Input
                    id="customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required={settings.require_customer_phone}
                    maxLength={20}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="order-notes">
                  Kitchen / Table Instructions (optional)
                </Label>
                <textarea
                  id="order-notes"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Any allergies, cutlery requests, or serving preferences..."
                  maxLength={500}
                  rows={2}
                  className="flex w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#E62E4D]/25 focus:border-[#E62E4D]"
                />
              </div>
            </section>

            {errorMessage && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={!is_open_now || isSubmitting}
              className="h-12 w-full rounded-xl bg-[#E62E4D] text-base font-semibold text-white hover:bg-[#D12240]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Placing Order...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Place Order • {formatMoney(summary.total, settings.currency)}
                </>
              )}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
