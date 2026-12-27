"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  Check,
  Clock,
  CreditCard,
  Search,
  Settings2,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { WEEKDAY_NAMES } from "@/constants/lite";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import { broadcastLiteOrderUpdate } from "@/lib/utils/lite-realtime";
import { playWhistleOrderSound } from "@/lib/utils/ui-sound";
import {
  markLiteOrderPaidAction,
  saveLiteBookingRulesAction,
  saveLiteFulfilmentSettingsAction,
  transitionLiteBookingStatusAction,
  transitionLiteOrderStatusAction,
} from "@/services/lite-ordering-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LiteOrdersInbox({
  orders: initialOrders,
  settings,
  onlineGatewayConfigured,
}: {
  orders: Array<Record<string, unknown>>;
  settings: Record<string, unknown> | null;
  onlineGatewayConfigured: boolean;
}) {
  const router = useRouter();
  const [orders, applyOrderPatch] = React.useOptimistic(
    initialOrders,
    (
      state: Array<Record<string, unknown>>,
      patch: { id: string; lite_status?: string; payment_status?: string }
    ) =>
      state.map((o) =>
        String(o.id) === patch.id
          ? {
              ...o,
              ...(patch.lite_status !== undefined
                ? { lite_status: patch.lite_status }
                : {}),
              ...(patch.payment_status !== undefined
                ? { payment_status: patch.payment_status }
                : {}),
            }
          : o
      )
  );
  const [showSettings, setShowSettings] = React.useState(false);
  const [busyId] = React.useState<string | null>(null);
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
    if (hasNewOrder) {
      playWhistleOrderSound();
      toast.success("New customer order received!");
    }
  }, [initialOrders]);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        React.startTransition(() => router.refresh());
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, [router]);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredOrders = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const st = String(o.lite_status ?? "new");
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (
        q &&
        !String(o.order_number ?? "").toLowerCase().includes(q) &&
        !String(o.customer_name ?? "").toLowerCase().includes(q) &&
        !String(o.customer_phone ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, searchQuery, statusFilter]);

  const [pickupEnabled, setPickupEnabled] = React.useState(
    (settings?.pickup_enabled as boolean | undefined) ?? true
  );
  const [deliveryEnabled, setDeliveryEnabled] = React.useState(
    (settings?.delivery_enabled as boolean | undefined) ?? false
  );
  const [dineInEnabled, setDineInEnabled] = React.useState(
    (settings?.dine_in_enabled as boolean | undefined) ?? false
  );
  const [pickupInstructions, setPickupInstructions] = React.useState(
    (settings?.pickup_instructions as string | undefined) ?? ""
  );
  const [prepMinutes, setPrepMinutes] = React.useState(
    String((settings?.estimated_prep_minutes as number | undefined) ?? 20)
  );
  const [deliveryFee, setDeliveryFee] = React.useState(
    String((settings?.delivery_fee as number | undefined) ?? 0)
  );
  const [packingCharge, setPackingCharge] = React.useState(
    String((settings?.packing_charge as number | undefined) ?? 0)
  );
  const [freeDeliveryAbove, setFreeDeliveryAbove] = React.useState(
    settings?.free_delivery_above != null ? String(settings.free_delivery_above) : ""
  );
  const [serviceCities, setServiceCities] = React.useState(
    Array.isArray(settings?.service_area_cities)
      ? (settings!.service_area_cities as string[]).join(", ")
      : ""
  );
  const [servicePostals, setServicePostals] = React.useState(
    Array.isArray(settings?.service_area_postal_codes)
      ? (settings!.service_area_postal_codes as string[]).join(", ")
      : ""
  );
  const [taxPct, setTaxPct] = React.useState(
    String((settings?.tax_percentage as number | undefined) ?? 0)
  );
  const [payAtShop, setPayAtShop] = React.useState(
    (settings?.pay_at_shop_enabled as boolean | undefined) ?? true
  );
  const [codEnabled, setCodEnabled] = React.useState(
    (settings?.cod_enabled as boolean | undefined) ?? true
  );
  const [onlineEnabled, setOnlineEnabled] = React.useState(
    (settings?.online_payment_enabled as boolean | undefined) ?? false
  );

  async function handleStatus(orderId: string, nextStatus: string) {
    let reason: string | undefined;
    if (nextStatus === "rejected" || nextStatus === "cancelled") {
      const input = window.prompt(`Reason for ${nextStatus}:`);
      if (!input || !input.trim()) return;
      reason = input.trim();
    }
    const targetOrder = orders.find((o) => String(o.id) === orderId);
    React.startTransition(async () => {
      applyOrderPatch({ id: orderId, lite_status: nextStatus });
      broadcastLiteOrderUpdate(
        targetOrder?.order_token ? String(targetOrder.order_token) : null,
        { lite_status: nextStatus }
      );
      try {
        const res = await transitionLiteOrderStatusAction(orderId, nextStatus, reason);
        if (res.error) {
          toast.error(res.error);
          router.refresh();
          return;
        }
        toast.success(`Order updated to ${nextStatus.replace(/_/g, " ")}`);
        router.refresh();
      } catch {
        toast.error("Network error. Please try again.");
        router.refresh();
      }
    });
  }

  async function handleMarkPaid(orderId: string) {
    const targetOrder = orders.find((o) => String(o.id) === orderId);
    React.startTransition(async () => {
      applyOrderPatch({ id: orderId, payment_status: "paid" });
      broadcastLiteOrderUpdate(
        targetOrder?.order_token ? String(targetOrder.order_token) : null,
        { payment_status: "paid" }
      );
      try {
        const res = await markLiteOrderPaidAction(orderId);
        if (res.error) {
          toast.error(res.error);
          router.refresh();
          return;
        }
        toast.success("Payment marked as paid.");
        router.refresh();
      } catch {
        toast.error("Network error. Please try again.");
        router.refresh();
      }
    });
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await saveLiteFulfilmentSettingsAction({
      pickup_enabled: pickupEnabled,
      delivery_enabled: deliveryEnabled,
      dine_in_enabled: dineInEnabled,
      pickup_instructions: pickupInstructions,
      estimated_prep_minutes: Number(prepMinutes),
      delivery_fee: Number(deliveryFee),
      packing_charge: Number(packingCharge),
      free_delivery_above: freeDeliveryAbove === "" ? null : Number(freeDeliveryAbove),
      service_area_cities: serviceCities,
      service_area_postal_codes: servicePostals,
      tax_percentage: Number(taxPct),
      pay_at_shop_enabled: payAtShop,
      cod_enabled: codEnabled,
      online_payment_enabled: onlineEnabled,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Ordering & fulfilment settings saved.");
    setShowSettings(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Orders Inbox</h1>
          <p className="text-xs text-[#64748B]">
            Manage incoming pickup, delivery, and storefront orders.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setShowSettings((v) => !v)}
        >
          <Settings2 className="mr-1.5 h-4 w-4" />
          {showSettings ? "Hide Settings" : "Fulfilment & Payment Settings"}
        </Button>
      </div>

      {showSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#111827]">
            Fulfilment, Delivery &amp; Payment Configuration
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pickupEnabled}
                onChange={(e) => setPickupEnabled(e.target.checked)}
              />
              Pickup at Shop
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={deliveryEnabled}
                onChange={(e) => setDeliveryEnabled(e.target.checked)}
              />
              Local Delivery
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={dineInEnabled}
                onChange={(e) => setDineInEnabled(e.target.checked)}
              />
              Dine-in
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Est. Prep Time (mins)</Label>
              <Input
                type="number"
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Tax (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Packing Charge (INR)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={packingCharge}
                onChange={(e) => setPackingCharge(e.target.value)}
                placeholder="e.g. 10"
              />
            </div>
            <div className="space-y-1">
              <Label>Pickup Instructions</Label>
              <Input
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="Collect from counter #1"
              />
            </div>
          </div>

          {deliveryEnabled && (
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-[#F8FAFC] p-4">
              <div className="space-y-1">
                <Label>Delivery Fee (INR)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Free Delivery Above (INR, optional)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={freeDeliveryAbove}
                  onChange={(e) => setFreeDeliveryAbove(e.target.value)}
                  placeholder="499"
                />
              </div>
              <div className="space-y-1">
                <Label>Service Area Cities (comma-separated)</Label>
                <Input
                  value={serviceCities}
                  onChange={(e) => setServiceCities(e.target.value)}
                  placeholder="New Delhi, Noida"
                />
              </div>
              <div className="space-y-1">
                <Label>Service Postal Codes (comma-separated)</Label>
                <Input
                  value={servicePostals}
                  onChange={(e) => setServicePostals(e.target.value)}
                  placeholder="110001, 110002"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-4 border-t border-[#E5E7EB] pt-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={payAtShop}
                onChange={(e) => setPayAtShop(e.target.checked)}
              />
              Pay at Shop
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
              />
              Cash on Delivery
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlineEnabled}
                onChange={(e) => setOnlineEnabled(e.target.checked)}
              />
              Online Payment (Razorpay)
              {!onlineGatewayConfigured && (
                <span className="text-xs text-amber-600">(Env keys not set)</span>
              )}
            </label>
          </div>

          <Button type="submit" size="sm">
            Save Settings
          </Button>
        </form>
      )}

      {/* Search & Status Filters */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, name, or phone..."
            className="h-9 bg-white pl-9 text-xs"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            "all",
            "new",
            "accepted",
            "preparing",
            "ready",
            ...(deliveryEnabled ? ["out_for_delivery"] : []),
            "completed",
            "rejected",
            "cancelled",
          ].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition",
                statusFilter === st
                  ? "bg-[#111827] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#64748B]"
              )}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center space-y-2">
          <ShoppingBag className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="text-sm font-semibold text-[#111827]">No matching orders</p>
          <p className="text-xs text-[#64748B]">
            Share your business QR code so customers can place orders.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const id = String(o.id);
            const st = String(o.lite_status ?? "new");
            const fulfilment = String(o.fulfilment_type ?? "pickup");
            const payStatus = String(o.payment_status ?? "unpaid");
            const items = (o.order_items as Array<Record<string, unknown>>) ?? [];
            const deliveryAddr = o.delivery_address as Record<string, string> | null;

            return (
              <div
                key={id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link href={`/dashboard/lite/orders/${id}`} className="group">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111827] group-hover:underline">
                        #{String(o.order_number)}
                      </span>
                      <Badge variant="outline" className="capitalize text-xs">
                        {st.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant="outline" className="capitalize text-xs">
                        {fulfilment.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {String(o.customer_name ?? "Customer")} •{" "}
                      {String(o.customer_phone ?? "")}
                    </p>
                  </Link>

                  <div className="text-right">
                    <p className="text-base font-bold text-[#111827]">
                      {formatMoney(Number(o.total_amount ?? 0))}
                    </p>
                    <p className="text-xs text-[#64748B] capitalize">
                      {String(o.payment_method ?? "").replace(/_/g, " ")} •{" "}
                      <strong
                        className={
                          payStatus === "paid" ? "text-emerald-600" : "text-amber-600"
                        }
                      >
                        {payStatus}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs space-y-1">
                  {items.map((it) => (
                    <div key={String(it.id)} className="flex justify-between">
                      <span>
                        {String(it.quantity)} × {String(it.item_name_snapshot)}
                        {it.variant_name_snapshot
                          ? ` (${String(it.variant_name_snapshot)})`
                          : ""}
                      </span>
                      <span className="font-semibold">
                        {formatMoney(Number(it.line_total ?? 0))}
                      </span>
                    </div>
                  ))}
                  {deliveryAddr?.address && (
                    <p className="pt-1 text-[#475569] flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 shrink-0" />
                      {deliveryAddr.address}, {deliveryAddr.city}{" "}
                      {deliveryAddr.postal_code}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {st === "new" && (
                    <>
                      <Button
                        size="sm"
                        disabled={busyId === id}
                        onClick={() => void handleStatus(id, "accepted")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleStatus(id, "rejected")}
                        className="text-rose-600"
                      >
                        <X className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                    </>
                  )}
                  {st === "accepted" && (
                    <Button
                      size="sm"
                      disabled={busyId === id}
                      onClick={() => void handleStatus(id, "preparing")}
                    >
                      <Clock className="mr-1 h-3.5 w-3.5" /> Start Preparing
                    </Button>
                  )}
                  {st === "preparing" && (
                    <Button
                      size="sm"
                      disabled={busyId === id}
                      onClick={() => void handleStatus(id, "ready")}
                    >
                      Mark Ready
                    </Button>
                  )}
                  {st === "ready" && fulfilment === "delivery" && (
                    <Button
                      size="sm"
                      disabled={busyId === id}
                      onClick={() => void handleStatus(id, "out_for_delivery")}
                    >
                      <Truck className="mr-1 h-3.5 w-3.5" /> Out for Delivery
                    </Button>
                  )}
                  {(st === "ready" || st === "out_for_delivery") && (
                    <Button
                      size="sm"
                      disabled={busyId === id}
                      onClick={() => void handleStatus(id, "completed")}
                    >
                      Complete Order
                    </Button>
                  )}
                  {payStatus !== "paid" &&
                    st !== "rejected" &&
                    st !== "cancelled" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleMarkPaid(id)}
                      >
                        <CreditCard className="mr-1 h-3.5 w-3.5" /> Mark Paid
                      </Button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LiteBookingsInbox({
  bookings,
  rules,
  settings,
}: {
  bookings: Array<Record<string, unknown>>;
  rules: Record<string, unknown> | null;
  settings: Record<string, unknown> | null;
}) {
  const router = useRouter();
  const [showRules, setShowRules] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [workingDays, setWorkingDays] = React.useState<number[]>(
    (rules?.working_days as number[] | undefined) ?? [1, 2, 3, 4, 5, 6]
  );
  const [openTime, setOpenTime] = React.useState(
    (rules?.open_time as string | undefined) ?? "09:00"
  );
  const [closeTime, setCloseTime] = React.useState(
    (rules?.close_time as string | undefined) ?? "20:00"
  );
  const [breakStart, setBreakStart] = React.useState(
    (rules?.break_start as string | undefined) ?? ""
  );
  const [breakEnd, setBreakEnd] = React.useState(
    (rules?.break_end as string | undefined) ?? ""
  );
  const [slotDuration, setSlotDuration] = React.useState(
    String((rules?.slot_duration_minutes as number | undefined) ?? 30)
  );
  const [maxPerSlot, setMaxPerSlot] = React.useState(
    String((rules?.max_bookings_per_slot as number | undefined) ?? 1)
  );
  const [advanceDays, setAdvanceDays] = React.useState(
    String((rules?.advance_booking_days as number | undefined) ?? 14)
  );
  const [minNotice, setMinNotice] = React.useState(
    String((rules?.min_notice_minutes as number | undefined) ?? 60)
  );
  const [bufferMins, setBufferMins] = React.useState(
    String((rules?.buffer_minutes as number | undefined) ?? 0)
  );
  const [autoConfirm, setAutoConfirm] = React.useState(
    (settings?.booking_auto_confirm as boolean | undefined) ?? false
  );
  const [cancelHours, setCancelHours] = React.useState(
    String((settings?.booking_cancellation_hours as number | undefined) ?? 2)
  );

  function toggleDay(day: number) {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  async function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    const res = await saveLiteBookingRulesAction({
      working_days: workingDays,
      open_time: openTime,
      close_time: closeTime,
      break_start: breakStart,
      break_end: breakEnd,
      slot_duration_minutes: Number(slotDuration),
      max_bookings_per_slot: Number(maxPerSlot),
      advance_booking_days: Number(advanceDays),
      min_notice_minutes: Number(minNotice),
      buffer_minutes: Number(bufferMins),
      booking_auto_confirm: autoConfirm,
      booking_cancellation_hours: Number(cancelHours),
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Booking schedule & rules saved.");
    setShowRules(false);
    router.refresh();
  }

  async function handleTransition(bookingId: string, nextStatus: string) {
    let reason: string | undefined;
    if (nextStatus === "rejected" || nextStatus === "cancelled") {
      const input = window.prompt(`Reason for ${nextStatus}:`);
      if (!input || !input.trim()) return;
      reason = input.trim();
    }
    setBusyId(bookingId);
    const res = await transitionLiteBookingStatusAction(bookingId, nextStatus, reason);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Booking marked as ${nextStatus.replace(/_/g, " ")}.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Bookings &amp; Appointments
          </h1>
          <p className="text-xs text-[#64748B]">
            Confirm, manage, and configure appointment slots.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setShowRules((v) => !v)}
        >
          <Settings2 className="mr-1.5 h-4 w-4" />
          {showRules ? "Hide Schedule Rules" : "Slot & Schedule Settings"}
        </Button>
      </div>

      {showRules && (
        <form
          onSubmit={handleSaveRules}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#111827]">
            Booking Availability Rules
          </h2>
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_NAMES.map((name, idx) => {
              const active = workingDays.includes(idx);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                    active
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E7EB] text-[#64748B]"
                  )}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Open Time</Label>
              <Input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Close Time</Label>
              <Input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Break Start (optional)</Label>
              <Input
                type="time"
                value={breakStart}
                onChange={(e) => setBreakStart(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Break End (optional)</Label>
              <Input
                type="time"
                value={breakEnd}
                onChange={(e) => setBreakEnd(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Slot Duration (mins)</Label>
              <Input
                type="number"
                value={slotDuration}
                onChange={(e) => setSlotDuration(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Max Bookings / Slot</Label>
              <Input
                type="number"
                value={maxPerSlot}
                onChange={(e) => setMaxPerSlot(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Buffer Between Slots (mins)</Label>
              <Input
                type="number"
                value={bufferMins}
                onChange={(e) => setBufferMins(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Advance Window (days)</Label>
              <Input
                type="number"
                value={advanceDays}
                onChange={(e) => setAdvanceDays(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Minimum Notice (mins)</Label>
              <Input
                type="number"
                value={minNotice}
                onChange={(e) => setMinNotice(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Cancellation Policy (hours before)</Label>
              <Input
                type="number"
                value={cancelHours}
                onChange={(e) => setCancelHours(e.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoConfirm}
              onChange={(e) => setAutoConfirm(e.target.checked)}
            />
            Automatically confirm new bookings
          </label>

          <Button type="submit" size="sm">
            Save Booking Rules
          </Button>
        </form>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center space-y-2">
          <CalendarCheck className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="text-sm font-semibold text-[#111827]">No bookings yet</p>
          <p className="text-xs text-[#64748B]">
            Customers can book appointments directly from your public business page.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const id = String(b.id);
            const st = String(b.status ?? "pending");
            return (
              <div
                key={id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link href={`/dashboard/lite/bookings/${id}`} className="group">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111827] group-hover:underline">
                        #{String(b.booking_number)} — {String(b.service_name_snapshot)}
                      </span>
                      <Badge variant="outline" className="capitalize text-xs">
                        {st.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {String(b.customer_name)} • {String(b.customer_phone)}
                    </p>
                  </Link>
                  <div className="text-right text-xs text-[#111827]">
                    <p className="font-bold">
                      {String(b.booking_date)} • {String(b.slot_start_time)} –{" "}
                      {String(b.slot_end_time)}
                    </p>
                    <p className="text-[#64748B]">
                      {formatMoney(Number(b.service_price_snapshot ?? 0))}
                    </p>
                  </div>
                </div>

                {Boolean(b.notes) && (
                  <p className="rounded-xl bg-[#F8FAFC] p-2.5 text-xs text-[#475569]">
                    Note: {String(b.notes)}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {st === "pending" && (
                    <>
                      <Button
                        size="sm"
                        disabled={busyId === id}
                        onClick={() => void handleTransition(id, "confirmed")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" /> Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleTransition(id, "rejected")}
                        className="text-rose-600"
                      >
                        <X className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                    </>
                  )}
                  {st === "confirmed" && (
                    <>
                      <Button
                        size="sm"
                        disabled={busyId === id}
                        onClick={() => void handleTransition(id, "in_progress")}
                      >
                        Start Service
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === id}
                        onClick={() => void handleTransition(id, "no_show")}
                      >
                        Mark No-Show
                      </Button>
                    </>
                  )}
                  {st === "in_progress" && (
                    <Button
                      size="sm"
                      disabled={busyId === id}
                      onClick={() => void handleTransition(id, "completed")}
                    >
                      Complete
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
