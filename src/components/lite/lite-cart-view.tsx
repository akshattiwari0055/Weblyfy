"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import type { PublicBusinessPagePayload } from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import {
  clearLiteCart,
  computeLiteCartTotals,
  readLiteCart,
  writeLiteCart,
  type LiteCartItem,
} from "@/lib/utils/lite-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LiteCartView({
  business,
}: {
  business: PublicBusinessPagePayload;
}) {
  const [cart, setCart] = React.useState<LiteCartItem[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      setCart(readLiteCart(business.slug));
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [business.slug]);

  function updateQty(lineKey: string, delta: number) {
    const next = cart
      .map((item) =>
        item.lineKey === lineKey
          ? { ...item, quantity: item.quantity + delta }
          : item
      )
      .filter((item) => item.quantity > 0);
    setCart(next);
    writeLiteCart(business.slug, next);
  }

  function updateInstructions(lineKey: string, val: string) {
    const next = cart.map((item) =>
      item.lineKey === lineKey ? { ...item, instructions: val } : item
    );
    setCart(next);
    writeLiteCart(business.slug, next);
  }

  function handleClear() {
    setCart([]);
    clearLiteCart(business.slug);
  }

  const totals = computeLiteCartTotals({
    items: cart,
    taxPercentage: business.fulfilment?.tax_percentage ?? 0,
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            {business.name}
          </Link>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Clear Cart
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold text-[#111827]">Your Cart</h1>

        {!loaded ? (
          <div className="h-32 animate-pulse rounded-2xl bg-white border border-[#E5E7EB]" />
        ) : cart.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center space-y-3">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#94A3B8]" />
            <p className="text-sm font-semibold text-[#111827]">Your cart is empty</p>
            <p className="text-xs text-[#64748B]">
              Browse products from {business.name} to start your order.
            </p>
            <Button asChild size="sm" style={{ backgroundColor: business.accent_color }} className="text-white">
              <Link href={`/b/${business.slug}`}>Browse Catalogue</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.lineKey}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#111827]">
                        {item.itemName}
                      </p>
                      {item.variantName && (
                        <p className="text-xs text-[#64748B]">Variant: {item.variantName}</p>
                      )}
                      {item.modifierNames.length > 0 && (
                        <p className="text-xs text-[#64748B]">
                          Add-ons: {item.modifierNames.join(", ")}
                        </p>
                      )}
                      <p className="text-xs font-bold text-[#111827] pt-1">
                        {formatMoney((item.unitPrice + item.modifiersTotal) * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => updateQty(item.lineKey, -1)}
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        ) : (
                          <Minus className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <span className="w-5 text-center text-sm font-bold">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => updateQty(item.lineKey, 1)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <Input
                    value={item.instructions}
                    onChange={(e) => updateInstructions(item.lineKey, e.target.value)}
                    placeholder="Item note (optional)..."
                    className="h-8 text-xs"
                  />
                </div>
              ))}
            </div>

            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-2 text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Subtotal</span>
                <span>{formatMoney(totals.subtotal)}</span>
              </div>
              {totals.taxPercentage > 0 && (
                <div className="flex justify-between text-[#64748B]">
                  <span>Estimated Tax ({totals.taxPercentage}%)</span>
                  <span>{formatMoney(totals.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold text-[#111827]">
                <span>Estimated Total</span>
                <span>{formatMoney(totals.total)}</span>
              </div>
              <p className="text-[11px] text-[#94A3B8]">
                Delivery fee (if applicable) is calculated at checkout based on your address.
              </p>
            </section>

            <Button
              asChild
              style={{ backgroundColor: business.accent_color }}
              className="h-12 w-full text-base font-bold text-white"
            >
              <Link href={`/b/${business.slug}/checkout`}>Proceed to Checkout</Link>
            </Button>
          </>
        )}
      </main>
    </div>
  );
}
