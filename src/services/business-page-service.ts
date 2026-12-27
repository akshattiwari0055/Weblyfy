import { cache } from "react";
import type { PublicBusinessPagePayload } from "@/constants/business-page";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getPublicBusinessPageBySlug = cache(async function getPublicBusinessPageBySlug(
  slug: string
): Promise<PublicBusinessPagePayload | null> {
  if (!slug || !slug.trim()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_public_business_page", {
    p_slug: slug.trim().toLowerCase(),
  });

  if (error || !data) return null;
  return data as PublicBusinessPagePayload;
});

export async function getOwnerBusinessPageData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      organisation: null,
      settings: null,
      branding: null,
      qrToken: null,
      categories: [],
      items: [],
    };
  }

  const [orgRes, settingsRes, brandRes, qrRes, catRes, itemRes] =
    await Promise.all([
      supabase
        .from("organisations")
        .select("*")
        .eq("id", organisationId)
        .maybeSingle(),
      supabase
        .from("business_page_settings")
        .select("*")
        .eq("organisation_id", organisationId)
        .maybeSingle(),
      supabase
        .from("organisation_branding")
        .select("*")
        .eq("organisation_id", organisationId)
        .maybeSingle(),
      supabase
        .from("business_qr_tokens")
        .select("*")
        .eq("organisation_id", organisationId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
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
    ]);

  return {
    organisation: orgRes.data ?? null,
    settings: settingsRes.data ?? null,
    branding: brandRes.data ?? null,
    qrToken: qrRes.data ?? null,
    categories: catRes.data ?? [],
    items: itemRes.data ?? [],
  };
}

export const getBusinessPageSettingsOnly = cache(async function getBusinessPageSettingsOnly(
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("business_page_settings")
    .select("*")
    .eq("organisation_id", organisationId)
    .maybeSingle();
  return data ?? null;
});

export const getOwnerCatalogueData = cache(async function getOwnerCatalogueData(
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { categories: [], items: [], featuredIds: [] as string[] };
  }

  const [catRes, itemRes, settingsRes] = await Promise.all([
    supabase
      .from("menu_categories")
      .select("id, name")
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true }),
    supabase
      .from("menu_items")
      .select("id, category_id, name, short_description, base_price, image_url, is_available")
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true }),
    supabase
      .from("business_page_settings")
      .select("featured_item_ids")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
  ]);

  return {
    categories: catRes.data ?? [],
    items: itemRes.data ?? [],
    featuredIds: (settingsRes.data?.featured_item_ids as string[] | null) ?? [],
  };
});
