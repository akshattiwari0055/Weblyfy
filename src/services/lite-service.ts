import { redirect } from "next/navigation";
import { getAuthContext, type AuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireLiteDashboardContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login?next=/dashboard/lite");
  }

  if (ctx.memberships.length === 0 || !ctx.activeOrganisation) {
    redirect("/register/business");
  }

  if (ctx.activeOrganisation.business_mode !== "lite") {
    redirect("/dashboard");
  }

  return ctx;
}

export async function getLiteOverviewData(
  organisationId: string,
  outletId?: string | null
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      productCount: 0,
      orderCount: 0,
      qrCount: 0,
      hoursConfigured: false,
    };
  }

  const [productsRes, ordersRes, qrRes, hoursRes] = await Promise.all([
    supabase
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("organisation_id", organisationId),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("organisation_id", organisationId),
    outletId
      ? supabase
          .from("table_qr_tokens")
          .select("id", { count: "exact", head: true })
          .eq("outlet_id", outletId)
          .eq("is_active", true)
      : Promise.resolve({ count: 0 }),
    outletId
      ? supabase
          .from("outlet_business_hours")
          .select("id", { count: "exact", head: true })
          .eq("outlet_id", outletId)
      : Promise.resolve({ count: 0 }),
  ]);

  return {
    productCount: productsRes.count ?? 0,
    orderCount: ordersRes.count ?? 0,
    qrCount: qrRes.count ?? 0,
    hoursConfigured: (hoursRes.count ?? 0) > 0,
  };
}
