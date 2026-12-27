export interface LiteCartItem {
  lineKey: string;
  itemId: string;
  itemName: string;
  imageUrl: string | null;
  variantId: string | null;
  variantName: string | null;
  modifierOptionIds: string[];
  modifierNames: string[];
  unitPrice: number;
  modifiersTotal: number;
  quantity: number;
  instructions: string;
}

export interface LiteCartState {
  businessSlug: string;
  items: LiteCartItem[];
  updatedAt: string;
}

export function toProductSlug(name: string, id: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "item"}--${id.slice(0, 8)}`;
}

export function extractItemIdSuffix(productSlug: string): string {
  const parts = productSlug.split("--");
  return parts.length > 1 ? parts[parts.length - 1] : productSlug;
}

export function buildCartLineKey(
  itemId: string,
  variantId: string | null,
  modifierOptionIds: string[]
): string {
  const sortedMods = [...modifierOptionIds].sort().join(",");
  return `${itemId}:${variantId ?? "base"}:${sortedMods}`;
}

export function computeLiteCartTotals(params: {
  items: LiteCartItem[];
  taxPercentage?: number;
  fulfilmentType?: "pickup" | "delivery" | "dine_in";
  deliveryFee?: number;
  freeDeliveryAbove?: number | null;
  wantsPacking?: boolean;
  packingCharge?: number;
}) {
  const subtotal = Number(
    params.items
      .reduce(
        (acc, item) => acc + (item.unitPrice + item.modifiersTotal) * item.quantity,
        0
      )
      .toFixed(2)
  );
  const taxPercentage = params.taxPercentage ?? 0;
  const taxAmount = Number(((subtotal * taxPercentage) / 100).toFixed(2));

  let deliveryFee = 0;
  if (params.fulfilmentType === "delivery" && subtotal > 0) {
    deliveryFee = params.deliveryFee ?? 0;
    if (
      params.freeDeliveryAbove !== null &&
      params.freeDeliveryAbove !== undefined &&
      subtotal >= params.freeDeliveryAbove
    ) {
      deliveryFee = 0;
    }
  }

  const packingFee =
    params.wantsPacking && subtotal > 0 ? Number((params.packingCharge ?? 0).toFixed(2)) : 0;

  const total = Number((subtotal + taxAmount + deliveryFee + packingFee).toFixed(2));
  const itemCount = params.items.reduce((acc, item) => acc + item.quantity, 0);

  return { subtotal, taxPercentage, taxAmount, deliveryFee, packingFee, total, itemCount };
}

function getStorageKey(businessSlug: string) {
  return `weblyfy_lite_cart_${businessSlug.toLowerCase().trim()}`;
}

export function readLiteCart(businessSlug: string): LiteCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(businessSlug));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LiteCartState;
    if (parsed.businessSlug !== businessSlug.toLowerCase().trim()) return [];
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export function writeLiteCart(businessSlug: string, items: LiteCartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LiteCartState = {
      businessSlug: businessSlug.toLowerCase().trim(),
      items,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getStorageKey(businessSlug), JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent("weblyfy-lite-cart-updated", { detail: { businessSlug } }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLiteCart(businessSlug: string): void {
  writeLiteCart(businessSlug, []);
}
