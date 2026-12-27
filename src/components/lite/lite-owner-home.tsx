"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  Check,
  Clock,
  ExternalLink,
  PackagePlus,
  PauseCircle,
  PlayCircle,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { isBusinessOpenNow } from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { broadcastLiteOrderUpdate } from "@/lib/utils/lite-realtime";
import {
  transitionLiteBookingStatusAction,
  transitionLiteOrderStatusAction,
} from "@/services/lite-ordering-actions";
import {
  dismissLiteChecklistAction,
  toggleLiteAvailabilityAction,
} from "@/services/lite-ops-actions";
import { playWhistleOrderSound } from "@/lib/utils/ui-sound";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LiteOwnerHome({
  organisation,
  greeting,
  ownerFirstName,
  typeLabel,
  todayIso,
  todayStart,
  settings,
  hours,
  initialOrders,
  initialBookings,
  unreadNotifications,
  checklist,
  checklistDismissed,
}: {
  organisation: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    business_type: string;
    interaction_mode: string;
  };
  greeting: string;
  ownerFirstName: string;
  typeLabel: string;
  todayIso: string;
  todayStart: string;
  settings: Record<string, unknown> | null;
  hours: Array<{ day_of_week: number; is_open: boolean; slots: Array<{ open: string; close: string }> }>;
  initialOrders: Array<Record<string, unknown>>;
  initialBookings: Array<Record<string, unknown>>;
  unreadNotifications: number;
  checklist: Array<{ label: string; done: boolean; href: string }>;
  checklistDismissed: boolean;
}) {
  const router = useRouter();
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const knownOrderIdsRef = React.useRef<Set<string> | null>(null);
  React.useEffect(() => {
    const currentIds = new Set(initialOrders.map((o) => String(o.id)));
    if (knownOrderIdsRef.current === null) {
      knownOrderIdsRef.current = currentIds;
      return;
    }
    const hasNewOrder = initialOrders.some(
      (o) =>
        !knownOrderIdsRef.current!.has(String(o.id)) &&
        String(o.lite_status ?? "new") === "new"
    );
    knownOrderIdsRef.current = currentIds;
    if (hasNewOrder && soundEnabled) {
      playWhistleOrderSound();
      toast.success("New customer order received!");
    }
  }, [initialOrders, soundEnabled]);
  const [orders, applyOrderPatch] = React.useOptimistic(
    initialOrders,
    (
      state: Array<Record<string, unknown>>,
      patch: { id: string; lite_status?: string }
    ) =>
      state.map((o) =>
        String(o.id) === patch.id ? { ...o, lite_status: patch.lite_status } : o
      )
  );
  const [connected, setConnected] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [pauseReopen, setPauseReopen] = React.useState("");

  const showOrdering =
    organisation.interaction_mode === "ordering" ||
    organisation.interaction_mode === "both";
  const showBooking =
    organisation.interaction_mode === "booking" ||
    organisation.interaction_mode === "both";

  const acceptingOrders = (settings?.accepting_orders as boolean | undefined) ?? true;
  const acceptingBookings = (settings?.accepting_bookings as boolean | undefined) ?? true;
  const tempPaused = (settings?.temporarily_unavailable as boolean | undefined) ?? false;

  const openNow = React.useMemo(
    () => isBusinessOpenNow(hours, "Asia/Kolkata") && !tempPaused,
    [hours, tempPaused]
  );

  // Realtime listener for new orders & bookings
  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`lite-owner-ops-${organisation.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `organisation_id=eq.${organisation.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            toast.info("New customer order received!");
            if (soundEnabled) playWhistleOrderSound();
          }
          React.startTransition(() => router.refresh());
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "lite_bookings",
          filter: `organisation_id=eq.${organisation.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            toast.info("New appointment booking received!");
            if (soundEnabled) playWhistleOrderSound();
          }
          React.startTransition(() => router.refresh());
        }
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    const fallbackPoll = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        React.startTransition(() => router.refresh());
      }
    }, 15000);

    return () => {
      window.clearInterval(fallbackPoll);
      void supabase.removeChannel(channel);
    };
  }, [organisation.id, router, soundEnabled]);

  const newOrders = orders.filter(
    (o) => (o.lite_status ?? "new") === "new"
  );
  const activeOrders = orders.filter((o) =>
    ["accepted", "preparing", "ready", "out_for_delivery"].includes(
      String(o.lite_status ?? "new")
    )
  );
  const todayCompletedOrders = orders.filter(
    (o) =>
      o.lite_status === "completed" &&
      String(o.created_at ?? "") >= todayStart
  );

  const todayBookings = initialBookings.filter(
    (b) => String(b.booking_date) === todayIso
  );
  const pendingBookings = initialBookings.filter(
    (b) => String(b.status) === "pending"
  );

  async function handleOrderAction(orderId: string, target: string) {
    let reason: string | undefined;
    if (target === "rejected") {
      const input = window.prompt("Reason for rejecting this order:");
      if (!input || !input.trim()) {
        return;
      }
      reason = input.trim();
    }
    const targetOrder = orders.find((o) => String(o.id) === orderId);
    React.startTransition(async () => {
      applyOrderPatch({ id: orderId, lite_status: target });
      broadcastLiteOrderUpdate(
        targetOrder?.order_token ? String(targetOrder.order_token) : null,
        { lite_status: target }
      );
      try {
        const res = await transitionLiteOrderStatusAction(orderId, target, reason);
        if (res.error) {
          toast.error(res.error);
          router.refresh();
          return;
        }
        toast.success(`Order ${target.replace(/_/g, " ")}`);
        router.refresh();
      } catch {
        toast.error("Network error. Please try again.");
        router.refresh();
      }
    });
  }

  async function handleBookingAction(bookingId: string, target: string) {
    setBusyId(bookingId);
    let reason: string | undefined;
    if (target === "rejected") {
      const input = window.prompt("Reason for rejecting this booking:");
      if (!input || !input.trim()) {
        setBusyId(null);
        return;
      }
      reason = input.trim();
    }
    const res = await transitionLiteBookingStatusAction(bookingId, target, reason);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Booking ${target}`);
    router.refresh();
  }

  async function handleAvailabilityToggle(patch: {
    accepting_orders?: boolean;
    accepting_bookings?: boolean;
    temporarily_unavailable?: boolean;
    pause_reopen_at?: string | null;
  }) {
    const res = await toggleLiteAvailabilityAction(patch);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Availability updated.");
    router.refresh();
  }

  const summaryHeadline =
    showOrdering && newOrders.length > 0
      ? `You have ${newOrders.length} new order${newOrders.length === 1 ? "" : "s"}.`
      : showBooking && pendingBookings.length > 0
        ? `You have ${pendingBookings.length} pending booking${pendingBookings.length === 1 ? "" : "s"}.`
        : "Everything is up to date.";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <section
        data-tour="dashboard-overview"
        className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {organisation.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={organisation.logo_url}
                alt={organisation.name}
                className="h-12 w-12 rounded-xl object-cover border border-[#E5E7EB]"
              />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E62E4D]">
                {typeLabel}
              </p>
              <h1 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {greeting}, {ownerFirstName}!
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {summaryHeadline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                openNow
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              )}
            >
              {tempPaused ? "Paused" : openNow ? "Open Now" : "Closed"}
            </Badge>

            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? "Mute new request sound" : "Enable sound"}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#94A3B8]" />
              )}
            </Button>

            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => router.refresh()}
              title={connected ? "Realtime Live — Click to refresh" : "Refresh"}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>

            <Button asChild size="icon" variant="outline" className="relative">
              <Link href="/dashboard/lite/notifications">
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E62E4D] text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
            </Button>
          </div>
        </div>

        {/* Availability Controls */}
        <div
          data-tour="availability-controls"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] dark:bg-[#182131] p-3.5 text-xs"
        >
          <div className="space-y-0.5">
            <p className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {tempPaused
                ? "Storefront is temporarily paused"
                : showOrdering && !acceptingOrders
                  ? "Orders are currently paused"
                  : showBooking && !acceptingBookings
                    ? "Bookings are currently paused"
                    : "Your business is live and accepting requests"}
            </p>
            <p className="text-[#64748B] dark:text-[#94A3B8]">
              {connected ? "Live updates connected" : "Connecting live updates..."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showOrdering && (
              <Button
                type="button"
                size="sm"
                variant={acceptingOrders ? "outline" : "default"}
                onClick={() =>
                  void handleAvailabilityToggle({ accepting_orders: !acceptingOrders })
                }
              >
                {acceptingOrders ? "Pause Orders" : "Resume Orders"}
              </Button>
            )}
            {showBooking && (
              <Button
                type="button"
                size="sm"
                variant={acceptingBookings ? "outline" : "default"}
                onClick={() =>
                  void handleAvailabilityToggle({
                    accepting_bookings: !acceptingBookings,
                  })
                }
              >
                {acceptingBookings ? "Pause Bookings" : "Resume Bookings"}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant={tempPaused ? "default" : "outline"}
              onClick={() =>
                void handleAvailabilityToggle({
                  temporarily_unavailable: !tempPaused,
                  pause_reopen_at: !tempPaused && pauseReopen ? pauseReopen : null,
                })
              }
            >
              {tempPaused ? (
                <>
                  <PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Reopen Now
                </>
              ) : (
                <>
                  <PauseCircle className="mr-1.5 h-3.5 w-3.5" /> Pause All
                </>
              )}
            </Button>
          </div>
        </div>
        {!tempPaused && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span>Optional reopen time before pausing:</span>
            <Input
              type="datetime-local"
              value={pauseReopen}
              onChange={(e) => setPauseReopen(e.target.value)}
              className="h-8 w-52 text-xs"
            />
          </div>
        )}
      </section>

      {/* Today's Overview */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {showOrdering && (
          <>
            <Link
              href="/dashboard/lite/orders"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4"
            >
              <p className="text-xs text-[#64748B]">New Orders</p>
              <p className="mt-1 text-2xl font-bold text-[#E62E4D]">
                {newOrders.length}
              </p>
            </Link>
            <Link
              href="/dashboard/lite/orders"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4"
            >
              <p className="text-xs text-[#64748B]">Active Orders</p>
              <p className="mt-1 text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {activeOrders.length}
              </p>
            </Link>
            <Link
              href="/dashboard/lite/history"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4"
            >
              <p className="text-xs text-[#64748B]">Completed Today</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {todayCompletedOrders.length}
              </p>
            </Link>
          </>
        )}
        {showBooking && (
          <>
            <Link
              href="/dashboard/lite/bookings"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4"
            >
              <p className="text-xs text-[#64748B]">Today&apos;s Bookings</p>
              <p className="mt-1 text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {todayBookings.length}
              </p>
            </Link>
            <Link
              href="/dashboard/lite/bookings"
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4"
            >
              <p className="text-xs text-[#64748B]">Pending Confirmation</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">
                {pendingBookings.length}
              </p>
            </Link>
          </>
        )}
      </section>

      {/* Priority Section: New Requests */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
            New Requests
          </h2>
          <div className="flex gap-3 text-xs font-semibold">
            {showOrdering && (
              <Link href="/dashboard/lite/orders" className="text-[#E62E4D] hover:underline">
                All Orders →
              </Link>
            )}
            {showBooking && (
              <Link href="/dashboard/lite/bookings" className="text-[#E62E4D] hover:underline">
                All Bookings →
              </Link>
            )}
          </div>
        </div>

        {newOrders.length === 0 && pendingBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-8 text-center space-y-2">
            <Clock className="mx-auto h-8 w-8 text-[#94A3B8]" />
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              No pending requests right now
            </p>
            <p className="text-xs text-[#64748B]">
              New customer orders and bookings will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {showOrdering &&
              newOrders.map((o) => {
                const id = String(o.id);
                return (
                  <div
                    key={id}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/dashboard/lite/orders/${id}`} className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC] hover:underline">
                          Order #{String(o.order_number)} • {String(o.customer_name ?? "Customer")}
                        </p>
                        <p className="text-xs text-[#64748B] capitalize">
                          {String(o.fulfilment_type ?? "pickup").replace(/_/g, " ")} •{" "}
                          {String(o.customer_phone ?? "")}
                        </p>
                      </Link>
                      <span className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                        {formatMoney(Number(o.total_amount ?? 0))}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === id}
                        onClick={() => void handleOrderAction(id, "accepted")}
                        className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="mr-1 h-4 w-4" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleOrderAction(id, "rejected")}
                        className="flex-1 text-rose-600"
                      >
                        <X className="mr-1 h-4 w-4" /> Reject
                      </Button>
                    </div>
                  </div>
                );
              })}

            {showBooking &&
              pendingBookings.map((b) => {
                const id = String(b.id);
                return (
                  <div
                    key={id}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/dashboard/lite/bookings/${id}`} className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC] hover:underline">
                          Booking #{String(b.booking_number)} • {String(b.service_name_snapshot)}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {String(b.customer_name)} • {String(b.booking_date)} at{" "}
                          {String(b.slot_start_time)}
                        </p>
                      </Link>
                      <Badge variant="outline">Pending</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === id}
                        onClick={() => void handleBookingAction(id, "confirmed")}
                        className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="mr-1 h-4 w-4" /> Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleBookingAction(id, "rejected")}
                        className="flex-1 text-rose-600"
                      >
                        <X className="mr-1 h-4 w-4" /> Reject
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/dashboard/business-page/catalogue"
            className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
          >
            <PackagePlus className="h-5 w-5 text-[#E62E4D]" />
            <span className="text-xs font-semibold">Add Product / Service</span>
          </Link>
          <Link
            href={`/b/${organisation.slug}`}
            target="_blank"
            data-tour="public-business-page"
            className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
          >
            <ExternalLink className="h-5 w-5 text-[#2563EB]" />
            <span className="text-xs font-semibold">View Business Page</span>
          </Link>
          <Link
            href="/dashboard/business-page/qr"
            className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
          >
            <QrCode className="h-5 w-5 text-[#059669]" />
            <span className="text-xs font-semibold">Share QR Code</span>
          </Link>
          <Link
            href="/dashboard/business-page/appearance"
            className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-4 hover:border-[#CBD5E1]"
          >
            <ShoppingBag className="h-5 w-5 text-[#D97706]" />
            <span className="text-xs font-semibold">Customise Page</span>
          </Link>
        </div>
      </section>

      {/* Setup Completion Checklist */}
      {!checklistDismissed && (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                Business Setup Checklist
              </h2>
              <p className="text-xs text-[#64748B]">
                {checklist.filter((c) => c.done).length} of {checklist.length} completed
              </p>
            </div>
            {checklist.every((c) => c.done) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  void dismissLiteChecklistAction().then(() => router.refresh())
                }
              >
                Dismiss
              </Button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {checklist.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition",
                  item.done
                    ? "border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1]"
                )}
              >
                <span className="font-medium">{item.label}</span>
                <span className="font-bold">{item.done ? "Done" : "Set up →"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
