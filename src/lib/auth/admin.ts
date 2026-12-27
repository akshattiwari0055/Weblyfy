import { redirect } from "next/navigation";
import { getAuthContext, type AuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Server Component guard for all /admin routes.
 * Verifies authentication and independent membership in public.platform_admins.
 */
export async function requirePlatformAdmin(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login?next=/admin");
  }

  if (!ctx.isPlatformAdmin) {
    redirect("/overview");
  }

  return ctx;
}

/**
 * Server Action guard for all admin mutations.
 * Never trusts client-supplied role flags.
 */
export async function assertPlatformAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase is not configured." as const };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { error: "Authentication required." as const };
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("platform_admins")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    return { error: "Platform Super Admin privileges required." as const };
  }

  return {
    supabase,
    userId: user.id,
    userEmail: user.email ?? "admin@weblyfy.in",
  };
}
