"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  History,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  Settings2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type {
  KitchenOrderCard,
  KitchenPreferencesRecord,
  KitchenStationRecord,
} from "@/constants/kitchen";
import type { OrderStatus } from "@/constants/ordering";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  playKitchenChime,
  unlockKitchenAudio,
} from "@/lib/utils/kitchen-sound";
import { cn } from "@/lib/utils/cn";
import {
  flagOrderDelayAction,
  setKitchenItemStatusAction,
  transitionKitchenOrderAction,
} from "@/services/kitchen-actions";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface KitchenBoardProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  initialOrders: KitchenOrderCard[];
  stations: KitchenStationRecord[];
  preferences: KitchenPreferencesRecord | null;
  queryError?: string | null;
}

const COLUMNS: Array<{
  key: OrderStatus;
  title: string;
  accentClass: string;
  badgeClass: string;
}> = [
  {
    key: "received",
    title: "New Orders",
    accentClass: "border-t-rose-500",
    badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
  {
    key: "confirmed",
    title: "Accepted",
    accentClass: "border-t-amber-500",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  {
    key: "preparing",
    title: "Preparing",
    accentClass: "border-t-sky-500",
    badgeClass: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  },
  {
    key: "ready",
    title: "Ready",
    accentClass: "border-t-emerald-500",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
];

function formatElapsed(minutes: number): string {
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export function KitchenBoard({
  outlet,
  outlets,
  staffName,
  initialOrders,
  stations,
  preferences,
  queryError,
}: KitchenBoardProps) {
  const router = useRouter();
  const [selectedStationId, setSelectedStationId] =
    React.useState<string>("all");
  const [soundEnabled, setSoundEnabled] = React.useState(
    preferences?.sound_enabled ?? true
  );
  const [soundVolume] = React.useState(preferences?.sound_volume ?? 80);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [connectionState, setConnectionState] = React.useState<
    "connected" | "reconnecting" | "offline"
  >("connected");
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [busyOrderId, setBusyOrderId] = React.useState<string | null>(null);
  const [busyItemId, setBusyItemId] = React.useState<string | null>(null);

  // Reject dialog
  const [rejectTarget, setRejectTarget] =
    React.useState<KitchenOrderCard | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");

  // Partial ready dialog
  const [partialTarget, setPartialTarget] =
    React.useState<KitchenOrderCard | null>(null);

  const alertedNewRef = React.useRef<Set<string>>(
    new Set(
      initialOrders
        .filter((o) => o.status === "received")
        .map((o) => o.id)
    )
  );
  const alertedUrgentRef = React.useRef<Set<string>>(new Set());

  // Unlock browser WebAudio on first user interaction so new-order chimes play reliably
  React.useEffect(() => {
    const unlock = () => {
      unlockKitchenAudio();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Tick every 15s for live timers & clock
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Browser online/offline + focus listeners + authoritative resync
  React.useEffect(() => {
    const handleOnline = () => {
      setConnectionState("connected");
      router.refresh();
    };
    const handleFocus = () => {
      router.refresh();
    };
    const handleOffline = () => {
      setConnectionState("offline");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("focus", handleFocus);
    };
  }, [router]);

  // Supabase Realtime scoped strictly to this authorised outlet_id
  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`kds-outlet-${outlet.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => {
          router.refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "kitchen_item_status",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnectionState("connected");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnectionState("reconnecting");
        } else if (status === "CLOSED") {
          setConnectionState("offline");
        }
      });

    // Periodic safety resync every 5s so new orders appear promptly even if Realtime is off
    const safetySync = window.setInterval(() => {
      router.refresh();
    }, 5000);

    return () => {
      window.clearInterval(safetySync);
      void supabase.removeChannel(channel);
    };
  }, [outlet.id, router]);

  // Sound alerts for newly arrived or newly overdue orders (without duplicates)
  React.useEffect(() => {
    if (!soundEnabled) return;

    for (const order of initialOrders) {
      if (order.status === "received" && !alertedNewRef.current.has(order.id)) {
        alertedNewRef.current.add(order.id);
        playKitchenChime("new_order", soundVolume);
      }

      const ageMins = Math.floor(
        (nowMs - new Date(order.created_at).getTime()) / 60000
      );
      const urgentLimit = preferences?.urgent_threshold_minutes ?? 20;
      if (
        (order.status === "received" ||
          order.status === "confirmed" ||
          order.status === "preparing") &&
        ageMins >= urgentLimit &&
        !alertedUrgentRef.current.has(order.id)
      ) {
        alertedUrgentRef.current.add(order.id);
        playKitchenChime("urgent", soundVolume);
      }
    }
  }, [
    initialOrders,
    nowMs,
    preferences?.urgent_threshold_minutes,
    soundEnabled,
    soundVolume,
  ]);

  const filteredOrders = React.useMemo(() => {
    if (selectedStationId === "all") return initialOrders;
    return initialOrders
      .map((order) => ({
        ...order,
        items: order.items.filter(
          (item) => item.station_id === selectedStationId
        ),
      }))
      .filter((order) => order.items.length > 0);
  }, [initialOrders, selectedStationId]);

  function toggleSound() {
    const next = !soundEnabled;
    if (next) {
      unlockKitchenAudio();
      playKitchenChime("new_order", soundVolume);
    }
    setSoundEnabled(next);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      toast.error("Fullscreen mode is blocked by your browser.");
    }
  }

  async function handleOrderTransition(
    order: KitchenOrderCard,
    targetStatus: OrderStatus,
    options?: { notes?: string; allowPartial?: boolean }
  ) {
    setBusyOrderId(order.id);
    const res = await transitionKitchenOrderAction({
      orderId: order.id,
      targetStatus,
      notes: options?.notes,
      allowPartial: options?.allowPartial,
    });
    setBusyOrderId(null);

    if (res.error) {
      if (
        targetStatus === "ready" &&
        res.error.includes("partial ready")
      ) {
        setPartialTarget(order);
        return;
      }
      toast.error(res.error);
      return;
    }

    if (
      targetStatus === "ready" &&
      soundEnabled &&
      preferences?.play_ready_sound
    ) {
      playKitchenChime("ready", soundVolume);
    }

    toast.success(`Order #${order.order_number} moved to ${targetStatus}.`);
    router.refresh();
  }

  async function handleItemToggle(
    itemId: string,
    currentStatus: "pending" | "preparing" | "ready"
  ) {
    const nextStatus =
      currentStatus === "pending"
        ? "preparing"
        : currentStatus === "preparing"
          ? "ready"
          : "preparing";

    setBusyItemId(itemId);
    const res = await setKitchenItemStatusAction({
      orderItemId: itemId,
      status: nextStatus,
    });
    setBusyItemId(null);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    router.refresh();
  }

  async function handleToggleDelay(order: KitchenOrderCard) {
    setBusyOrderId(order.id);
    const res = await flagOrderDelayAction({
      orderId: order.id,
      isDelayed: !order.is_delayed,
      delayReason: !order.is_delayed ? "High kitchen volume" : undefined,
    });
    setBusyOrderId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(
      !order.is_delayed
        ? `Order #${order.order_number} flagged as delayed.`
        : `Delay cleared on #${order.order_number}.`
    );
    router.refresh();
  }

  const defaultTargetMinutes = preferences?.default_prep_target_minutes ?? 15;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19] text-[#F8FAFC]">
      {/* High-Contrast Dark KDS Header */}
      <header className="sticky top-0 z-30 border-b border-[#263244] bg-[#111827] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="text-[#94A3B8] hover:bg-[#182131] hover:text-white"
              title="Back to Dashboard"
            >
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E62E4D] text-white">
              <ChefHat className="h-5 w-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight">
                  Weblyfy Kitchen
                </h1>
                <Badge className="bg-[#182131] text-[#F8FAFC] border border-[#263244] font-mono text-xs">
                  {filteredOrders.length} Active
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                {outlets.length > 1 ? (
                  <select
                    value={outlet.id}
                    onChange={(e) =>
                      router.push(`/kitchen?outlet=${e.target.value}`)
                    }
                    className="rounded border border-[#263244] bg-[#0B0F19] px-1.5 py-0.5 text-xs text-[#F8FAFC]"
                  >
                    {outlets.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span>{outlet.name}</span>
                )}
                <span>•</span>
                <span className="font-mono">
                  {new Date(nowMs).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span>•</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-medium",
                    connectionState === "connected"
                      ? "text-emerald-400"
                      : connectionState === "reconnecting"
                        ? "text-amber-400"
                        : "text-rose-400"
                  )}
                >
                  {connectionState === "offline" ? (
                    <WifiOff className="h-3 w-3" />
                  ) : (
                    <Wifi className="h-3 w-3" />
                  )}
                  {connectionState === "connected"
                    ? "Live"
                    : connectionState === "reconnecting"
                      ? "Reconnecting"
                      : "Offline"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="border-[#263244] bg-[#182131] text-[#F8FAFC] hover:bg-[#263244]"
            >
              {soundEnabled ? (
                <Volume2 className="mr-1.5 h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="mr-1.5 h-4 w-4 text-[#94A3B8]" />
              )}
              {soundEnabled ? "Sound On" : "Muted"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              className="border-[#263244] bg-[#182131] text-[#F8FAFC] hover:bg-[#263244]"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Sync
            </Button>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-[#263244] bg-[#182131] text-[#F8FAFC] hover:bg-[#263244]"
            >
              <Link href={`/kitchen/history?outlet=${outlet.id}`}>
                <History className="mr-1.5 h-3.5 w-3.5" />
                History
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-[#263244] bg-[#182131] text-[#F8FAFC] hover:bg-[#263244]"
            >
              <Link href={`/kitchen/stations?outlet=${outlet.id}`}>
                <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                Stations
              </Link>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void toggleFullscreen()}
              className="border-[#263244] bg-[#182131] text-[#F8FAFC] hover:bg-[#263244]"
              title="Toggle fullscreen"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>

            <Badge className="hidden sm:inline-flex bg-[#182131] text-[#94A3B8] border border-[#263244]">
              {staffName}
            </Badge>
          </div>
        </div>

        {/* Station Filter Pills */}
        {stations.length > 0 && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedStationId("all")}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                selectedStationId === "all"
                  ? "bg-[#E62E4D] text-white"
                  : "bg-[#182131] text-[#94A3B8] border border-[#263244] hover:text-white"
              )}
            >
              All Stations
            </button>
            {stations.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStationId(st.id)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                  selectedStationId === st.id
                    ? "bg-[#E62E4D] text-white"
                    : "bg-[#182131] text-[#94A3B8] border border-[#263244] hover:text-white"
                )}
              >
                {st.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {queryError && (
        <div className="mx-4 mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Kitchen query notice: {queryError}
        </div>
      )}

      {connectionState !== "connected" && (
        <div className="border-b border-amber-500/40 bg-amber-950/60 px-4 py-2 text-center text-xs font-medium text-amber-200">
          Live connection interrupted. Attempting to reconnect — click Sync to
          fetch latest orders immediately.
        </div>
      )}

      {/* 4-Column Operational Board */}
      <main className="flex-1 p-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colOrders = filteredOrders.filter(
              (o) => o.status === col.key
            );
            return (
              <section
                key={col.key}
                className={cn(
                  "flex flex-col rounded-2xl border border-[#263244] border-t-4 bg-[#111827] min-h-[70vh]",
                  col.accentClass
                )}
              >
                <div className="flex items-center justify-between border-b border-[#263244] px-4 py-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                    {col.title}
                  </h2>
                  <Badge className={cn("border font-mono", col.badgeClass)}>
                    {colOrders.length}
                  </Badge>
                </div>

                <div className="flex-1 space-y-3 p-3 overflow-y-auto">
                  {colOrders.length === 0 ? (
                    <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[#263244] text-xs text-[#64748B]">
                      No orders in {col.title}
                    </div>
                  ) : (
                    colOrders.map((order) => {
                      const ageMins = Math.max(
                        0,
                        Math.floor(
                          (nowMs - new Date(order.created_at).getTime()) / 60000
                        )
                      );
                      const prepTarget =
                        order.target_prep_minutes || defaultTargetMinutes;
                      const isOverdue = ageMins >= prepTarget;
                      const isBusy = busyOrderId === order.id;

                      return (
                        <article
                          key={order.id}
                          className={cn(
                            "rounded-xl border bg-[#182131] p-4 space-y-3",
                            isOverdue || order.is_delayed
                              ? "border-rose-500/70 ring-1 ring-rose-500/30"
                              : "border-[#263244]"
                          )}
                        >
                          {/* Card Top */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-base font-bold text-white">
                                  #{order.order_number}
                                </span>
                                <Badge className="bg-[#0B0F19] text-[#F8FAFC] border border-[#263244] font-mono">
                                  Table {order.table_number}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-[#94A3B8]">
                                {order.section_name} •{" "}
                                {new Date(order.created_at).toLocaleTimeString(
                                  "en-IN",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </p>
                            </div>

                            <div className="text-right">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold",
                                  isOverdue
                                    ? "bg-rose-500/20 text-rose-300"
                                    : "bg-[#0B0F19] text-[#CBD5E1]"
                                )}
                              >
                                <Clock className="h-3 w-3" />
                                {formatElapsed(ageMins)} / {prepTarget}m
                              </span>
                              {(isOverdue || order.is_delayed) && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400">
                                  <AlertTriangle className="h-3 w-3" />
                                  {order.is_delayed ? "Delayed" : "Overdue"}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Items List */}
                          <div className="divide-y divide-[#263244] rounded-lg border border-[#263244] bg-[#0B0F19]/60">
                            {order.items.map((item) => {
                              const itemDone = item.kitchen_status === "ready";
                              const itemPrepping =
                                item.kitchen_status === "preparing";

                              return (
                                <div key={item.id} className="p-2.5 space-y-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <p
                                        className={cn(
                                          "text-sm font-semibold",
                                          itemDone
                                            ? "text-emerald-400 line-through"
                                            : "text-white"
                                        )}
                                      >
                                        {item.quantity} &times; {item.item_name}
                                      </p>
                                      {item.variant_name && (
                                        <p className="text-xs text-[#94A3B8]">
                                          Option: {item.variant_name}
                                        </p>
                                      )}
                                      {item.modifiers.length > 0 && (
                                        <p className="text-xs text-[#94A3B8]">
                                          +{" "}
                                          {item.modifiers
                                            .map((m) => m.option_name)
                                            .join(", ")}
                                        </p>
                                      )}
                                      {item.special_instructions && (
                                        <p className="mt-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-medium text-amber-300">
                                          Note: {item.special_instructions}
                                        </p>
                                      )}
                                      {item.allergen_info && (
                                        <p className="text-[11px] font-medium text-rose-300">
                                          Allergen: {item.allergen_info}
                                        </p>
                                      )}
                                      {item.station_name && (
                                        <span className="mt-1 inline-block rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                                          {item.station_name}
                                        </span>
                                      )}
                                    </div>

                                    {order.status === "preparing" && (
                                      <button
                                        type="button"
                                        disabled={busyItemId === item.id}
                                        onClick={() =>
                                          void handleItemToggle(
                                            item.id,
                                            item.kitchen_status
                                          )
                                        }
                                        className={cn(
                                          "shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors",
                                          itemDone
                                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                            : itemPrepping
                                              ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                                              : "bg-[#182131] text-[#CBD5E1] border border-[#263244]"
                                        )}
                                      >
                                        {itemDone
                                          ? "Ready"
                                          : itemPrepping
                                            ? "Mark Ready"
                                            : "Start"}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {order.special_instructions && (
                            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-200">
                              Order Note: {order.special_instructions}
                            </div>
                          )}

                          {/* Touch Action Buttons */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {order.status === "received" && (
                              <>
                                <Button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleOrderTransition(
                                      order,
                                      "confirmed"
                                    )
                                  }
                                  className="h-10 flex-1 bg-emerald-600 text-white hover:bg-emerald-500 font-semibold"
                                >
                                  <Check className="mr-1.5 h-4 w-4" />
                                  Accept
                                </Button>
                                <Button
                                  type="button"
                                  disabled={isBusy}
                                  variant="outline"
                                  onClick={() => {
                                    setRejectTarget(order);
                                    setRejectReason("");
                                  }}
                                  className="h-10 border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                                >
                                  <XCircle className="mr-1 h-4 w-4" />
                                  Reject
                                </Button>
                              </>
                            )}

                            {order.status === "confirmed" && (
                              <Button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleOrderTransition(order, "preparing")
                                }
                                className="h-10 w-full bg-sky-600 text-white hover:bg-sky-500 font-semibold"
                              >
                                <Play className="mr-1.5 h-4 w-4" />
                                Start Preparation
                              </Button>
                            )}

                            {order.status === "preparing" && (
                              <>
                                <Button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleOrderTransition(order, "ready")
                                  }
                                  className="h-10 flex-1 bg-emerald-600 text-white hover:bg-emerald-500 font-semibold"
                                >
                                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                                  Mark Ready
                                </Button>
                                <Button
                                  type="button"
                                  disabled={isBusy}
                                  variant="outline"
                                  onClick={() => void handleToggleDelay(order)}
                                  className={cn(
                                    "h-10 border-[#263244] bg-[#0B0F19]",
                                    order.is_delayed
                                      ? "text-rose-300 border-rose-500/40"
                                      : "text-amber-300"
                                  )}
                                  title="Flag delay"
                                >
                                  <Flame className="h-4 w-4" />
                                </Button>
                              </>
                            )}

                            {order.status === "ready" && (
                              <Button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleOrderTransition(order, "served")
                                }
                                className="h-10 w-full bg-[#E62E4D] text-white hover:bg-[#D12240] font-semibold"
                              >
                                Handed to Service
                              </Button>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Reject Order Confirmation Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent className="border-[#263244] bg-[#111827] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle>
              Reject Order #{rejectTarget?.order_number}
            </DialogTitle>
            <DialogDescription className="text-[#94A3B8]">
              Provide a clear reason for rejecting this order. This is recorded
              in the audit log.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">Rejection Reason *</Label>
            <textarea
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="E.g. Key ingredient out of stock..."
              rows={3}
              className="w-full rounded-lg border border-[#263244] bg-[#0B0F19] px-3 py-2 text-sm text-white placeholder:text-[#64748B]"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
              className="border-[#263244] bg-[#182131] text-white"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!rejectReason.trim() || busyOrderId !== null}
              onClick={() => {
                if (!rejectTarget) return;
                const target = rejectTarget;
                setRejectTarget(null);
                void handleOrderTransition(target, "cancelled", {
                  notes: rejectReason.trim(),
                });
              }}
              className="bg-rose-600 text-white hover:bg-rose-500"
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Partial Ready Confirmation Dialog */}
      <Dialog
        open={Boolean(partialTarget)}
        onOpenChange={(open) => {
          if (!open) setPartialTarget(null);
        }}
      >
        <DialogContent className="border-[#263244] bg-[#111827] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle>Some Items Are Not Marked Ready</DialogTitle>
            <DialogDescription className="text-[#94A3B8]">
              Order #{partialTarget?.order_number} still has items in progress.
              Do you want to mark the order ready using partial-ready override?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPartialTarget(null)}
              className="border-[#263244] bg-[#182131] text-white"
            >
              Keep Preparing
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!partialTarget) return;
                const target = partialTarget;
                setPartialTarget(null);
                void handleOrderTransition(target, "ready", {
                  allowPartial: true,
                });
              }}
              className="bg-emerald-600 text-white hover:bg-emerald-500"
            >
              Mark Partial Ready
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
