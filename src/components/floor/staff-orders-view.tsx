"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChefHat, Utensils } from "lucide-react";
import { toast } from "sonner";
import type { FloorOrderRow } from "@/constants/floor";
import { formatMoney } from "@/constants/ordering";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { markOrderServedAction } from "@/services/floor-actions";
import type { RestaurantOutlet } from "@/types/database";
import { StaffShell } from "@/components/floor/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface StaffOrdersViewProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  orders: FloorOrderRow[];
}

export function StaffOrdersView({
  outlet,
  outlets,
  staffName,
  isManager,
  orders,
}: StaffOrdersViewProps) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<
    "all" | "ready" | "preparing" | "served"
  >("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const ch = supabase
      .channel(`staff-orders-${outlet.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [outlet.id, router]);

  const filtered = React.useMemo(() => {
    if (filter === "all") return orders;
    if (filter === "preparing") {
      return orders.filter(
        (o) =>
          o.status === "received" ||
          o.status === "confirmed" ||
          o.status === "preparing"
      );
    }
    return orders.filter((o) => o.status === filter);
  }, [filter, orders]);

  async function handleServe(orderId: string, allowOverride = false) {
    setBusyId(orderId);
    const res = await markOrderServedAction({ orderId, allowOverride });
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Order marked as served.");
    router.refresh();
  }

  return (
    <StaffShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Active Service Orders</h1>
            <p className="text-xs text-muted-foreground">
              Track kitchen progress and mark ready orders as served.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-border bg-surface p-1">
            {(
              [
                { id: "all", label: "All Active" },
                { id: "ready", label: "Ready to Serve" },
                { id: "preparing", label: "In Kitchen" },
                { id: "served", label: "Served" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                  filter === f.id
                    ? "bg-[#E62E4D] text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted-foreground">
            No orders in this view.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((order) => {
              const isReady = order.status === "ready";
              return (
                <div
                  key={order.id}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border bg-surface p-4 space-y-3",
                    isReady
                      ? "border-emerald-400 ring-1 ring-emerald-500/25"
                      : "border-border"
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-bold">
                            #{order.order_number}
                          </span>
                          <Link
                            href={`/staff/tables/${order.table_id}?outlet=${outlet.id}`}
                          >
                            <Badge variant="outline" className="font-mono">
                              Table {order.table_number}
                            </Badge>
                          </Link>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleTimeString(
                            "en-IN",
                            { hour: "2-digit", minute: "2-digit" }
                          )}{" "}
                          • {formatMoney(order.total_amount, order.currency)}
                        </p>
                      </div>

                      <Badge
                        className={cn(
                          "capitalize",
                          isReady
                            ? "bg-emerald-600 text-white"
                            : "bg-muted text-foreground"
                        )}
                      >
                        {order.status}
                      </Badge>
                    </div>

                    <div className="divide-y divide-border/70 rounded-lg border border-border/70 bg-muted/20 text-xs">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <div>
                            <p className="font-medium">
                              {item.quantity} &times; {item.item_name}
                              {item.variant_name
                                ? ` (${item.variant_name})`
                                : ""}
                            </p>
                            {item.modifiers.length > 0 && (
                              <p className="text-[11px] text-muted-foreground">
                                +{" "}
                                {item.modifiers
                                  .map((m) => m.option_name)
                                  .join(", ")}
                              </p>
                            )}
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] capitalize",
                              item.kitchen_status === "ready" &&
                                "border-emerald-300 text-emerald-700"
                            )}
                          >
                            {item.kitchen_status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-border pt-3">
                    {isReady ? (
                      <Button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => void handleServe(order.id)}
                        className="w-full bg-emerald-600 text-white hover:bg-emerald-500"
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        Mark Served to Table
                      </Button>
                    ) : order.status === "served" ? (
                      <div className="space-y-2">
                        <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600">
                          <Utensils className="h-3.5 w-3.5" />
                          Served — ready for POS billing
                        </p>
                        <Button asChild size="sm" variant="outline" className="w-full text-xs">
                          <Link href={`/pos/checkout/${order.id}?outlet=${outlet.id}`}>
                            Collect Payment &amp; Complete
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <ChefHat className="h-3.5 w-3.5" />
                          In kitchen ({order.status})
                        </span>
                        {isManager && order.status === "preparing" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyId === order.id}
                            onClick={() => void handleServe(order.id, true)}
                            className="h-7 text-xs"
                          >
                            Override Serve
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StaffShell>
  );
}
