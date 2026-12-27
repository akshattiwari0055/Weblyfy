import { z } from "zod";

export const inventoryUnitEnum = z.enum([
  "kg",
  "g",
  "l",
  "ml",
  "pcs",
  "pkt",
  "box",
]);

export const inventoryCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
});

export const inventorySupplierSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contactPerson: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.string().trim().max(300).optional(),
  gstin: z.string().trim().max(20).optional(),
  paymentTerms: z.string().trim().max(60).optional(),
});

export const inventoryItemSchema = z.object({
  id: z.string().uuid().optional(),
  outletId: z.string().uuid(),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  preferredSupplierId: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(2).max(120),
  sku: z.string().trim().min(2).max(50),
  barcode: z.string().trim().max(60).optional(),
  description: z.string().trim().max(400).optional(),
  unit: inventoryUnitEnum,
  purchasePrice: z.number().min(0),
  currentStock: z.number().min(0).default(0),
  minStock: z.number().min(0).default(0),
  maxStock: z.number().min(0).default(0),
  reorderLevel: z.number().min(0).default(0),
  trackExpiry: z.boolean().default(false),
  nearestExpiryDate: z.string().optional().or(z.literal("")),
});

export const purchaseOrderSchema = z.object({
  outletId: z.string().uuid(),
  supplierId: z.string().uuid(),
  expectedDeliveryDate: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        quantityOrdered: z.number().positive(),
        unitPrice: z.number().min(0),
        taxRate: z.number().min(0).max(100).default(0),
      })
    )
    .min(1),
});

export const stockAdjustmentSchema = z.object({
  outletId: z.string().uuid(),
  inventoryItemId: z.string().uuid(),
  movementType: z.enum(["manual_adjustment", "correction", "customer_return", "supplier_return"]),
  quantityDelta: z.number().refine((v) => v !== 0, "Quantity delta cannot be zero."),
  reason: z.string().trim().min(3).max(300),
});

export const wastageSchema = z.object({
  outletId: z.string().uuid(),
  inventoryItemId: z.string().uuid(),
  quantity: z.number().positive(),
  wastageType: z.enum(["spoiled", "expired", "kitchen_wastage", "damaged"]),
  reason: z.string().trim().min(3).max(300),
});

export const recipeSchema = z.object({
  menuItemId: z.string().uuid(),
  outletId: z.string().uuid().optional().or(z.literal("")),
  yieldQuantity: z.number().positive().default(1),
  notes: z.string().trim().max(300).optional(),
  ingredients: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        quantity: z.number().positive(),
        unit: inventoryUnitEnum,
      })
    )
    .min(1),
});

export const transferSchema = z.object({
  sourceOutletId: z.string().uuid(),
  destinationOutletId: z.string().uuid(),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        sourceItemId: z.string().uuid(),
        quantityRequested: z.number().positive(),
      })
    )
    .min(1),
});
