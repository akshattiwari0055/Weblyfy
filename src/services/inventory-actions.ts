"use server";

import { revalidatePath } from "next/cache";
import { calculateRecipeCost, type InventoryUnit } from "@/constants/inventory";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  inventoryCategorySchema,
  inventoryItemSchema,
  inventorySupplierSchema,
  purchaseOrderSchema,
  recipeSchema,
  stockAdjustmentSchema,
  transferSchema,
  wastageSchema,
} from "@/lib/validations/inventory";

async function requireInventoryAccess(requireManage = false) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) {
    throw new Error("No active organisation selected.");
  }
  const perm = requireManage ? "outlet:manage" : "outlet:view";
  if (!hasPermission(ctx.activeRole, perm, ctx.isPlatformAdmin)) {
    throw new Error("Insufficient permissions for inventory operation.");
  }
  return { ctx, orgId: ctx.activeOrganisation.id };
}

export async function saveInventoryCategoryAction(input: unknown) {
  const parsed = inventoryCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("inventory_categories").insert({
    organisation_id: orgId,
    name: parsed.data.name,
    description: parsed.data.description || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/inventory/categories");
  return { success: true };
}

export async function saveInventorySupplierAction(input: unknown) {
  const parsed = inventorySupplierSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid supplier." };
  }
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("inventory_suppliers").insert({
    organisation_id: orgId,
    name: parsed.data.name,
    contact_person: parsed.data.contactPerson || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    address: parsed.data.address || null,
    gstin: parsed.data.gstin || null,
    payment_terms: parsed.data.paymentTerms || "Net 15",
  });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/inventory/suppliers");
  return { success: true };
}

export async function saveInventoryItemAction(input: unknown) {
  const parsed = inventoryItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item." };
  }
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const payload = {
    organisation_id: orgId,
    outlet_id: parsed.data.outletId,
    category_id: parsed.data.categoryId || null,
    preferred_supplier_id: parsed.data.preferredSupplierId || null,
    name: parsed.data.name,
    sku: parsed.data.sku.toUpperCase(),
    barcode: parsed.data.barcode || null,
    description: parsed.data.description || null,
    unit: parsed.data.unit,
    purchase_price: parsed.data.purchasePrice,
    average_cost: parsed.data.purchasePrice,
    current_stock: parsed.data.currentStock,
    min_stock: parsed.data.minStock,
    max_stock: parsed.data.maxStock,
    reorder_level: parsed.data.reorderLevel,
    track_expiry: parsed.data.trackExpiry,
    nearest_expiry_date: parsed.data.nearestExpiryDate || null,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("inventory_items")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("organisation_id", orgId);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("inventory_items").insert(payload);
    if (error) return { error: error.message };
  }

  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/inventory/items");
  return { success: true };
}

export async function createPurchaseOrderAction(input: unknown) {
  const parsed = purchaseOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid purchase order." };
  }
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(true));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  let subtotal = 0;
  let taxAmount = 0;
  const lineRows = parsed.data.items.map((i) => {
    const base = i.quantityOrdered * i.unitPrice;
    const tax = (base * i.taxRate) / 100;
    subtotal += base;
    taxAmount += tax;
    return {
      inventory_item_id: i.inventoryItemId,
      quantity_ordered: i.quantityOrdered,
      unit_price: i.unitPrice,
      tax_rate: i.taxRate,
      line_total: Number((base + tax).toFixed(2)),
    };
  });

  const poNumber = `PO-${Date.now().toString().slice(-6)}`;
  const { data: po, error } = await supabase
    .from("purchase_orders")
    .insert({
      organisation_id: orgId,
      outlet_id: parsed.data.outletId,
      supplier_id: parsed.data.supplierId,
      po_number: poNumber,
      status: "pending_approval",
      subtotal: Number(subtotal.toFixed(2)),
      tax_amount: Number(taxAmount.toFixed(2)),
      total_amount: Number((subtotal + taxAmount).toFixed(2)),
      expected_delivery_date: parsed.data.expectedDeliveryDate || null,
      notes: parsed.data.notes || null,
      created_by: ctx.userId,
    })
    .select("id")
    .single();

  if (error || !po) return { error: error?.message ?? "Failed to create PO." };

  const { error: itemErr } = await supabase
    .from("purchase_order_items")
    .insert(lineRows.map((r) => ({ ...r, purchase_order_id: po.id })));

  if (itemErr) return { error: itemErr.message };

  revalidatePath("/dashboard/inventory/purchase-orders");
  revalidatePath("/dashboard/inventory");
  return { success: true, poId: po.id };
}

export async function updatePurchaseOrderStatusAction(
  poId: string,
  nextStatus: "approved" | "ordered" | "closed" | "cancelled",
  reason?: string
) {
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(true));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const patch: Record<string, unknown> = { status: nextStatus, updated_at: new Date().toISOString() };
  if (nextStatus === "approved") {
    patch.approved_by = ctx.userId;
    patch.approved_at = new Date().toISOString();
  }
  if (nextStatus === "cancelled") {
    patch.cancellation_reason = reason?.trim() || "Cancelled by manager";
  }

  const { error } = await supabase
    .from("purchase_orders")
    .update(patch)
    .eq("id", poId)
    .eq("organisation_id", orgId);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/inventory/purchase-orders");
  revalidatePath(`/dashboard/inventory/purchase-orders/${poId}`);
  return { success: true };
}

export async function receivePurchaseOrderGrnAction(input: {
  poId: string;
  supplierInvoiceNumber?: string;
  notes?: string;
  items: Array<{
    poItemId: string;
    inventoryItemId: string;
    quantityAccepted: number;
    quantityDamaged: number;
    batchNumber?: string;
    expiryDate?: string;
  }>;
}) {
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(true));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: po } = await supabase
    .from("purchase_orders")
    .select("id, outlet_id, status")
    .eq("id", input.poId)
    .eq("organisation_id", orgId)
    .maybeSingle();

  if (!po) return { error: "Purchase order not found." };
  if (!["approved", "ordered", "partially_received"].includes(po.status)) {
    return { error: "PO must be approved or ordered before receiving." };
  }

  const grnNumber = `GRN-${Date.now().toString().slice(-6)}`;
  const { data: grn, error: grnErr } = await supabase
    .from("goods_received_notes")
    .insert({
      organisation_id: orgId,
      outlet_id: po.outlet_id,
      purchase_order_id: po.id,
      grn_number: grnNumber,
      supplier_invoice_number: input.supplierInvoiceNumber || null,
      received_by: ctx.userId,
      notes: input.notes || null,
    })
    .select("id")
    .single();

  if (grnErr || !grn) return { error: grnErr?.message ?? "Failed to create GRN." };

  for (const line of input.items) {
    if (line.quantityAccepted <= 0 && line.quantityDamaged <= 0) continue;

    await supabase.from("goods_received_items").insert({
      grn_id: grn.id,
      purchase_order_item_id: line.poItemId,
      inventory_item_id: line.inventoryItemId,
      quantity_accepted: line.quantityAccepted,
      quantity_damaged: line.quantityDamaged,
      batch_number: line.batchNumber || null,
      expiry_date: line.expiryDate || null,
    });

    if (line.quantityAccepted > 0) {
      await supabase.rpc("post_inventory_movement", {
        p_organisation_id: orgId,
        p_outlet_id: po.outlet_id,
        p_inventory_item_id: line.inventoryItemId,
        p_movement_type: "purchase_received",
        p_quantity_delta: line.quantityAccepted,
        p_reason: `GRN ${grnNumber} accepted`,
        p_reference_type: "grn",
        p_reference_id: grn.id,
        p_idempotency_key: `grn:${grn.id}:${line.poItemId}`,
      });

      const { data: curPoItem } = await supabase
        .from("purchase_order_items")
        .select("quantity_received")
        .eq("id", line.poItemId)
        .single();
      await supabase
        .from("purchase_order_items")
        .update({
          quantity_received:
            Number(curPoItem?.quantity_received ?? 0) + line.quantityAccepted,
        })
        .eq("id", line.poItemId);
    }
  }

  const { data: allPoItems } = await supabase
    .from("purchase_order_items")
    .select("quantity_ordered, quantity_received")
    .eq("purchase_order_id", po.id);

  const allReceived = (allPoItems ?? []).every(
    (i) => Number(i.quantity_received) >= Number(i.quantity_ordered)
  );

  await supabase
    .from("purchase_orders")
    .update({
      status: allReceived ? "received" : "partially_received",
      supplier_invoice_number: input.supplierInvoiceNumber || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", po.id);

  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/inventory/purchase-orders");
  revalidatePath(`/dashboard/inventory/purchase-orders/${po.id}`);
  revalidatePath("/dashboard/inventory/receiving");
  return { success: true, grnNumber };
}

export async function recordStockAdjustmentAction(input: unknown) {
  const parsed = stockAdjustmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid adjustment." };
  }
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("post_inventory_movement", {
    p_organisation_id: orgId,
    p_outlet_id: parsed.data.outletId,
    p_inventory_item_id: parsed.data.inventoryItemId,
    p_movement_type: parsed.data.movementType,
    p_quantity_delta: parsed.data.quantityDelta,
    p_reason: parsed.data.reason,
    p_reference_type: "manual",
    p_reference_id: crypto.randomUUID(),
    p_idempotency_key: null,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/inventory/stock-movements");
  return { success: true };
}

export async function recordWastageAction(input: unknown) {
  const parsed = wastageSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid wastage log." };
  }
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(false));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: item } = await supabase
    .from("inventory_items")
    .select("average_cost, purchase_price")
    .eq("id", parsed.data.inventoryItemId)
    .eq("organisation_id", orgId)
    .maybeSingle();

  const unitCost = Number(item?.average_cost || item?.purchase_price || 0);
  const estimatedLoss = Number((unitCost * parsed.data.quantity).toFixed(2));

  const { data: log, error } = await supabase
    .from("inventory_wastage_logs")
    .insert({
      organisation_id: orgId,
      outlet_id: parsed.data.outletId,
      inventory_item_id: parsed.data.inventoryItemId,
      quantity: parsed.data.quantity,
      estimated_loss: estimatedLoss,
      wastage_type: parsed.data.wastageType,
      reason: parsed.data.reason,
      recorded_by: ctx.userId,
    })
    .select("id")
    .single();

  if (error || !log) return { error: error?.message ?? "Failed to record wastage." };

  const { error: movErr } = await supabase.rpc("post_inventory_movement", {
    p_organisation_id: orgId,
    p_outlet_id: parsed.data.outletId,
    p_inventory_item_id: parsed.data.inventoryItemId,
    p_movement_type: "wastage",
    p_quantity_delta: -Math.abs(parsed.data.quantity),
    p_reason: `${parsed.data.wastageType}: ${parsed.data.reason}`,
    p_reference_type: "wastage",
    p_reference_id: log.id,
    p_idempotency_key: `wastage:${log.id}`,
  });

  if (movErr) return { error: movErr.message };
  revalidatePath("/dashboard/inventory/wastage");
  revalidatePath("/dashboard/inventory");
  return { success: true };
}

export async function saveRecipeAction(input: unknown) {
  const parsed = recipeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid recipe." };
  }
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const itemIds = parsed.data.ingredients.map((i) => i.inventoryItemId);
  const { data: invItems } = await supabase
    .from("inventory_items")
    .select("id, unit, average_cost, purchase_price")
    .in("id", itemIds)
    .eq("organisation_id", orgId);

  const itemMap = new Map((invItems ?? []).map((i) => [i.id, i]));
  let estimatedCost = 0;
  try {
    estimatedCost = calculateRecipeCost(
      parsed.data.ingredients.map((ing) => {
        const ref = itemMap.get(ing.inventoryItemId);
        if (!ref) throw new Error("Ingredient not found.");
        return {
          quantity: ing.quantity,
          unit: ing.unit as InventoryUnit,
          itemUnit: ref.unit as InventoryUnit,
          unitCost: Number(ref.average_cost || ref.purchase_price || 0),
        };
      })
    );
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unit mismatch in recipe." };
  }

  const { data: recipe, error } = await supabase
    .from("recipes")
    .insert({
      organisation_id: orgId,
      outlet_id: parsed.data.outletId || null,
      menu_item_id: parsed.data.menuItemId,
      yield_quantity: parsed.data.yieldQuantity,
      estimated_cost: Number(estimatedCost.toFixed(2)),
      notes: parsed.data.notes || null,
    })
    .select("id")
    .single();

  if (error || !recipe) return { error: error?.message ?? "Failed to save recipe." };

  const { error: ingErr } = await supabase.from("recipe_ingredients").insert(
    parsed.data.ingredients.map((ing) => ({
      recipe_id: recipe.id,
      inventory_item_id: ing.inventoryItemId,
      quantity: ing.quantity,
      unit: ing.unit,
    }))
  );

  if (ingErr) return { error: ingErr.message };
  revalidatePath("/dashboard/inventory/recipes");
  return { success: true };
}

export async function createStockTransferAction(input: unknown) {
  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid transfer." };
  }
  if (parsed.data.sourceOutletId === parsed.data.destinationOutletId) {
    return { error: "Source and destination outlets must be different." };
  }
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(true));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const transferNumber = `TRF-${Date.now().toString().slice(-6)}`;
  const { data: trf, error } = await supabase
    .from("inventory_stock_transfers")
    .insert({
      organisation_id: orgId,
      source_outlet_id: parsed.data.sourceOutletId,
      destination_outlet_id: parsed.data.destinationOutletId,
      transfer_number: transferNumber,
      status: "requested",
      notes: parsed.data.notes || null,
      requested_by: ctx.userId,
    })
    .select("id")
    .single();

  if (error || !trf) return { error: error?.message ?? "Failed to create transfer." };

  const { error: itemsErr } = await supabase
    .from("inventory_stock_transfer_items")
    .insert(
      parsed.data.items.map((i) => ({
        transfer_id: trf.id,
        source_item_id: i.sourceItemId,
        quantity_requested: i.quantityRequested,
      }))
    );

  if (itemsErr) return { error: itemsErr.message };
  revalidatePath("/dashboard/inventory/transfers");
  return { success: true };
}

export async function advanceStockTransferAction(
  transferId: string,
  nextStatus: "approved" | "dispatched" | "received"
) {
  let ctx, orgId: string;
  try {
    ({ ctx, orgId } = await requireInventoryAccess(true));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: trf } = await supabase
    .from("inventory_stock_transfers")
    .select("*, items:inventory_stock_transfer_items(*, source_item:inventory_items!inventory_stock_transfer_items_source_item_id_fkey(*))")
    .eq("id", transferId)
    .eq("organisation_id", orgId)
    .maybeSingle();

  if (!trf) return { error: "Transfer not found." };

  if (nextStatus === "dispatched") {
    for (const line of trf.items ?? []) {
      const { error } = await supabase.rpc("post_inventory_movement", {
        p_organisation_id: orgId,
        p_outlet_id: trf.source_outlet_id,
        p_inventory_item_id: line.source_item_id,
        p_movement_type: "outlet_transfer",
        p_quantity_delta: -Math.abs(Number(line.quantity_requested)),
        p_reason: `Dispatched transfer ${trf.transfer_number}`,
        p_reference_type: "transfer_out",
        p_reference_id: trf.id,
        p_idempotency_key: `trf_out:${trf.id}:${line.id}`,
      });
      if (error) return { error: error.message };
    }
  }

  if (nextStatus === "received") {
    for (const line of trf.items ?? []) {
      const src = line.source_item;
      if (!src) continue;
      let destItemId = line.destination_item_id as string | null;
      if (!destItemId) {
        const { data: existingDest } = await supabase
          .from("inventory_items")
          .select("id")
          .eq("outlet_id", trf.destination_outlet_id)
          .eq("sku", src.sku)
          .maybeSingle();
        if (existingDest) {
          destItemId = existingDest.id;
        } else {
          const { data: createdDest } = await supabase
            .from("inventory_items")
            .insert({
              organisation_id: orgId,
              outlet_id: trf.destination_outlet_id,
              category_id: src.category_id,
              name: src.name,
              sku: src.sku,
              unit: src.unit,
              purchase_price: src.purchase_price,
              average_cost: src.average_cost,
              current_stock: 0,
            })
            .select("id")
            .single();
          destItemId = createdDest?.id ?? null;
        }
      }
      if (destItemId) {
        await supabase.rpc("post_inventory_movement", {
          p_organisation_id: orgId,
          p_outlet_id: trf.destination_outlet_id,
          p_inventory_item_id: destItemId,
          p_movement_type: "outlet_transfer",
          p_quantity_delta: Math.abs(Number(line.quantity_requested)),
          p_reason: `Received transfer ${trf.transfer_number}`,
          p_reference_type: "transfer_in",
          p_reference_id: trf.id,
          p_idempotency_key: `trf_in:${trf.id}:${line.id}`,
        });
      }
    }
  }

  await supabase
    .from("inventory_stock_transfers")
    .update({
      status: nextStatus,
      approved_by: nextStatus === "approved" ? ctx.userId : trf.approved_by,
      updated_at: new Date().toISOString(),
    })
    .eq("id", trf.id);

  revalidatePath("/dashboard/inventory/transfers");
  revalidatePath("/dashboard/inventory");
  return { success: true };
}

export async function saveInventorySettingsAction(input: {
  deductionPolicy: "on_acceptance" | "on_fulfilment";
  wastageApprovalThreshold: number;
  lowStockAlertsEnabled: boolean;
  expiryAlertDays: number;
}) {
  let orgId: string;
  try {
    orgId = (await requireInventoryAccess(true)).orgId;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("inventory_settings").upsert(
    {
      organisation_id: orgId,
      deduction_policy: input.deductionPolicy,
      wastage_approval_threshold: input.wastageApprovalThreshold,
      low_stock_alerts_enabled: input.lowStockAlertsEnabled,
      expiry_alert_days: input.expiryAlertDays,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "organisation_id" }
  );
  if (error) return { error: error.message };
  revalidatePath("/dashboard/inventory/settings");
  return { success: true };
}
