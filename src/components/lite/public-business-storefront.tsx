"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  CalendarCheck,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import {
  isBusinessOpenNow,
  type PublicBusinessPagePayload,
} from "@/constants/business-page";
import { LITE_BUSINESS_TYPES, WEEKDAY_NAMES } from "@/constants/lite";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  buildCartLineKey,
  computeLiteCartTotals,
  readLiteCart,
  toProductSlug,
  writeLiteCart,
  type LiteCartItem,
} from "@/lib/utils/lite-cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PublicBusinessStorefront({
  business,
}: {
  business: PublicBusinessPagePayload;
}) {
  const [search, setSearch] = React.useState("");
  const [selectedCat, setSelectedCat] = React.useState<string>("all");
  const [cart, setCart] = React.useState<LiteCartItem[]>([]);

  React.useEffect(() => {
    const onUpdate = () => setCart(readLiteCart(business.slug));
    const id = window.setTimeout(onUpdate, 0);
    window.addEventListener("weblyfy-lite-cart-updated", onUpdate);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("weblyfy-lite-cart-updated", onUpdate);
    };
  }, [business.slug]);

  const cartSummary = React.useMemo(
    () =>
      computeLiteCartTotals({
        items: cart,
        taxPercentage: business.fulfilment?.tax_percentage ?? 0,
      }),
    [cart, business.fulfilment?.tax_percentage]
  );

  function handleQuickAdd(item: PublicBusinessPagePayload["items"][number]) {
    if (!item.is_available || business.temporarily_unavailable || !business.accepting_orders) {
      return;
    }
    const lineKey = buildCartLineKey(item.id, null, []);
    const existing = cart.find((c) => c.lineKey === lineKey);
    const price = Number(item.discounted_price ?? item.base_price);
    const next = existing
      ? cart.map((c) =>
          c.lineKey === lineKey ? { ...c, quantity: Math.min(50, c.quantity + 1) } : c
        )
      : [
          ...cart,
          {
            lineKey,
            itemId: item.id,
            itemName: item.name,
            imageUrl: item.image_url,
            variantId: null,
            variantName: null,
            modifierOptionIds: [],
            modifierNames: [],
            unitPrice: price,
            modifiersTotal: 0,
            quantity: 1,
            instructions: "",
          },
        ];
    setCart(next);
    writeLiteCart(business.slug, next);
    if (!existing) {
      toast.success(`Added ${item.name} to cart`);
    }
  }

  function handleQuickDecrement(item: PublicBusinessPagePayload["items"][number]) {
    const lineKey = buildCartLineKey(item.id, null, []);
    const existing = cart.find((c) => c.lineKey === lineKey);
    if (!existing) return;
    const next =
      existing.quantity <= 1
        ? cart.filter((c) => c.lineKey !== lineKey)
        : cart.map((c) =>
            c.lineKey === lineKey ? { ...c, quantity: c.quantity - 1 } : c
          );
    setCart(next);
    writeLiteCart(business.slug, next);
  }

  const openNow = React.useMemo(
    () => isBusinessOpenNow(business.hours, business.timezone),
    [business.hours, business.timezone]
  );

  const typeLabel =
    LITE_BUSINESS_TYPES.find((t) => t.value === business.business_type)?.label ??
    business.business_type;

  const visibleItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return business.items.filter((item) => {
      if (business.hide_out_of_stock && !item.is_available) return false;
      if (selectedCat !== "all" && item.category_id !== selectedCat) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !(item.short_description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [business.hide_out_of_stock, business.items, search, selectedCat]);

  const featuredItems = React.useMemo(
    () =>
      business.items.filter(
        (i) => i.is_featured && (!business.hide_out_of_stock || i.is_available)
      ),
    [business.hide_out_of_stock, business.items]
  );

  const mapsQuery = [business.name, business.address, business.city, business.postal_code]
    .filter(Boolean)
    .join(", ");

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: business.name,
          text: business.description ?? `Check out ${business.name} on Weblyfy`,
          url,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Business link copied!");
    } catch {
      toast.error("Could not copy link.");
    }
  }

  const showOrdering = business.interaction_mode !== "enquiry";
  const showBooking = false;

  return (
    <div
      className={cn(
        "min-h-screen pb-14",
        business.display_style === "warm"
          ? "bg-[#FFFBEB]/40 text-[#111827]"
          : business.display_style === "minimal"
            ? "bg-white text-[#111827]"
            : "bg-[#F8FAFC] text-[#111827]"
      )}
    >
      {/* Cover Hero */}
      <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-[#111827]">
        {business.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.cover_image_url}
            alt={`${business.name} cover`}
            className="h-full w-full object-cover opacity-85"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `linear-gradient(135deg, ${business.accent_color} 0%, #9F1239 100%)`,
            }}
          />
        )}
        <div className="absolute right-4 top-4 flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="h-8 bg-white/90 text-[#111827] hover:bg-white"
            onClick={() => void handleShare()}
          >
            <Share2 className="mr-1.5 h-3.5 w-3.5" />
            Share
          </Button>
        </div>
      </div>

      {/* Main Profile Card */}
      <main className="mx-auto max-w-3xl px-4 -mt-12 relative z-10 space-y-6">
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {business.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={business.logo_url}
                  alt={business.name}
                  className="h-16 w-16 rounded-2xl border border-[#E5E7EB] bg-white object-cover shadow-xs"
                />
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-xs"
                  style={{ backgroundColor: business.accent_color }}
                >
                  <Store className="h-7 w-7" />
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-[#111827] sm:text-2xl">
                    {business.name}
                  </h1>
                  {business.verified && (
                    <BadgeCheck
                      className="h-5 w-5 text-[#2563EB]"
                      aria-label="Verified Business"
                    />
                  )}
                </div>
                <p className="text-xs font-medium text-[#64748B] capitalize">
                  {typeLabel}
                  {business.city ? ` • ${business.city}` : ""}
                </p>
                {business.description && (
                  <p className="mt-2 text-sm text-[#475569]">{business.description}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {business.temporarily_unavailable ? (
                <Badge className="bg-amber-50 text-amber-800 border border-amber-200">
                  Temporarily Unavailable
                </Badge>
              ) : openNow ? (
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Open Now
                </Badge>
              ) : (
                <Badge className="bg-rose-50 text-rose-700 border border-rose-200">
                  Closed
                </Badge>
              )}
            </div>
          </div>

          {business.temporarily_unavailable && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                This business is temporarily unavailable right now. Please check back soon or call directly.
              </span>
            </div>
          )}

          {/* Action Shortcuts */}
          <div className="flex flex-wrap gap-2 pt-1">
            {business.phone && (
              <Button asChild size="sm" variant="outline">
                <a href={`tel:${business.phone}`}>
                  <Phone className="mr-1.5 h-3.5 w-3.5" /> Call
                </a>
              </Button>
            )}
            {business.whatsapp_enabled && business.whatsapp_number && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={`https://wa.me/${business.whatsapp_number.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  WhatsApp
                </a>
              </Button>
            )}
            {mapsQuery && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MapPin className="mr-1.5 h-3.5 w-3.5" /> Directions
                </a>
              </Button>
            )}
            {business.website && (
              <Button asChild size="sm" variant="outline">
                <a href={business.website} target="_blank" rel="noopener noreferrer">
                  <Globe className="mr-1.5 h-3.5 w-3.5" /> Website
                </a>
              </Button>
            )}
          </div>

          {/* Interaction Status / CTAs */}
          {(showOrdering || showBooking) && (
            <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4">
              {showOrdering && (
                <Button
                  asChild={!business.temporarily_unavailable && business.accepting_orders}
                  size="sm"
                  disabled={business.temporarily_unavailable || !business.accepting_orders}
                  style={{ backgroundColor: business.accent_color }}
                  className="text-white"
                >
                  {!business.temporarily_unavailable && business.accepting_orders ? (
                    <Link href={`/b/${business.slug}/cart`}>
                      <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
                      {cartSummary.itemCount > 0
                        ? `View Cart (${cartSummary.itemCount})`
                        : "Order Products"}
                    </Link>
                  ) : (
                    <span>
                      <ShoppingBag className="mr-1.5 inline h-3.5 w-3.5" />
                      Not Accepting Orders
                    </span>
                  )}
                </Button>
              )}
              {showBooking && (
                <Button
                  asChild={!business.temporarily_unavailable && business.accepting_bookings}
                  size="sm"
                  variant="outline"
                  disabled={business.temporarily_unavailable || !business.accepting_bookings}
                >
                  {!business.temporarily_unavailable && business.accepting_bookings ? (
                    <Link href={`/b/${business.slug}/book`}>
                      <CalendarCheck className="mr-1.5 h-3.5 w-3.5" />
                      Book Appointment
                    </Link>
                  ) : (
                    <span>
                      <CalendarCheck className="mr-1.5 inline h-3.5 w-3.5" />
                      Booking Unavailable
                    </span>
                  )}
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Featured Items */}
        {featuredItems.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
              <Sparkles className="h-4 w-4 text-[#E62E4D]" />
              <h2>Featured</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {featuredItems.map((item) => (
                <div
                  key={`feat-${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111827]">
                      {item.name}
                    </p>
                    <p className="text-xs font-bold text-[#E62E4D]">
                      {formatMoney(Number(item.discounted_price ?? item.base_price))}
                    </p>
                  </div>
                  {item.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-12 w-12 rounded-lg object-cover shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Catalogue */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#111827]">
              Products &amp; Services
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items..."
                className="h-9 bg-white pl-9 text-xs"
              />
            </div>
          </div>

          {business.categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                  selectedCat === "all"
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#64748B]"
                )}
              >
                All
              </button>
              {business.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    selectedCat === cat.id
                      ? "bg-[#111827] text-white"
                      : "border border-[#E5E7EB] bg-white text-[#64748B]"
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#64748B]">
              No products or services listed yet.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleItems.map((item) => {
                const hasOptions =
                  (item.variants?.length ?? 0) > 0 ||
                  (item.modifier_groups?.length ?? 0) > 0;
                const productHref = `/b/${business.slug}/product/${toProductSlug(
                  item.name,
                  item.id
                )}`;
                const canOrderItem =
                  showOrdering &&
                  item.is_available &&
                  !business.temporarily_unavailable &&
                  business.accepting_orders;
                const quickLineKey = buildCartLineKey(item.id, null, []);
                const quickQty =
                  cart.find((c) => c.lineKey === quickLineKey)?.quantity ?? 0;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 transition hover:border-[#CBD5E1]",
                      !item.is_available && "opacity-60"
                    )}
                  >
                    <div className="flex flex-1 flex-col justify-between space-y-2 min-w-0">
                      <Link href={productHref} className="space-y-1 block">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#111827] truncate hover:underline">
                            {item.name}
                          </p>
                          {!item.is_available && (
                            <Badge variant="outline" className="text-[10px] text-rose-600">
                              Sold Out
                            </Badge>
                          )}
                        </div>
                        {item.short_description && (
                          <p className="text-xs text-[#64748B] line-clamp-2">
                            {item.short_description}
                          </p>
                        )}
                      </Link>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <p className="text-sm font-bold text-[#111827]">
                          {formatMoney(Number(item.discounted_price ?? item.base_price))}
                        </p>
                        {canOrderItem &&
                          (hasOptions ? (
                            <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                              <Link href={productHref}>Select</Link>
                            </Button>
                          ) : quickQty > 0 ? (
                            <div
                              style={{ backgroundColor: business.accent_color }}
                              className="inline-flex h-8 items-center rounded-lg text-white shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={() => handleQuickDecrement(item)}
                                className="flex h-8 w-8 items-center justify-center rounded-l-lg hover:bg-black/10 active:scale-95"
                                aria-label={`Decrease ${item.name} quantity`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[24px] text-center text-xs font-bold tabular-nums">
                                {quickQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQuickAdd(item)}
                                className="flex h-8 w-8 items-center justify-center rounded-r-lg hover:bg-black/10 active:scale-95"
                                aria-label={`Increase ${item.name} quantity`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleQuickAdd(item)}
                              style={{ backgroundColor: business.accent_color }}
                              className="h-8 text-xs text-white"
                            >
                              <Plus className="mr-1 h-3.5 w-3.5" /> Add
                            </Button>
                          ))}
                        {!showOrdering && showBooking && item.is_available && (
                          <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                            <Link href={`/b/${business.slug}/book?service=${item.id}`}>
                              Book
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                    {item.image_url && (
                      <Link href={productHref} className="shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-20 w-20 rounded-xl object-cover border border-[#E5E7EB]"
                        />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Hours & Address */}
        <section className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-[#111827] text-sm">
              <Clock className="h-4 w-4 text-[#E62E4D]" />
              Opening Hours
            </div>
            {business.hours.length === 0 ? (
              <p className="text-[#64748B]">Hours not specified.</p>
            ) : (
              <div className="space-y-1 text-[#475569]">
                {business.hours.map((h) => (
                  <div key={h.day_of_week} className="flex justify-between">
                    <span>{WEEKDAY_NAMES[h.day_of_week]}</span>
                    <span>
                      {h.is_open && h.slots?.[0]
                        ? `${h.slots[0].open} – ${h.slots[0].close}`
                        : "Closed"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-[#111827] text-sm">
              <MapPin className="h-4 w-4 text-[#E62E4D]" />
              Location &amp; Socials
            </div>
            <p className="text-[#475569]">
              {[business.address, business.city, business.postal_code]
                .filter(Boolean)
                .join(", ") || "Address not listed"}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {business.instagram_url && (
                <a
                  href={business.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#E62E4D] hover:underline"
                >
                  Instagram <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {business.facebook_url && (
                <a
                  href={business.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#E62E4D] hover:underline"
                >
                  Facebook <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </section>

        <p className="text-center text-xs text-[#94A3B8]">
          Powered by <strong className="text-[#111827]">WEBLYFY</strong>
        </p>
      </main>

      {showOrdering && cartSummary.itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-md px-4">
          <Link
            href={`/b/${business.slug}/cart`}
            style={{ backgroundColor: business.accent_color }}
            className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-white shadow-xl transition hover:opacity-95"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5" />
              <div>
                <p className="text-xs font-medium opacity-90">
                  {cartSummary.itemCount} {cartSummary.itemCount === 1 ? "item" : "items"} in cart
                </p>
                <p className="text-sm font-bold">{formatMoney(cartSummary.subtotal)}</p>
              </div>
            </div>
            <span className="text-xs font-bold uppercase tracking-wide">
              View Cart →
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
