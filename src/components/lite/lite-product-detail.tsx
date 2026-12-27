"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { PublicBusinessPagePayload } from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  buildCartLineKey,
  readLiteCart,
  writeLiteCart,
} from "@/lib/utils/lite-cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function LiteProductDetail({
  business,
  item,
}: {
  business: PublicBusinessPagePayload;
  item: PublicBusinessPagePayload["items"][number];
}) {
  const router = useRouter();
  const variants = React.useMemo(
    () => (item.variants ?? []).filter((v) => v.is_available),
    [item.variants]
  );
  const modifierGroups = item.modifier_groups ?? [];

  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(
    variants[0]?.id ?? null
  );
  const [selectedMods, setSelectedMods] = React.useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = React.useState(1);
  const [instructions, setInstructions] = React.useState("");

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const baseUnitPrice = activeVariant
    ? Number(activeVariant.price)
    : Number(item.discounted_price ?? item.base_price);

  const selectedModIds = Object.values(selectedMods).flat();
  const allOptions = modifierGroups.flatMap((g) => g.options);
  const selectedOptionObjs = allOptions.filter((o) => selectedModIds.includes(o.id));
  const modifiersTotal = selectedOptionObjs.reduce((acc, o) => acc + Number(o.price), 0);
  const lineTotal = (baseUnitPrice + modifiersTotal) * quantity;

  function toggleModifier(group: NonNullable<typeof item.modifier_groups>[number], optId: string) {
    setSelectedMods((prev) => {
      const current = prev[group.id] ?? [];
      if (current.includes(optId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optId) };
      }
      if (group.max_selections === 1) {
        return { ...prev, [group.id]: [optId] };
      }
      if (group.max_selections > 0 && current.length >= group.max_selections) {
        toast.error(`You can select at most ${group.max_selections} options for ${group.name}.`);
        return prev;
      }
      return { ...prev, [group.id]: [...current, optId] };
    });
  }

  function handleAddToCart() {
    for (const g of modifierGroups) {
      const chosen = (selectedMods[g.id] ?? []).length;
      const minReq = g.is_required ? Math.max(1, g.min_selections) : g.min_selections;
      if (chosen < minReq) {
        toast.error(`Please select at least ${minReq} option(s) for ${g.name}.`);
        return;
      }
    }

    const cart = readLiteCart(business.slug);
    const lineKey = buildCartLineKey(item.id, selectedVariantId, selectedModIds);
    const existing = cart.find((c) => c.lineKey === lineKey);

    const next = existing
      ? cart.map((c) =>
          c.lineKey === lineKey
            ? {
                ...c,
                quantity: Math.min(50, c.quantity + quantity),
                instructions: instructions.trim() || c.instructions,
              }
            : c
        )
      : [
          ...cart,
          {
            lineKey,
            itemId: item.id,
            itemName: item.name,
            imageUrl: item.image_url,
            variantId: selectedVariantId,
            variantName: activeVariant?.name ?? null,
            modifierOptionIds: selectedModIds,
            modifierNames: selectedOptionObjs.map((o) => o.name),
            unitPrice: baseUnitPrice,
            modifiersTotal,
            quantity,
            instructions: instructions.trim(),
          },
        ];

    writeLiteCart(business.slug, next);
    toast.success(`Added ${item.name} to cart`);
    router.push(`/b/${business.slug}/cart`);
  }

  const canOrder =
    (business.interaction_mode === "ordering" || business.interaction_mode === "both") &&
    !business.temporarily_unavailable &&
    business.accepting_orders &&
    item.is_available;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            {business.name}
          </Link>
          <Link
            href={`/b/${business.slug}/cart`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#111827]"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Cart
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {item.image_url && (
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image_url}
              alt={item.name}
              className="h-64 w-full object-cover"
            />
          </div>
        )}

        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#111827]">{item.name}</h1>
              {item.short_description && (
                <p className="mt-1 text-sm text-[#64748B]">{item.short_description}</p>
              )}
            </div>
            <p className="text-lg font-bold text-[#111827] shrink-0">
              {formatMoney(baseUnitPrice)}
            </p>
          </div>

          {item.detailed_description && (
            <p className="text-xs leading-relaxed text-[#475569]">
              {item.detailed_description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!item.is_available && (
              <Badge variant="outline" className="text-rose-600">
                Currently Sold Out
              </Badge>
            )}
            {item.preparation_time_mins && (
              <Badge variant="outline" className="text-xs">
                <Clock className="mr-1 h-3 w-3" /> ~{item.preparation_time_mins} mins
              </Badge>
            )}
            {item.tags?.map((t) => (
              <Badge key={t} variant="outline" className="text-xs capitalize">
                {t.replace(/_/g, " ")}
              </Badge>
            ))}
          </div>
        </section>

        {variants.length > 0 && (
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#111827]">Choose Size / Variant</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {variants.map((v) => {
                const active = v.id === selectedVariantId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition",
                      active
                        ? "border-[#111827] bg-[#F8FAFC] font-semibold"
                        : "border-[#E5E7EB] bg-white"
                    )}
                  >
                    <span>{v.name}</span>
                    <span>{formatMoney(Number(v.price))}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {modifierGroups.map((group) => (
          <section
            key={group.id}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827]">{group.name}</h2>
              <span className="text-xs text-[#64748B]">
                {group.is_required ? "Required" : "Optional"}
                {group.max_selections > 1 ? ` • Max ${group.max_selections}` : ""}
              </span>
            </div>
            <div className="space-y-2">
              {group.options.map((opt) => {
                const checked = (selectedMods[group.id] ?? []).includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleModifier(group, opt.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition",
                      checked
                        ? "border-[#111827] bg-[#F8FAFC] font-medium"
                        : "border-[#E5E7EB] bg-white"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded border",
                          checked
                            ? "border-[#111827] bg-[#111827] text-white"
                            : "border-[#CBD5E1]"
                        )}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      {opt.name}
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">
                      {Number(opt.price) > 0 ? `+${formatMoney(Number(opt.price))}` : "Free"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#111827]">Special Instructions</h2>
          <Textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Any custom request? (e.g., less sugar, gift message, allergies)"
            rows={2}
          />
        </section>

        <div className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <span className="text-sm font-semibold text-[#111827]">Quantity</span>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-6 text-center text-sm font-bold">{quantity}</span>
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Button
          type="button"
          disabled={!canOrder}
          onClick={handleAddToCart}
          style={{ backgroundColor: business.accent_color }}
          className="h-12 w-full text-base font-bold text-white"
        >
          {canOrder
            ? `Add to Cart • ${formatMoney(lineTotal)}`
            : "Currently Unavailable"}
        </Button>
      </main>
    </div>
  );
}
