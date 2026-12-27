import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getInventoryOverviewData(
  organisationId: string,
  outletId?: string | null
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      items: [],
      pendingPOs: 0,
      movements: [],
      wastageToday: 0,
      consumptionToday: 0,
      lowStockItems: [],
      outOfStockItems: [],
      totalValue: 0,
    };
  }

  const todayIso = new Date();
  todayIso.setHours(0, 0, 0, 0);

  let itemsQuery = supabase
    .from("inventory_items")
    .select("*, category:inventory_categories(name), supplier:inventory_suppliers(name), outlet:restaurant_outlets(name)")
    .eq("organisation_id", organisationId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (outletId) {
    itemsQuery = itemsQuery.eq("outlet_id", outletId);
  }

  let poQuery = supabase
    .from("purchase_orders")
    .select("id", { count: "exact", head: true })
    .eq("organisation_id", organisationId)
    .in("status", ["draft", "pending_approval", "approved", "ordered", "partially_received"]);

  if (outletId) {
    poQuery = poQuery.eq("outlet_id", outletId);
  }

  let movQuery = supabase
    .from("inventory_stock_movements")
    .select("*, item:inventory_items(name, unit, sku), outlet:restaurant_outlets(name)")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (outletId) {
    movQuery = movQuery.eq("outlet_id", outletId);
  }

  let wasteQuery = supabase
    .from("inventory_wastage_logs")
    .select("estimated_loss")
    .eq("organisation_id", organisationId)
    .gte("created_at", todayIso.toISOString());

  if (outletId) {
    wasteQuery = wasteQuery.eq("outlet_id", outletId);
  }

  const [itemsRes, poRes, movRes, wasteRes] = await Promise.all([
    itemsQuery,
    poQuery,
    movQuery,
    wasteQuery,
  ]);

  const items = itemsRes.data ?? [];
  const movements = movRes.data ?? [];

  const totalValue = items.reduce(
    (sum, item) => sum + Number(item.current_stock) * Number(item.average_cost || item.purchase_price || 0),
    0
  );
  const outOfStockItems = items.filter((i) => Number(i.current_stock) <= 0);
  const lowStockItems = items.filter(
    (i) => Number(i.current_stock) > 0 && Number(i.current_stock) <= Number(i.reorder_level || i.min_stock || 0)
  );
  const wastageToday = (wasteRes.data ?? []).reduce(
    (sum, w) => sum + Number(w.estimated_loss || 0),
    0
  );
  const consumptionToday = movements
    .filter(
      (m) =>
        m.movement_type === "recipe_consumption" &&
        new Date(m.created_at) >= todayIso
    )
    .reduce((sum, m) => sum + Math.abs(Number(m.quantity_delta)), 0);

  return {
    items,
    pendingPOs: poRes.count ?? 0,
    movements,
    wastageToday,
    consumptionToday,
    lowStockItems,
    outOfStockItems,
    totalValue,
  };
}

export async function getInventoryCategories(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("inventory_categories")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("name", { ascending: true });
  return data ?? [];
}

export async function getInventorySuppliers(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("inventory_suppliers")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("name", { ascending: true });
  return data ?? [];
}

export async function getSupplierById(organisationId: string, supplierId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const [supRes, poRes] = await Promise.all([
    supabase
      .from("inventory_suppliers")
      .select("*")
      .eq("organisation_id", organisationId)
      .eq("id", supplierId)
      .maybeSingle(),
    supabase
      .from("purchase_orders")
      .select("*, outlet:restaurant_outlets(name)")
      .eq("organisation_id", organisationId)
      .eq("supplier_id", supplierId)
      .order("created_at", { ascending: false }),
  ]);
  if (!supRes.data) return null;
  return { supplier: supRes.data, purchaseOrders: poRes.data ?? [] };
}

export async function getInventoryItemById(organisationId: string, itemId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const [itemRes, movRes] = await Promise.all([
    supabase
      .from("inventory_items")
      .select("*, category:inventory_categories(name), supplier:inventory_suppliers(name), outlet:restaurant_outlets(name)")
      .eq("organisation_id", organisationId)
      .eq("id", itemId)
      .maybeSingle(),
    supabase
      .from("inventory_stock_movements")
      .select("*")
      .eq("organisation_id", organisationId)
      .eq("inventory_item_id", itemId)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);
  if (!itemRes.data) return null;
  return { item: itemRes.data, movements: movRes.data ?? [] };
}

export async function getPurchaseOrders(organisationId: string, outletId?: string | null) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  let q = supabase
    .from("purchase_orders")
    .select("*, supplier:inventory_suppliers(name), outlet:restaurant_outlets(name)")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  if (outletId) q = q.eq("outlet_id", outletId);
  const { data } = await q;
  return data ?? [];
}

export async function getPurchaseOrderById(organisationId: string, poId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const [poRes, itemsRes, grnRes] = await Promise.all([
    supabase
      .from("purchase_orders")
      .select("*, supplier:inventory_suppliers(name, phone, email, gstin), outlet:restaurant_outlets(name)")
      .eq("organisation_id", organisationId)
      .eq("id", poId)
      .maybeSingle(),
    supabase
      .from("purchase_order_items")
      .select("*, item:inventory_items(id, name, sku, unit)")
      .eq("purchase_order_id", poId),
    supabase
      .from("goods_received_notes")
      .select("*")
      .eq("organisation_id", organisationId)
      .eq("purchase_order_id", poId)
      .order("received_at", { ascending: false }),
  ]);
  if (!poRes.data) return null;
  return { po: poRes.data, items: itemsRes.data ?? [], grns: grnRes.data ?? [] };
}

export async function getRecipes(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { recipes: [], menuItems: [] };
  const [recRes, menuRes] = await Promise.all([
    supabase
      .from("recipes")
      .select("*, menu_item:menu_items(id, name, base_price), outlet:restaurant_outlets(name), ingredients:recipe_ingredients(*, item:inventory_items(id, name, unit, average_cost, purchase_price, current_stock))")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("menu_items")
      .select("id, name, base_price")
      .eq("organisation_id", organisationId)
      .order("name", { ascending: true }),
  ]);
  return { recipes: recRes.data ?? [], menuItems: menuRes.data ?? [] };
}

export async function getWastageLogs(organisationId: string, outletId?: string | null) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  let q = supabase
    .from("inventory_wastage_logs")
    .select("*, item:inventory_items(name, unit, sku), outlet:restaurant_outlets(name)")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (outletId) q = q.eq("outlet_id", outletId);
  const { data } = await q;
  return data ?? [];
}

export async function getStockTransfers(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("inventory_stock_transfers")
    .select("*, source:restaurant_outlets!inventory_stock_transfers_source_outlet_id_fkey(name), destination:restaurant_outlets!inventory_stock_transfers_destination_outlet_id_fkey(name), items:inventory_stock_transfer_items(*, source_item:inventory_items!inventory_stock_transfer_items_source_item_id_fkey(name, unit, sku))")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getStockCounts(organisationId: string, outletId?: string | null) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  let q = supabase
    .from("inventory_stock_counts")
    .select("*, outlet:restaurant_outlets(name), items:inventory_stock_count_items(*, item:inventory_items(name, unit, sku))")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  if (outletId) q = q.eq("outlet_id", outletId);
  const { data } = await q;
  return data ?? [];
}

export async function getInventorySettings(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("inventory_settings")
    .select("*")
    .eq("organisation_id", organisationId)
    .maybeSingle();
  return data;
}
