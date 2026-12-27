"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import { broadcastLiteOrderUpdate } from "@/lib/utils/lite-realtime";
import {
  getLiteAvailableSlotsAction,
  markLiteOrderPaidAction,
  transitionLiteBookingStatusAction,
  transitionLiteOrderStatusAction,
} from "@/services/lite-ordering-actions";
import {
  rescheduleLiteBookingAction,
  updateOrderInternalNotesAction,
} from "@/services/lite-ops-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function LiteOrderDetailView({
  order,
  timeline,
  businessName,
}: {
  order: Record<string, unknown>;
  timeline: Array<Record<string, unknown>>;
  businessName: string;
}) {
  const router = useRouter();
  const id = String(order.id);
  const [st, setOptimisticSt] = React.useOptimistic(
    String(order.lite_status ?? "new"),
    (_curr: string, next: string) => next
  );
  const [payStatus, setOptimisticPayStatus] = React.useOptimistic(
    String(order.payment_status ?? "unpaid"),
    (_curr: string, next: string) => next
  );
  const fulfilment = String(order.fulfilment_type ?? "pickup");
  const items = (order.order_items as Array<Record<string, unknown>>) ?? [];
  const deliveryAddr = order.delivery_address as Record<string, string> | null;
  const phone = String(order.customer_phone ?? "");

  const [internalNotes, setInternalNotes] = React.useState(
    String(order.internal_notes ?? "")
  );
  const [savingNotes, setSavingNotes] = React.useState(false);
  const [busy] = React.useState(false);

  async function handleStatus(target: string) {
    let reason: string | undefined;
    if (target === "rejected" || target === "cancelled") {
      const input = window.prompt(`Enter reason for ${target}:`);
      if (!input || !input.trim()) return;
      reason = input.trim();
    }
    React.startTransition(async () => {
      setOptimisticSt(target);
      broadcastLiteOrderUpdate(
        order.order_token ? String(order.order_token) : null,
        { lite_status: target }
      );
      const res = await transitionLiteOrderStatusAction(id, target, reason);
      if (res.error) {
        toast.error(res.error);
        router.refresh();
        return;
      }
      toast.success(`Order marked ${target.replace(/_/g, " ")}.`);
      router.refresh();
    });
  }

  async function handleMarkPaid() {
    React.startTransition(async () => {
      setOptimisticPayStatus("paid");
      broadcastLiteOrderUpdate(
        order.order_token ? String(order.order_token) : null,
        { payment_status: "paid" }
      );
      const res = await markLiteOrderPaidAction(id);
      if (res.error) {
        toast.error(res.error);
        router.refresh();
        return;
      }
      toast.success("Payment recorded as paid.");
      router.refresh();
    });
  }

  async function handleSaveNotes() {
    setSavingNotes(true);
    const res = await updateOrderInternalNotesAction(id, internalNotes);
    setSavingNotes(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Internal notes saved (private to staff).");
  }

  async function copyPhone() {
    if (!phone) return;
    await navigator.clipboard.writeText(phone);
    toast.success("Phone number copied.");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard/lite/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Link>
        <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" /> Print Receipt
        </Button>
      </div>

      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {businessName} • Receipt #{String(order.order_number)}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
              {String(order.customer_name ?? "Customer")}
            </h1>
            <p className="text-xs text-[#64748B] capitalize">
              {fulfilment.replace(/_/g, " ")} •{" "}
              {new Date(String(order.created_at)).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="text-right space-y-1">
            <Badge variant="outline" className="capitalize">
              {st.replace(/_/g, " ")}
            </Badge>
            <p className="text-xs text-[#64748B] capitalize">
              {String(order.payment_method ?? "").replace(/_/g, " ")} •{" "}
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

        {phone && (
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button asChild size="sm" variant="outline">
              <a href={`tel:${phone}`}>
                <Phone className="mr-1.5 h-3.5 w-3.5" /> Call {phone}
              </a>
            </Button>
            <Button asChild size="sm" variant="outline">
              <a
                href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="mr-1.5 h-3.5 w-3.5 text-emerald-600" /> WhatsApp
              </a>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void copyPhone()}>
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
            </Button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] dark:border-[#263244] pt-4 print:hidden">
          {st === "new" && (
            <>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => void handleStatus("accepted")}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <Check className="mr-1 h-4 w-4" /> Accept Order
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleStatus("rejected")}
                className="text-rose-600"
              >
                <X className="mr-1 h-4 w-4" /> Reject
              </Button>
            </>
          )}
          {st === "accepted" && (
            <>
              <Button size="sm" disabled={busy} onClick={() => void handleStatus("preparing")}>
                <Clock className="mr-1 h-4 w-4" /> Start Preparing
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleStatus("cancelled")}
                className="text-rose-600"
              >
                Cancel Order
              </Button>
            </>
          )}
          {st === "preparing" && (
            <Button size="sm" disabled={busy} onClick={() => void handleStatus("ready")}>
              Mark Ready
            </Button>
          )}
          {st === "ready" && fulfilment === "delivery" && (
            <Button
              size="sm"
              disabled={busy}
              onClick={() => void handleStatus("out_for_delivery")}
            >
              Mark Out for Delivery
            </Button>
          )}
          {(st === "ready" || st === "out_for_delivery") && (
            <Button size="sm" disabled={busy} onClick={() => void handleStatus("completed")}>
              Mark Completed
            </Button>
          )}
          {payStatus !== "paid" && st !== "rejected" && st !== "cancelled" && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void handleMarkPaid()}
            >
              <CreditCard className="mr-1 h-4 w-4" /> Mark Paid
            </Button>
          )}
        </div>
      </section>

      {/* Items & Totals */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-3">
        <h2 className="text-sm font-bold">Items Breakdown</h2>
        <div className="divide-y divide-[#F1F5F9] dark:divide-[#263244]">
          {items.map((it) => (
            <div key={String(it.id)} className="flex justify-between py-2.5 text-sm">
              <div>
                <p className="font-medium">
                  {String(it.quantity)} × {String(it.item_name_snapshot)}
                  {it.variant_name_snapshot ? ` (${String(it.variant_name_snapshot)})` : ""}
                </p>
                {Boolean(it.special_instructions) && (
                  <p className="text-xs italic text-[#64748B]">
                    Note: {String(it.special_instructions)}
                  </p>
                )}
              </div>
              <span className="font-semibold">
                {formatMoney(Number(it.line_total ?? 0))}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1 border-t border-[#E5E7EB] dark:border-[#263244] pt-3 text-xs text-[#64748B]">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatMoney(Number(order.subtotal ?? 0))}</span>
          </div>
          {Number(order.tax_amount ?? 0) > 0 && (
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatMoney(Number(order.tax_amount))}</span>
            </div>
          )}
          {Number(order.delivery_fee ?? 0) > 0 && (
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{formatMoney(Number(order.delivery_fee))}</span>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
            <span>Total</span>
            <span>{formatMoney(Number(order.total_amount ?? 0))}</span>
          </div>
        </div>
      </section>

      {deliveryAddr?.address && (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 text-xs space-y-1">
          <p className="font-bold text-sm flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#E62E4D]" /> Delivery Address
          </p>
          <p>{deliveryAddr.address}</p>
          <p className="text-[#64748B]">
            {[deliveryAddr.landmark, deliveryAddr.city, deliveryAddr.postal_code]
              .filter(Boolean)
              .join(", ")}
          </p>
        </section>
      )}

      {/* Private Internal Notes */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-3 print:hidden">
        <Label className="text-sm font-bold">Internal Notes (Private to Owner)</Label>
        <Textarea
          rows={2}
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          placeholder="Add private prep or delivery notes..."
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={savingNotes}
          onClick={() => void handleSaveNotes()}
        >
          <Save className="mr-1.5 h-3.5 w-3.5" />
          {savingNotes ? "Saving..." : "Save Internal Notes"}
        </Button>
      </section>

      {/* Timeline */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-2.5">
        <h2 className="text-sm font-bold">Status Timeline</h2>
        {timeline.map((t) => (
          <div key={String(t.id)} className="flex justify-between text-xs">
            <span>
              <strong className="capitalize">
                {String(t.lite_status ?? t.to_status).replace(/_/g, " ")}
              </strong>
              {t.notes ? ` — ${String(t.notes)}` : ""}
            </span>
            <span className="text-[#64748B]">
              {new Date(String(t.created_at)).toLocaleTimeString("en-IN")}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

export function LiteBookingDetailView({
  booking,
  timeline,
  businessSlug,
}: {
  booking: Record<string, unknown>;
  timeline: Array<Record<string, unknown>>;
  businessSlug: string;
}) {
  const router = useRouter();
  const id = String(booking.id);
  const st = String(booking.status ?? "pending");
  const phone = String(booking.customer_phone ?? "");

  const [busy, setBusy] = React.useState(false);
  const [newDate, setNewDate] = React.useState(String(booking.booking_date));
  const [slots, setSlots] = React.useState<Array<{ start_time: string; end_time: string }>>([]);
  const [newSlot, setNewSlot] = React.useState("");

  React.useEffect(() => {
    if (!newDate) return;
    void getLiteAvailableSlotsAction({
      businessSlug,
      bookingDate: newDate,
      serviceItemId: (booking.service_item_id as string | null) ?? null,
    }).then((res) => {
      setSlots(res.available ? res.slots : []);
    });
  }, [booking.service_item_id, businessSlug, newDate]);

  async function handleStatus(target: string) {
    let reason: string | undefined;
    if (target === "rejected" || target === "cancelled") {
      const input = window.prompt(`Enter reason for ${target}:`);
      if (!input || !input.trim()) return;
      reason = input.trim();
    }
    setBusy(true);
    const res = await transitionLiteBookingStatusAction(id, target, reason);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Booking marked ${target.replace(/_/g, " ")}.`);
    router.refresh();
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!newDate || !newSlot) {
      toast.error("Choose a new date and available slot.");
      return;
    }
    setBusy(true);
    const res = await rescheduleLiteBookingAction({
      bookingId: id,
      newDate,
      newSlotStart: newSlot,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Booking rescheduled.");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/dashboard/lite/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Bookings
      </Link>

      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Booking #{String(booking.booking_number)}
            </p>
            <h1 className="mt-1 text-xl font-bold">
              {String(booking.service_name_snapshot)}
            </h1>
            <p className="text-sm text-[#64748B]">
              {String(booking.customer_name)} • {phone}
            </p>
          </div>
          <div className="text-right">
            <Badge variant="outline" className="capitalize">
              {st.replace(/_/g, " ")}
            </Badge>
            <p className="mt-1 text-sm font-bold">
              {formatMoney(Number(booking.service_price_snapshot ?? 0))}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 rounded-xl bg-[#F8FAFC] dark:bg-[#182131] p-3.5 text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <Calendar className="h-4 w-4" /> {String(booking.booking_date)}
          </span>
          <span className="flex items-center gap-1.5 font-semibold">
            <Clock className="h-4 w-4" /> {String(booking.slot_start_time)} –{" "}
            {String(booking.slot_end_time)}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {phone && (
            <Button asChild size="sm" variant="outline">
              <a href={`tel:${phone}`}>
                <Phone className="mr-1.5 h-3.5 w-3.5" /> Call
              </a>
            </Button>
          )}
          {st === "pending" && (
            <>
              <Button size="sm" disabled={busy} onClick={() => void handleStatus("confirmed")}>
                Confirm
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleStatus("rejected")}
                className="text-rose-600"
              >
                Reject
              </Button>
            </>
          )}
          {st === "confirmed" && (
            <>
              <Button size="sm" disabled={busy} onClick={() => void handleStatus("arrived")}>
                Mark Arrived
              </Button>
              <Button size="sm" disabled={busy} onClick={() => void handleStatus("in_progress")}>
                Start Service
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleStatus("no_show")}
              >
                No-Show
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleStatus("cancelled")}
                className="text-rose-600"
              >
                Cancel
              </Button>
            </>
          )}
          {st === "arrived" && (
            <Button size="sm" disabled={busy} onClick={() => void handleStatus("in_progress")}>
              Start Service
            </Button>
          )}
          {st === "in_progress" && (
            <Button size="sm" disabled={busy} onClick={() => void handleStatus("completed")}>
              Complete Appointment
            </Button>
          )}
        </div>
      </section>

      {["pending", "confirmed", "arrived"].includes(st) && (
        <form
          onSubmit={handleReschedule}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-3"
        >
          <h2 className="text-sm font-bold">Reschedule Appointment</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label className="text-xs">New Date</Label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  setNewSlot("");
                }}
                className="w-44"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Available Slot</Label>
              <select
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                className="h-9 rounded-md border border-[#E5E7EB] bg-transparent px-3 text-sm"
              >
                <option value="">Select slot...</option>
                {slots.map((s) => (
                  <option key={s.start_time} value={s.start_time}>
                    {s.start_time} – {s.end_time}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" size="sm" disabled={busy || !newSlot}>
              Reschedule
            </Button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-2.5">
        <h2 className="text-sm font-bold">History</h2>
        {timeline.map((t) => (
          <div key={String(t.id)} className="flex justify-between text-xs">
            <span>
              <strong className="capitalize">
                {String(t.lite_status ?? t.to_status).replace(/_/g, " ")}
              </strong>
              {t.notes ? ` — ${String(t.notes)}` : ""}
            </span>
            <span className="text-[#64748B]">
              {new Date(String(t.created_at)).toLocaleTimeString("en-IN")}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
