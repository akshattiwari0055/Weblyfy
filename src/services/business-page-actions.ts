"use server";

import { revalidatePath } from "next/cache";
import {
  isReservedBusinessSlug,
  normalizeBusinessSlug,
  type QrPosterTemplate,
} from "@/constants/business-page";
import { OWNER_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  businessAppearanceSchema,
  businessSlugSchema,
  liteCatalogueCategorySchema,
  liteCatalogueItemSchema,
} from "@/lib/validations/business-page";

async function requireOrgOwner() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation || !ctx.activeMembership) {
    throw new Error("No active business selected.");
  }
  const allowed =
    ctx.isPlatformAdmin || OWNER_ROLES.includes(ctx.activeMembership.role);
  if (!allowed) {
    throw new Error("Only business owners can update public page settings.");
  }
  return { ctx, org: ctx.activeOrganisation };
}

export async function updateBusinessSlugAction(rawSlug: string) {
  const normalized = normalizeBusinessSlug(rawSlug);
  const parsed = businessSlugSchema.safeParse(normalized);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid URL slug." };
  }
  if (isReservedBusinessSlug(parsed.data)) {
    return { error: "That URL name is reserved. Please choose another." };
  }

  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  if (org.slug === parsed.data) {
    return { success: true, slug: parsed.data };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: existing } = await supabase
    .from("organisations")
    .select("id")
    .eq("slug", parsed.data)
    .neq("id", org.id)
    .maybeSingle();

  if (existing) {
    return { error: "This business URL is already taken. Try adding your city." };
  }

  const { error: updErr } = await supabase
    .from("organisations")
    .update({ slug: parsed.data })
    .eq("id", org.id);

  if (updErr) return { error: updErr.message };

  await supabase.from("business_slug_history").upsert(
    {
      organisation_id: org.id,
      old_slug: org.slug,
      new_slug: parsed.data,
    },
    { onConflict: "old_slug" }
  );

  revalidatePath("/dashboard/business-page");
  revalidatePath(`/b/${org.slug}`);
  revalidatePath(`/b/${parsed.data}`);
  return { success: true, slug: parsed.data };
}

export async function saveBusinessAppearanceAction(input: unknown) {
  const parsed = businessAppearanceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid appearance settings." };
  }

  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const [orgRes, bpsRes, brandRes] = await Promise.all([
    supabase
      .from("organisations")
      .update({
        description: parsed.data.description || null,
        logo_url: parsed.data.logoUrl || null,
      })
      .eq("id", org.id),
    supabase.from("business_page_settings").upsert(
      {
        organisation_id: org.id,
        is_published: parsed.data.isPublished,
        temporarily_unavailable: parsed.data.temporarilyUnavailable,
        accepting_orders: parsed.data.acceptingOrders,
        accepting_bookings: parsed.data.acceptingBookings,
        whatsapp_enabled: parsed.data.whatsappEnabled,
        whatsapp_number: parsed.data.whatsappNumber || null,
        display_style: parsed.data.displayStyle,
        accent_color: parsed.data.accentColor,
        cover_image_url: parsed.data.coverImageUrl || null,
        hide_out_of_stock: parsed.data.hideOutOfStock,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "organisation_id" }
    ),
    supabase.from("organisation_branding").upsert(
      {
        organisation_id: org.id,
        logo_url: parsed.data.logoUrl || null,
        cover_image_url: parsed.data.coverImageUrl || null,
        primary_color: parsed.data.accentColor,
        instagram_url: parsed.data.instagramUrl || null,
        facebook_url: parsed.data.facebookUrl || null,
      },
      { onConflict: "organisation_id" }
    ),
  ]);

  const firstErr = orgRes.error || bpsRes.error || brandRes.error;
  if (firstErr) return { error: firstErr.message };

  revalidatePath("/dashboard/business-page");
  revalidatePath("/dashboard/business-page/appearance");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

async function ensureDefaultPublishedMenu(organisationId: string, outletId?: string | null) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Database not configured.");

  const { data: existing } = await supabase
    .from("menus")
    .select("id")
    .eq("organisation_id", organisationId)
    .eq("status", "published")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) return existing.id as string;

  const { data: created, error } = await supabase
    .from("menus")
    .insert({
      organisation_id: organisationId,
      name: "Main Catalogue",
      description: "Storefront products and services",
      menu_type: "all_day",
      status: "published",
      display_order: 0,
    })
    .select("id")
    .single();

  if (error || !created) throw new Error(error?.message ?? "Could not create catalogue.");

  if (outletId) {
    await supabase
      .from("outlet_menu_assignments")
      .insert({ outlet_id: outletId, menu_id: created.id, is_active: true });
  }

  return created.id as string;
}

export async function saveLiteCategoryAction(name: string) {
  const parsed = liteCatalogueCategorySchema.safeParse({ name });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  let ctx, org;
  try {
    ({ ctx, org } = await requireOrgOwner());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const menuId = await ensureDefaultPublishedMenu(org.id, ctx.activeOutlet?.id);
  const { error } = await supabase.from("menu_categories").insert({
    organisation_id: org.id,
    menu_id: menuId,
    name: parsed.data.name,
    is_active: true,
    display_order: 0,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/business-page/catalogue");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function saveLiteItemAction(input: unknown) {
  const parsed = liteCatalogueItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product or service." };
  }

  let ctx, org;
  try {
    ({ ctx, org } = await requireOrgOwner());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const menuId = await ensureDefaultPublishedMenu(org.id, ctx.activeOutlet?.id);

  let itemId = parsed.data.id;
  if (itemId) {
    const { error } = await supabase
      .from("menu_items")
      .update({
        category_id: parsed.data.categoryId,
        name: parsed.data.name,
        short_description: parsed.data.description || null,
        base_price: parsed.data.price,
        image_url: parsed.data.imageUrl || null,
        is_available: parsed.data.isAvailable,
        availability_status: parsed.data.isAvailable ? "available" : "out_of_stock",
      })
      .eq("id", itemId)
      .eq("organisation_id", org.id);
    if (error) return { error: error.message };
  } else {
    const { data: inserted, error } = await supabase
      .from("menu_items")
      .insert({
        organisation_id: org.id,
        menu_id: menuId,
        category_id: parsed.data.categoryId,
        name: parsed.data.name,
        short_description: parsed.data.description || null,
        base_price: parsed.data.price,
        image_url: parsed.data.imageUrl || null,
        is_available: parsed.data.isAvailable,
        availability_status: parsed.data.isAvailable ? "available" : "out_of_stock",
      })
      .select("id")
      .single();
    if (error || !inserted) return { error: error?.message ?? "Failed to add item." };
    itemId = inserted.id as string;
  }

  // Update featured items array in business_page_settings
  const { data: bps } = await supabase
    .from("business_page_settings")
    .select("featured_item_ids")
    .eq("organisation_id", org.id)
    .maybeSingle();

  const currentFeatured = new Set<string>(
    (bps?.featured_item_ids as string[] | null) ?? []
  );
  if (parsed.data.isFeatured && itemId) currentFeatured.add(itemId);
  if (!parsed.data.isFeatured && itemId) currentFeatured.delete(itemId);

  await supabase.from("business_page_settings").upsert(
    {
      organisation_id: org.id,
      featured_item_ids: Array.from(currentFeatured),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "organisation_id" }
  );

  revalidatePath("/dashboard/business-page/catalogue");
  revalidatePath("/dashboard/lite");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function toggleLiteItemAvailabilityAction(
  itemId: string,
  isAvailable: boolean
) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("menu_items")
    .update({
      is_available: isAvailable,
      availability_status: isAvailable ? "available" : "out_of_stock",
    })
    .eq("id", itemId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/business-page/catalogue");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function ensureOrRegenerateBusinessQrAction(
  posterTemplate: QrPosterTemplate = "branded",
  forceRegenerate = false
) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  if (!forceRegenerate) {
    const { data: existing } = await supabase
      .from("business_qr_tokens")
      .select("*")
      .eq("organisation_id", org.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (existing) return { success: true, qr: existing };
  }

  await supabase
    .from("business_qr_tokens")
    .update({ is_active: false, revoked_at: new Date().toISOString() })
    .eq("organisation_id", org.id)
    .eq("is_active", true);

  const { data: created, error } = await supabase
    .from("business_qr_tokens")
    .insert({
      organisation_id: org.id,
      poster_template: posterTemplate,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !created) return { error: error?.message ?? "Failed to generate QR." };

  revalidatePath("/dashboard/business-page/qr");
  revalidatePath("/dashboard/lite");
  return { success: true, qr: created };
}
