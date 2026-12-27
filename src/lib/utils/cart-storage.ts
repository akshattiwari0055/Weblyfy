import * as React from "react";
import type { CartLineItem, StoredTableCart } from "@/constants/ordering";

const CART_EVENT = "weblyfy-cart-updated";

function getStorageKey(qrToken: string): string {
  return `weblyfy_table_cart_v1_${qrToken}`;
}

export function buildCartItemKey(
  menuItemId: string,
  variantId: string | null,
  modifierOptionIds: string[],
  specialInstructions: string
): string {
  const sortedMods = [...modifierOptionIds].sort().join(",");
  return `${menuItemId}::${variantId ?? "base"}::${sortedMods}::${specialInstructions.trim()}`;
}

export function readTableCart(
  qrToken: string,
  tableSignature: string
): CartLineItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(qrToken));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredTableCart;
    if (
      !parsed ||
      parsed.qrToken !== qrToken ||
      parsed.tableSignature !== tableSignature ||
      !Array.isArray(parsed.items)
    ) {
      window.localStorage.removeItem(getStorageKey(qrToken));
      return [];
    }
    return parsed.items;
  } catch {
    return [];
  }
}

export function writeTableCart(
  qrToken: string,
  tableSignature: string,
  items: CartLineItem[]
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredTableCart = {
      qrToken,
      tableSignature,
      items,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getStorageKey(qrToken), JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { qrToken } }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearTableCart(qrToken: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getStorageKey(qrToken));
    window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { qrToken } }));
  } catch {
    // Ignore
  }
}

const EMPTY_CART: CartLineItem[] = [];

export function useTableCart(qrToken: string, tableSignature: string) {
  const cachedRef = React.useRef<{ raw: string | null; items: CartLineItem[] }>({
    raw: null,
    items: EMPTY_CART,
  });

  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      const handleCustom = (e: Event) => {
        const detail = (e as CustomEvent<{ qrToken?: string }>).detail;
        if (!detail?.qrToken || detail.qrToken === qrToken) {
          onStoreChange();
        }
      };
      const handleStorage = (e: StorageEvent) => {
        if (e.key === getStorageKey(qrToken)) {
          onStoreChange();
        }
      };
      window.addEventListener(CART_EVENT, handleCustom);
      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener(CART_EVENT, handleCustom);
        window.removeEventListener("storage", handleStorage);
      };
    },
    [qrToken]
  );

  const getSnapshot = React.useCallback(() => {
    if (typeof window === "undefined") return EMPTY_CART;
    const raw = window.localStorage.getItem(getStorageKey(qrToken));
    if (raw === cachedRef.current.raw) {
      return cachedRef.current.items;
    }
    const items = readTableCart(qrToken, tableSignature);
    cachedRef.current = { raw, items };
    return items;
  }, [qrToken, tableSignature]);

  const items = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => EMPTY_CART
  );

  const setItems = React.useCallback(
    (updater: CartLineItem[] | ((prev: CartLineItem[]) => CartLineItem[])) => {
      const current = readTableCart(qrToken, tableSignature);
      const next = typeof updater === "function" ? updater(current) : updater;
      writeTableCart(qrToken, tableSignature, next);
    },
    [qrToken, tableSignature]
  );

  return {
    items,
    setItems,
    clear: React.useCallback(() => clearTableCart(qrToken), [qrToken]),
  };
}
