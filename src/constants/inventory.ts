export type InventoryUnit = "kg" | "g" | "l" | "ml" | "pcs" | "pkt" | "box";

export const INVENTORY_UNITS: Array<{ value: InventoryUnit; label: string }> = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "l", label: "Litre (l)" },
  { value: "ml", label: "Millilitre (ml)" },
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "pkt", label: "Packets (pkt)" },
  { value: "box", label: "Boxes (box)" },
];

export type PurchaseOrderStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "ordered"
  | "partially_received"
  | "received"
  | "closed"
  | "cancelled";

export type StockMovementType =
  | "purchase_received"
  | "recipe_consumption"
  | "wastage"
  | "manual_adjustment"
  | "outlet_transfer"
  | "customer_return"
  | "supplier_return"
  | "correction";

export type WastageType = "spoiled" | "expired" | "kitchen_wastage" | "damaged";

export type TransferStatus =
  | "requested"
  | "approved"
  | "dispatched"
  | "received"
  | "cancelled";

/**
 * Safe unit conversion between compatible metric units.
 * Throws an error if units are incompatible (e.g. kg -> ml or pcs -> g).
 */
export function convertInventoryUnit(
  quantity: number,
  fromUnit: InventoryUnit,
  toUnit: InventoryUnit
): number {
  if (fromUnit === toUnit) return quantity;

  if (fromUnit === "kg" && toUnit === "g") return quantity * 1000;
  if (fromUnit === "g" && toUnit === "kg") return quantity / 1000;

  if (fromUnit === "l" && toUnit === "ml") return quantity * 1000;
  if (fromUnit === "ml" && toUnit === "l") return quantity / 1000;

  throw new Error(
    `Incompatible unit conversion from "${fromUnit}" to "${toUnit}".`
  );
}

export function calculateRecipeCost(
  ingredients: Array<{
    quantity: number;
    unit: InventoryUnit;
    itemUnit: InventoryUnit;
    unitCost: number;
  }>
): number {
  return ingredients.reduce((sum, ing) => {
    const convertedQty = convertInventoryUnit(
      ing.quantity,
      ing.unit,
      ing.itemUnit
    );
    return sum + convertedQty * ing.unitCost;
  }, 0);
}
