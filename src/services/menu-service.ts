import type {
  MenuCategoryRecord,
  MenuItemRecord,
  MenuItemVariantRecord,
  MenuRecord,
  ModifierGroupRecord,
  ModifierOptionRecord,
  OutletItemOverrideRecord,
} from "@/constants/menu";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getMenuDashboardData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      menus: [] as MenuRecord[],
      categories: [] as MenuCategoryRecord[],
      items: [] as MenuItemRecord[],
      assignments: [] as { outlet_id: string; menu_id: string }[],
    };
  }

  const [menusRes, catsRes, itemsRes, assignRes] = await Promise.all([
    supabase
      .from("menus")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("menu_categories")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true }),
    supabase.from("outlet_menu_assignments").select("outlet_id, menu_id"),
  ]);

  return {
    menus: (menusRes.data as MenuRecord[] | null) ?? [],
    categories: (catsRes.data as MenuCategoryRecord[] | null) ?? [],
    items: (itemsRes.data as MenuItemRecord[] | null) ?? [],
    assignments:
      (assignRes.data as { outlet_id: string; menu_id: string }[] | null) ??
      [],
  };
}

export async function getMenuDetailData(
  menuId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: menu } = await supabase
    .from("menus")
    .select("*")
    .eq("id", menuId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!menu) return null;

  const [catsRes, itemsRes, assignRes] = await Promise.all([
    supabase
      .from("menu_categories")
      .select("*")
      .eq("menu_id", menuId)
      .order("display_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select("*")
      .eq("menu_id", menuId)
      .order("display_order", { ascending: true }),
    supabase
      .from("outlet_menu_assignments")
      .select("outlet_id, is_active")
      .eq("menu_id", menuId),
  ]);

  const items = (itemsRes.data as MenuItemRecord[] | null) ?? [];
  const itemIds = items.map((i) => i.id);

  let variants: MenuItemVariantRecord[] = [];
  let modifierGroups: ModifierGroupRecord[] = [];

  if (itemIds.length > 0) {
    const [varRes, mgRes] = await Promise.all([
      supabase
        .from("menu_item_variants")
        .select("*")
        .in("item_id", itemIds)
        .order("display_order", { ascending: true }),
      supabase
        .from("modifier_groups")
        .select("*")
        .in("item_id", itemIds)
        .order("display_order", { ascending: true }),
    ]);

    variants = (varRes.data as MenuItemVariantRecord[] | null) ?? [];
    const rawGroups =
      (mgRes.data as Omit<ModifierGroupRecord, "options">[] | null) ?? [];

    if (rawGroups.length > 0) {
      const { data: optsData } = await supabase
        .from("modifier_options")
        .select("*")
        .in(
          "group_id",
          rawGroups.map((g) => g.id)
        )
        .order("display_order", { ascending: true });

      const opts = (optsData as ModifierOptionRecord[] | null) ?? [];
      modifierGroups = rawGroups.map((g) => ({
        ...g,
        options: opts.filter((o) => o.group_id === g.id),
      }));
    }
  }

  return {
    menu: menu as MenuRecord,
    categories: (catsRes.data as MenuCategoryRecord[] | null) ?? [],
    items,
    variants,
    modifierGroups,
    assignedOutletIds: (
      (assignRes.data as { outlet_id: string }[] | null) ?? []
    ).map((a) => a.outlet_id),
  };
}

export async function getMenuItemDetailData(
  itemId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: item } = await supabase
    .from("menu_items")
    .select("*")
    .eq("id", itemId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!item) return null;

  const [catsRes, varRes, mgRes, ovRes] = await Promise.all([
    supabase
      .from("menu_categories")
      .select("*")
      .eq("menu_id", item.menu_id)
      .order("display_order", { ascending: true }),
    supabase
      .from("menu_item_variants")
      .select("*")
      .eq("item_id", itemId)
      .order("display_order", { ascending: true }),
    supabase
      .from("modifier_groups")
      .select("*")
      .eq("item_id", itemId)
      .order("display_order", { ascending: true }),
    supabase
      .from("outlet_item_overrides")
      .select("*")
      .eq("item_id", itemId),
  ]);

  const rawGroups =
    (mgRes.data as Omit<ModifierGroupRecord, "options">[] | null) ?? [];
  let modifierGroups: ModifierGroupRecord[] = [];

  if (rawGroups.length > 0) {
    const { data: optsData } = await supabase
      .from("modifier_options")
      .select("*")
      .in(
        "group_id",
        rawGroups.map((g) => g.id)
      )
      .order("display_order", { ascending: true });

    const opts = (optsData as ModifierOptionRecord[] | null) ?? [];
    modifierGroups = rawGroups.map((g) => ({
      ...g,
      options: opts.filter((o) => o.group_id === g.id),
    }));
  }

  return {
    item: item as MenuItemRecord,
    categories: (catsRes.data as MenuCategoryRecord[] | null) ?? [],
    variants: (varRes.data as MenuItemVariantRecord[] | null) ?? [],
    modifierGroups,
    overrides: (ovRes.data as OutletItemOverrideRecord[] | null) ?? [],
  };
}
