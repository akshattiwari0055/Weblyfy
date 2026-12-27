"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import type { PublicBusinessPagePayload } from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  clearLiteCart,
  computeLiteCartTotals,
  readLiteCart,
  type LiteCartItem,
} from "@/lib/utils/lite-cart";
import {
  placeLiteStorefrontOrderAction,
  verifyLiteRazorpayPaymentAction,
} from "@/services/lite-ordering-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function LiteCheckoutView({
  business,
  onlineGatewayConfigured,
}: {
  business: PublicBusinessPagePayload;
  onlineGatewayConfigured: boolean;
}) {
  const router = useRouter();
  const f = business.fulfilment;

  const availableFulfilments = React.useMemo(() => {
    const list: Array<"pickup" | "delivery" | "dine_in"> = [];
    if (f?.pickup_enabled ?? true) list.push("pickup");
    if (f?.delivery_enabled) list.push("delivery");
    if (f?.dine_in_enabled) list.push("dine_in");
    if (list.length === 0) list.push("pickup");
    return list;
  }, [f]);

  const [cart, setCart] = React.useState<LiteCartItem[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [fulfilmentType, setFulfilmentType] = React.useState<
    "pickup" | "delivery" | "dine_in"
  >(availableFulfilments[0]);
  const [paymentMethod, setPaymentMethod] = React.useState<
    "pay_at_shop" | "cod" | "online"
  >(f?.pay_at_shop_enabled ?? true ? "pay_at_shop" : "cod");

  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [specialInstructions, setSpecialInstructions] = React.useState("");
  const [wantsPacking, setWantsPacking] = React.useState(false);
  const [address, setAddress] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [city, setCity] = React.useState(business.city ?? "");
  const [postalCode, setPostalCode] = React.useState("");
  const [deliveryInstructions, setDeliveryInstructions] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const idempotencyKeyRef = React.useRef<string>("");

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      setCart(readLiteCart(business.slug));
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [business.slug]);

  const packingCharge = Number(f?.packing_charge ?? 0);
  const totals = computeLiteCartTotals({
    items: cart,
    taxPercentage: f?.tax_percentage ?? 0,
    fulfilmentType,
    deliveryFee: f?.delivery_fee ?? 0,
    freeDeliveryAbove: f?.free_delivery_above ?? null,
    wantsPacking,
    packingCharge,
  });

  const onlineAvailable =
    Boolean(f?.online_payment_enabled) && onlineGatewayConfigured;

  async function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (window.Razorpay) return true;
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `wl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    setSubmitting(true);
    try {
      const res = await placeLiteStorefrontOrderAction({
        businessSlug: business.slug,
        idempotencyKey: idempotencyKeyRef.current,
        fulfilmentType,
        paymentMethod,
        customerName,
        customerPhone,
        customerEmail,
        specialInstructions,
        wantsPacking,
        deliveryAddress:
          fulfilmentType === "delivery"
            ? {
                address,
                landmark,
                city,
                postalCode,
                instructions: deliveryInstructions,
              }
            : undefined,
        items: cart.map((c) => ({
          itemId: c.itemId,
          variantId: c.variantId,
          modifierOptionIds: c.modifierOptionIds,
          quantity: c.quantity,
          instructions: c.instructions,
        })),
      });

      if (!res.success) {
        toast.error(res.error);
        setSubmitting(false);
        return;
      }

      if (res.requiresOnlinePayment && res.razorpayOrderId && res.razorpayKeyId) {
        const scriptOk = await loadRazorpayScript();
        if (!scriptOk || !window.Razorpay) {
          toast.error("Could not load Razorpay checkout. Your order is saved as pending payment.");
          clearLiteCart(business.slug);
          router.push(`/b/${business.slug}/order/${res.orderToken}`);
          return;
        }

        const rzp = new window.Razorpay({
          key: res.razorpayKeyId,
          amount: res.amountPaise,
          currency: res.currency || "INR",
          name: business.name,
          description: `Order ${res.orderNumber}`,
          order_id: res.razorpayOrderId,
          prefill: {
            name: customerName,
            contact: customerPhone,
            email: customerEmail || undefined,
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verify = await verifyLiteRazorpayPaymentAction({
              orderToken: res.orderToken,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            if (verify.success) {
              toast.success("Payment verified & order confirmed!");
            } else {
              toast.warning(
                "Payment is awaiting webhook verification. Check your order status."
              );
            }
            clearLiteCart(business.slug);
            router.push(`/b/${business.slug}/order/${res.orderToken}`);
          },
          modal: {
            ondismiss: () => {
              toast.info("Payment was not completed.");
              setSubmitting(false);
            },
          },
        });
        rzp.open();
        return;
      }

      clearLiteCart(business.slug);
      toast.success(`Order ${res.orderNumber} placed!`);
      router.push(`/b/${business.slug}/order/${res.orderToken}`);
    } catch {
      toast.error("Something went wrong placing your order.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${business.slug}/cart`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>
          <span className="text-xs font-semibold text-[#64748B]">{business.name}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="mb-5 text-xl font-bold text-[#111827]">Checkout</h1>

        {!loaded ? (
          <div className="h-40 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white" />
        ) : cart.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#111827]">Your cart is empty</p>
            <Button asChild size="sm">
              <Link href={`/b/${business.slug}`}>Back to {business.name}</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Fulfilment Option */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#111827]">
                Choose How You Want Your Order
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(f?.pickup_enabled ?? true) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setFulfilmentType("pickup");
                        setWantsPacking(false);
                      }}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition",
                        fulfilmentType === "pickup" && !wantsPacking
                          ? "border-[#E62E4D] bg-[#FFF1F3] text-[#111827] ring-1 ring-[#E62E4D]"
                          : "border-[#E5E7EB] text-[#64748B] hover:border-[#CBD5E1]"
                      )}
                    >
                      <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#E62E4D]" />
                      <div>
                        <p className="text-xs font-bold text-[#111827]">Eat at Shop</p>
                        <p className="text-[11px] text-[#64748B]">
                          Have it here • No packing fee
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFulfilmentType("pickup");
                        setWantsPacking(true);
                      }}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition",
                        fulfilmentType === "pickup" && wantsPacking
                          ? "border-[#E62E4D] bg-[#FFF1F3] text-[#111827] ring-1 ring-[#E62E4D]"
                          : "border-[#E5E7EB] text-[#64748B] hover:border-[#CBD5E1]"
                      )}
                    >
                      <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#E62E4D]" />
                      <div>
                        <p className="text-xs font-bold text-[#111827]">
                          Takeaway (Packing)
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {packingCharge > 0
                            ? `Packed to go • +${formatMoney(packingCharge)} packing`
                            : "Packed to go"}
                        </p>
                      </div>
                    </button>
                  </>
                )}

                {f?.delivery_enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setFulfilmentType("delivery");
                      setWantsPacking(packingCharge > 0);
                    }}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition",
                      fulfilmentType === "delivery"
                        ? "border-[#E62E4D] bg-[#FFF1F3] text-[#111827] ring-1 ring-[#E62E4D]"
                        : "border-[#E5E7EB] text-[#64748B] hover:border-[#CBD5E1]"
                    )}
                  >
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#E62E4D]" />
                    <div>
                      <p className="text-xs font-bold text-[#111827]">Local Delivery</p>
                      <p className="text-[11px] text-[#64748B]">
                        {packingCharge > 0
                          ? `Delivered • +${formatMoney(packingCharge)} packing`
                          : "Delivered to your address"}
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {fulfilmentType === "pickup" && (
                <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#475569] space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold text-[#111827]">
                    <Clock className="h-3.5 w-3.5" />
                    Estimated preparation: ~{f?.estimated_prep_minutes ?? 20} mins
                  </p>
                  {f?.pickup_instructions && <p>{f.pickup_instructions}</p>}
                </div>
              )}
            </section>

            {/* Customer Info */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#111827]">
                  Contact Details <span className="font-normal text-[#64748B]">(Optional)</span>
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Full Name (Optional)</Label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name (optional)"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Mobile Number (Optional)</Label>
                  <Input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210 (optional)"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Gmail / Email (Optional)</Label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@gmail.com (optional)"
                />
              </div>
            </section>

            {/* Delivery Address */}
            {fulfilmentType === "delivery" && (
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#E62E4D]" />
                    Delivery Address
                  </h2>
                  {((f?.service_area_cities?.length ?? 0) > 0 ||
                    (f?.service_area_postal_codes?.length ?? 0) > 0) && (
                    <span className="text-[11px] text-[#64748B]">
                      Service area checked at checkout
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Full Address *</Label>
                  <Textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Flat / House No., Building, Street"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Landmark</Label>
                    <Input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near Main Market"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>City *</Label>
                    <Input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Postal Code</Label>
                    <Input
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="110001"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Delivery Instructions</Label>
                  <Input
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                    placeholder="Call on arrival, leave at gate, etc."
                  />
                </div>
              </section>
            )}

            {/* Payment Method */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#111827]">Payment Method</h2>
              <div className="space-y-2">
                {(f?.pay_at_shop_enabled ?? true) && (
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <Store className="h-4 w-4 text-[#64748B]" />
                      Pay at Shop / UPI Scanner
                    </span>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "pay_at_shop"}
                      onChange={() => setPaymentMethod("pay_at_shop")}
                    />
                  </label>
                )}
                {(f?.cod_enabled ?? true) && fulfilmentType === "delivery" && (
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <Banknote className="h-4 w-4 text-[#64748B]" />
                      Cash on Delivery
                    </span>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                    />
                  </label>
                )}
                <label
                  className={cn(
                    "flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-sm",
                    onlineAvailable ? "cursor-pointer" : "opacity-55 cursor-not-allowed"
                  )}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <CreditCard className="h-4 w-4 text-[#64748B]" />
                    <span>
                      Online Payment (UPI / Card / NetBanking)
                      {!onlineAvailable && (
                        <span className="block text-[11px] font-normal text-[#64748B]">
                          Unavailable — not configured for this business
                        </span>
                      )}
                    </span>
                  </span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!onlineAvailable}
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                  />
                </label>
              </div>
            </section>

            {/* Notes & Order Summary */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <div className="space-y-1.5">
                <Label>Order Notes (optional)</Label>
                <Input
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Any notes for the business..."
                />
              </div>

              <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3 text-sm">
                <div className="flex justify-between text-[#64748B]">
                  <span>Items ({totals.itemCount})</span>
                  <span>{formatMoney(totals.subtotal)}</span>
                </div>
                {totals.taxPercentage > 0 && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>Tax ({totals.taxPercentage}%)</span>
                    <span>{formatMoney(totals.taxAmount)}</span>
                  </div>
                )}
                {fulfilmentType === "delivery" && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>Delivery Fee</span>
                    <span>
                      {totals.deliveryFee === 0
                        ? "Free"
                        : formatMoney(totals.deliveryFee)}
                    </span>
                  </div>
                )}
                {totals.packingFee > 0 && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>Packing Charge</span>
                    <span>{formatMoney(totals.packingFee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold text-[#111827]">
                  <span>Total Payable</span>
                  <span>{formatMoney(totals.total)}</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: business.accent_color }}
                className="h-12 w-full text-base font-bold text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Placing Order...
                  </>
                ) : paymentMethod === "online" ? (
                  `Pay ${formatMoney(totals.total)} & Place Order`
                ) : (
                  `Place Order • ${formatMoney(totals.total)}`
                )}
              </Button>

              <p className="flex items-center justify-center gap-1 text-[11px] text-[#64748B]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Prices and taxes are verified securely on the server.
              </p>
            </section>
          </form>
        )}
      </main>
    </div>
  );
}
