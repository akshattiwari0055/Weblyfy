import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Broadcasts an immediate order status/payment update to the customer's
 * live tracking page so unauthenticated (`anon`) customers see updates
 * in under a second without waiting for polling.
 */
export function broadcastLiteOrderUpdate(
  orderToken: string | null | undefined,
  patch: { lite_status?: string; payment_status?: string }
): void {
  if (!orderToken || typeof window === "undefined") return;
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return;

  const channel = supabase.channel(`lite-order-broadcast-${orderToken}`);
  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      void channel
        .send({
          type: "broadcast",
          event: "status_update",
          payload: patch,
        })
        .finally(() => {
          window.setTimeout(() => {
            void supabase.removeChannel(channel);
          }, 500);
        });
    }
  });
}
