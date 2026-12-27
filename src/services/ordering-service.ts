import type {
  PublicMenuPayload,
  PublicOrderPayload,
} from "@/constants/ordering";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getPublicMenuByQr(
  token: string
): Promise<PublicMenuPayload | null> {
  if (!token || token.trim().length < 8) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_public_menu_by_qr", {
    p_token: token.trim(),
  });

  if (error || !data) {
    return null;
  }

  return data as PublicMenuPayload;
}

export async function getPublicOrderByToken(
  orderToken: string
): Promise<PublicOrderPayload | null> {
  if (!orderToken || orderToken.trim().length < 8) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_public_order_status", {
    p_order_token: orderToken.trim(),
  });

  if (error || !data) {
    return null;
  }

  return data as PublicOrderPayload;
}
