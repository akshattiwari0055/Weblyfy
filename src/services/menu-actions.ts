"use server";

import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  categorySchema,
  menuItemSchema,
  menuSchema,
  modifierGroupsListSchema,
  outletOverridesListSchema,
  variantListSchema,
  type CategoryInput,
  type MenuInput,
  type MenuItemInput,
} from "@/lib/validations/menu";

async function requireMenuManagerContext() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.activeOrganisation || !ctx.activeMembership) {
    return { error: "Authorised organisation membership required." as const };
  }

  if (ctx.activeOrganisation.status !== "approved") {
    return { error: "Organisation must be approved first." as const };
  }

  if (
    !ctx.isPlatformAdmin &&
    !MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
  ) {
    return { error: "Insufficient permissions to manage menus." as const };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." as const };

  return {
    supabase,
    ctx,
    organisationId: ctx.activeOrganisation.id,
  };
}

export async function createMenuAction(input: MenuInput) {
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid menu data." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, ctx, organisationId } = auth;
  const { outletIds, schedule_start, schedule_end, ...fields } = parsed.data;

  // Verify every outletId belongs to this organisation
  const validOutletIds = outletIds.filter((id) =>
    ctx.outlets.some((o) => o.id === id)
  );

  const { data: created, error } = await supabase
    .from("menus")
    .insert({
      organisation_id: organisationId,
      ...fields,
      availability_schedule: {
        days: [0, 1, 2, 3, 4, 5, 6],
        start: schedule_start,
        end: schedule_end,
      },
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: error?.message ?? "Failed to create menu." };
  }

  if (validOutletIds.length > 0) {
    await supabase.from("outlet_menu_assignments").insert(
      validOutletIds.map((outletId) => ({
        outlet_id: outletId,
        menu_id: created.id,
        is_active: true,
      }))
    );
  }

  revalidatePath("/dashboard/menu");
  return { success: true, menuId: created.id };
}

export async function updateMenuAction(menuId: string, input: MenuInput) {
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid menu data." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, ctx, organisationId } = auth;
  const { outletIds, schedule_start, schedule_end, ...fields } = parsed.data;

  const { error } = await supabase
    .from("menus")
    .update({
      ...fields,
      availability_schedule: {
        days: [0, 1, 2, 3, 4, 5, 6],
        start: schedule_start,
        end: schedule_end,
      },
    })
    .eq("id", menuId)
    .eq("organisation_id", organisationId);

  if (error) return { error: error.message };

  const validOutletIds = outletIds.filter((id) =>
    ctx.outlets.some((o) => o.id === id)
  );

  await supabase
    .from("outlet_menu_assignments")
    .delete()
    .eq("menu_id", menuId);

  if (validOutletIds.length > 0) {
    await supabase.from("outlet_menu_assignments").insert(
      validOutletIds.map((outletId) => ({
        outlet_id: outletId,
        menu_id: menuId,
        is_active: true,
      }))
    );
  }

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function updateMenuStatusAction(
  menuId: string,
  status: "draft" | "published" | "archived"
) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("menus")
    .update({ status })
    .eq("id", menuId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function duplicateMenuAction(menuId: string) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;

  const { data: source } = await supabase
    .from("menus")
    .select("*")
    .eq("id", menuId)
    .eq("organisation_id", organisationId)
    .single();

  if (!source) return { error: "Menu not found." };

  const { data: newMenu, error } = await supabase
    .from("menus")
    .insert({
      organisation_id: organisationId,
      name: `${source.name} (Copy)`,
      description: source.description,
      menu_type: source.menu_type,
      status: "draft",
      availability_schedule: source.availability_schedule,
    })
    .select("id")
    .single();

  if (error || !newMenu) {
    return { error: error?.message ?? "Could not duplicate menu." };
  }

  const { data: cats } = await supabase
    .from("menu_categories")
    .select("*")
    .eq("menu_id", menuId)
    .order("display_order", { ascending: true });

  const catMap = new Map<string, string>();
  for (const c of cats ?? []) {
    const { data: newCat } = await supabase
      .from("menu_categories")
      .insert({
        organisation_id: organisationId,
        menu_id: newMenu.id,
        name: c.name,
        description: c.description,
        image_url: c.image_url,
        display_order: c.display_order,
        is_active: c.is_active,
      })
      .select("id")
      .single();
    if (newCat) catMap.set(c.id, newCat.id);
  }

  const { data: items } = await supabase
    .from("menu_items")
    .select("*")
    .eq("menu_id", menuId)
    .order("display_order", { ascending: true });

  for (const item of items ?? []) {
    const targetCatId = catMap.get(item.category_id);
    if (!targetCatId) continue;
    await supabase.from("menu_items").insert({
      organisation_id: organisationId,
      menu_id: newMenu.id,
      category_id: targetCatId,
      name: item.name,
      short_description: item.short_description,
      detailed_description: item.detailed_description,
      image_url: item.image_url,
      display_order: item.display_order,
      tags: item.tags,
      base_price: item.base_price,
      discounted_price: item.discounted_price,
      tax_category: item.tax_category,
      use_variant_pricing: item.use_variant_pricing,
      is_available: item.is_available,
      availability_status: item.availability_status,
      prep_time_minutes: item.prep_time_minutes,
      calories: item.calories,
      serving_size: item.serving_size,
      allergen_info: item.allergen_info,
    });
  }

  revalidatePath("/dashboard/menu");
  return { success: true, menuId: newMenu.id };
}

export async function createCategoryAction(input: CategoryInput) {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;
  const { menuId, ...fields } = parsed.data;

  const { count } = await supabase
    .from("menu_categories")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);

  const { data, error } = await supabase
    .from("menu_categories")
    .insert({
      organisation_id: organisationId,
      menu_id: menuId,
      ...fields,
      display_order: count ?? 0,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to create category." };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true, categoryId: data.id };
}

export async function updateCategoryAction(
  categoryId: string,
  input: CategoryInput
) {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { menuId, ...fields } = parsed.data;

  const { error } = await auth.supabase
    .from("menu_categories")
    .update(fields)
    .eq("id", categoryId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function deleteCategoryAction(categoryId: string, menuId: string) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { count } = await auth.supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId);

  if ((count ?? 0) > 0) {
    return {
      error: `Cannot delete category with ${count} item(s). Reassign or remove the items first.`,
    };
  }

  const { error } = await auth.supabase
    .from("menu_categories")
    .delete()
    .eq("id", categoryId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function reorderCategoriesAction(
  menuId: string,
  orderedCategoryIds: string[]
) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  for (let i = 0; i < orderedCategoryIds.length; i++) {
    await auth.supabase
      .from("menu_categories")
      .update({ display_order: i })
      .eq("id", orderedCategoryIds[i])
      .eq("menu_id", menuId)
      .eq("organisation_id", auth.organisationId);
  }

  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function createMenuItemAction(input: MenuItemInput) {
  const parsed = menuItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;
  const { menuId, ...fields } = parsed.data;

  const { data, error } = await supabase
    .from("menu_items")
    .insert({
      organisation_id: organisationId,
      menu_id: menuId,
      ...fields,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to create item." };
  }

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true, itemId: data.id };
}

export async function updateMenuItemAction(
  itemId: string,
  input: MenuItemInput
) {
  const parsed = menuItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { menuId, ...fields } = parsed.data;

  const { error } = await auth.supabase
    .from("menu_items")
    .update(fields)
    .eq("id", itemId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  revalidatePath(`/dashboard/menu/items/${itemId}`);
  return { success: true };
}

export async function duplicateMenuItemAction(itemId: string) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;

  const { data: src } = await supabase
    .from("menu_items")
    .select("*")
    .eq("id", itemId)
    .eq("organisation_id", organisationId)
    .single();

  if (!src) return { error: "Item not found." };

  const { data: created, error } = await supabase
    .from("menu_items")
    .insert({
      organisation_id: organisationId,
      menu_id: src.menu_id,
      category_id: src.category_id,
      name: `${src.name} (Copy)`,
      short_description: src.short_description,
      detailed_description: src.detailed_description,
      image_url: src.image_url,
      tags: src.tags,
      base_price: src.base_price,
      discounted_price: src.discounted_price,
      tax_category: src.tax_category,
      use_variant_pricing: src.use_variant_pricing,
      is_available: src.is_available,
      availability_status: src.availability_status,
      prep_time_minutes: src.prep_time_minutes,
      calories: src.calories,
      serving_size: src.serving_size,
      allergen_info: src.allergen_info,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: error?.message ?? "Could not duplicate item." };
  }

  revalidatePath(`/dashboard/menu/${src.menu_id}`);
  return { success: true, itemId: created.id };
}

export async function deleteMenuItemAction(itemId: string, menuId: string) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from("menu_items")
    .delete()
    .eq("id", itemId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/menu");
  revalidatePath(`/dashboard/menu/${menuId}`);
  return { success: true };
}

export async function bulkUpdateItemAvailabilityAction(
  itemIds: string[],
  isAvailable: boolean
) {
  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  if (itemIds.length === 0) return { error: "Select at least one item." };

  const { error } = await auth.supabase
    .from("menu_items")
    .update({
      is_available: isAvailable,
      availability_status: isAvailable ? "available" : "temporarily_unavailable",
    })
    .in("id", itemIds)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/menu");
  return { success: true };
}

export async function saveItemVariantsAction(
  itemId: string,
  variants: {
    name: string;
    price: number;
    sku?: string | null;
    is_available: boolean;
  }[]
) {
  const parsed = variantListSchema.safeParse(variants);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid variants." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;

  const { data: item } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", itemId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!item) return { error: "Menu item not found." };

  await supabase.from("menu_item_variants").delete().eq("item_id", itemId);

  if (parsed.data.length > 0) {
    const { error } = await supabase.from("menu_item_variants").insert(
      parsed.data.map((v, idx) => ({
        item_id: itemId,
        name: v.name,
        price: v.price,
        sku: v.sku || null,
        is_available: v.is_available,
        display_order: idx,
      }))
    );
    if (error) return { error: error.message };
  }

  revalidatePath(`/dashboard/menu/items/${itemId}`);
  return { success: true };
}

export async function saveItemModifierGroupsAction(
  itemId: string,
  groups: {
    name: string;
    is_required: boolean;
    min_selections: number;
    max_selections: number;
    options: { name: string; price: number; is_available: boolean }[];
  }[]
) {
  const parsed = modifierGroupsListSchema.safeParse(groups);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid add-on groups.",
    };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;

  const { data: item } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", itemId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!item) return { error: "Menu item not found." };

  await supabase.from("modifier_groups").delete().eq("item_id", itemId);

  for (let i = 0; i < parsed.data.length; i++) {
    const g = parsed.data[i];
    const { data: createdGroup, error: gErr } = await supabase
      .from("modifier_groups")
      .insert({
        organisation_id: organisationId,
        item_id: itemId,
        name: g.name,
        is_required: g.is_required,
        min_selections: g.min_selections,
        max_selections: g.max_selections,
        display_order: i,
      })
      .select("id")
      .single();

    if (gErr || !createdGroup) {
      return { error: gErr?.message ?? "Failed to save add-on group." };
    }

    const { error: oErr } = await supabase.from("modifier_options").insert(
      g.options.map((opt, idx) => ({
        group_id: createdGroup.id,
        name: opt.name,
        price: opt.price,
        is_available: opt.is_available,
        display_order: idx,
      }))
    );

    if (oErr) return { error: oErr.message };
  }

  revalidatePath(`/dashboard/menu/items/${itemId}`);
  return { success: true };
}

export async function saveOutletOverridesAction(
  itemId: string,
  overrides: {
    outlet_id: string;
    price_override: number | null;
    is_available: boolean;
  }[]
) {
  const parsed = outletOverridesListSchema.safeParse(overrides);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid overrides." };
  }

  const auth = await requireMenuManagerContext();
  if ("error" in auth) return { error: auth.error };

  const { supabase, ctx, organisationId } = auth;

  const { data: item } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", itemId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!item) return { error: "Menu item not found." };

  const validOverrides = parsed.data.filter((ov) =>
    ctx.outlets.some((o) => o.id === ov.outlet_id)
  );

  for (const ov of validOverrides) {
    const { error } = await supabase.from("outlet_item_overrides").upsert(
      {
        outlet_id: ov.outlet_id,
        item_id: itemId,
        price_override: ov.price_override,
        is_available: ov.is_available,
      },
      { onConflict: "outlet_id,item_id" }
    );
    if (error) return { error: error.message };
  }

  revalidatePath(`/dashboard/menu/items/${itemId}`);
  return { success: true };
}
