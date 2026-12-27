import type {
  DiningSectionRecord,
  FloorLayoutRecord,
  RestaurantTableRecord,
  TableQrTokenRecord,
  TableStatusValue,
} from "@/constants/tables";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getOutletFloorData(
  outletId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      sections: [] as DiningSectionRecord[],
      tables: [] as RestaurantTableRecord[],
      qrTokens: [] as TableQrTokenRecord[],
      layout: null as FloorLayoutRecord | null,
    };
  }

  const [sectionsRes, tablesRes, qrRes, layoutRes] = await Promise.all([
    supabase
      .from("dining_sections")
      .select("*")
      .eq("outlet_id", outletId)
      .eq("organisation_id", organisationId)
      .order("display_order", { ascending: true }),
    supabase
      .from("restaurant_tables")
      .select("*")
      .eq("outlet_id", outletId)
      .eq("organisation_id", organisationId)
      .order("table_number", { ascending: true }),
    supabase
      .from("table_qr_tokens")
      .select("*")
      .eq("outlet_id", outletId)
      .eq("organisation_id", organisationId)
      .eq("is_active", true),
    supabase
      .from("floor_layouts")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
  ]);

  return {
    sections: (sectionsRes.data as DiningSectionRecord[] | null) ?? [],
    tables: (tablesRes.data as RestaurantTableRecord[] | null) ?? [],
    qrTokens: (qrRes.data as TableQrTokenRecord[] | null) ?? [],
    layout: (layoutRes.data as FloorLayoutRecord | null) ?? null,
  };
}

export interface PublicResolvedQrTable {
  organisation_name: string;
  outlet_name: string;
  outlet_city: string | null;
  section_name: string;
  table_number: string;
  capacity: number;
  table_status: TableStatusValue;
}

export async function resolvePublicTableQr(
  token: string
): Promise<PublicResolvedQrTable | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase.rpc("resolve_table_qr", {
    p_token: token,
  });

  const rows = data as PublicResolvedQrTable[] | null;
  return rows && rows.length > 0 ? rows[0] : null;
}
