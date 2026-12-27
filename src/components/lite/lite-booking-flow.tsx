"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  Clock,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { PublicBusinessPagePayload } from "@/constants/business-page";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import {
  createLiteBookingAction,
  getLiteAvailableSlotsAction,
} from "@/services/lite-ordering-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function getUpcomingDates(days: number): Array<{ iso: string; label: string; sub: string }> {
  const out: Array<{ iso: string; label: string; sub: string }> = [];
  const now = new Date();
  for (let i = 0; i < Math.min(days, 21); i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const label =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : d.toLocaleDateString("en-IN", { weekday: "short" });
    const sub = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    out.push({ iso, label, sub });
  }
  return out;
}

export function LiteBookingSelector({
  business,
  initialServiceId,
}: {
  business: PublicBusinessPagePayload;
  initialServiceId?: string;
}) {
  const router = useRouter();
  const services = React.useMemo(
    () => business.items.filter((i) => i.is_available),
    [business.items]
  );

  const [selectedServiceId, setSelectedServiceId] = React.useState<string>(
    initialServiceId && services.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : services[0]?.id ?? ""
  );

  const dates = React.useMemo(
    () => getUpcomingDates(business.booking_config?.advance_booking_days ?? 14),
    [business.booking_config?.advance_booking_days]
  );
  const [selectedDate, setSelectedDate] = React.useState<string>(dates[0]?.iso ?? "");
  const [slots, setSlots] = React.useState<
    Array<{ start_time: string; end_time: string; remaining_capacity: number }>
  >([]);
  const [slotReason, setSlotReason] = React.useState<string | null>(null);
  const [loadedKey, setLoadedKey] = React.useState<string>("");
  const [selectedSlot, setSelectedSlot] = React.useState<string>("");

  const requestKey = `${business.slug}:${selectedDate}:${selectedServiceId}`;
  const loadingSlots = Boolean(selectedDate) && loadedKey !== requestKey;

  React.useEffect(() => {
    if (!selectedDate) return;
    let cancelled = false;
    void getLiteAvailableSlotsAction({
      businessSlug: business.slug,
      bookingDate: selectedDate,
      serviceItemId: selectedServiceId || null,
    }).then((res) => {
      if (cancelled) return;
      setLoadedKey(requestKey);
      setSelectedSlot("");
      if (!res.available) {
        setSlots([]);
        setSlotReason(res.reason ?? "No slots available on this date");
      } else {
        setSlots(res.slots ?? []);
        setSlotReason(
          (res.slots ?? []).length === 0
            ? "All slots are booked for this date."
            : null
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [business.slug, requestKey, selectedDate, selectedServiceId]);

  function handleContinue() {
    if (!selectedServiceId || !selectedDate || !selectedSlot) {
      toast.error("Please select a service, date, and time slot.");
      return;
    }
    router.push(
      `/b/${business.slug}/book/checkout?service=${encodeURIComponent(
        selectedServiceId
      )}&date=${encodeURIComponent(selectedDate)}&slot=${encodeURIComponent(
        selectedSlot
      )}`
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            {business.name}
          </Link>
          <span className="text-xs font-semibold text-[#64748B]">Book Appointment</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#111827]">Book an Appointment</h1>
          <p className="text-xs text-[#64748B]">
            {business.booking_config?.auto_confirm
              ? "Instant confirmation upon booking."
              : "Bookings are reviewed and confirmed by the business."}
          </p>
        </div>

        {/* 1. Service */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#111827]">1. Select Service</h2>
          {services.length === 0 ? (
            <p className="text-xs text-[#64748B]">No bookable services listed yet.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {services.map((srv) => {
                const active = srv.id === selectedServiceId;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition",
                      active
                        ? "border-[#111827] bg-[#F8FAFC]"
                        : "border-[#E5E7EB] bg-white"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111827]">
                        {srv.name}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {business.booking_config?.slot_duration_minutes ?? 30} mins
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#111827] shrink-0">
                      {formatMoney(Number(srv.discounted_price ?? srv.base_price))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Date */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
            <Calendar className="h-4 w-4 text-[#E62E4D]" />
            2. Choose Date
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {dates.map((d) => {
              const active = d.iso === selectedDate;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedDate(d.iso)}
                  className={cn(
                    "shrink-0 rounded-xl border px-3.5 py-2 text-center transition",
                    active
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E7EB] bg-white text-[#111827]"
                  )}
                >
                  <p className="text-xs font-bold">{d.label}</p>
                  <p className="text-[11px] opacity-80">{d.sub}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Slots */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
            <Clock className="h-4 w-4 text-[#E62E4D]" />
            3. Available Time Slots
          </h2>
          {loadingSlots ? (
            <div className="flex items-center gap-2 py-6 text-xs text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking live slot availability...
            </div>
          ) : slots.length === 0 ? (
            <p className="rounded-xl bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
              {slotReason ?? "No available slots for this date."}
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const active = slot.start_time === selectedSlot;
                return (
                  <button
                    key={slot.start_time}
                    type="button"
                    onClick={() => setSelectedSlot(slot.start_time)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition",
                      active
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E7EB] bg-white text-[#111827] hover:border-[#94A3B8]"
                    )}
                  >
                    {slot.start_time}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <Button
          type="button"
          disabled={!selectedServiceId || !selectedDate || !selectedSlot}
          onClick={handleContinue}
          style={{ backgroundColor: business.accent_color }}
          className="h-12 w-full text-base font-bold text-white"
        >
          Continue to Confirm
        </Button>
      </main>
    </div>
  );
}

export function LiteBookingCheckout({
  business,
  serviceId,
  bookingDate,
  slotStartTime,
}: {
  business: PublicBusinessPagePayload;
  serviceId: string;
  bookingDate: string;
  slotStartTime: string;
}) {
  const router = useRouter();
  const service = business.items.find((i) => i.id === serviceId);

  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const idempotencyKeyRef = React.useRef<string>("");

  if (!service || !bookingDate || !slotStartTime) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-3">
        <p className="text-sm font-semibold text-[#111827]">
          Missing booking selection
        </p>
        <Button asChild size="sm">
          <Link href={`/b/${business.slug}/book`}>Select Service &amp; Slot</Link>
        </Button>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `bk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    setSubmitting(true);
    const res = await createLiteBookingAction({
      businessSlug: business.slug,
      idempotencyKey: idempotencyKeyRef.current,
      serviceItemId: service!.id,
      bookingDate,
      slotStartTime,
      customerName,
      customerPhone,
      customerEmail,
      notes,
    });
    setSubmitting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success(`Booking ${res.bookingNumber} submitted!`);
    router.push(`/b/${business.slug}/booking/${res.bookingToken}`);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${business.slug}/book`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            Change Slot
          </Link>
          <span className="text-xs font-semibold text-[#64748B]">{business.name}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold text-[#111827]">Confirm Appointment</h1>

        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#111827]">{service.name}</span>
            <span className="font-bold text-[#111827]">
              {formatMoney(Number(service.discounted_price ?? service.base_price))}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <Badge variant="outline">{bookingDate}</Badge>
            <Badge variant="outline">{slotStartTime}</Badge>
            <span>
              {business.booking_config?.auto_confirm
                ? "Auto-confirmed immediately"
                : "Awaiting owner confirmation"}
            </span>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#111827]">Your Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Priya Nair"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mobile Number *</Label>
              <Input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Email (optional)</Label>
            <Input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="priya@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred stylist, special requests..."
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: business.accent_color }}
            className="h-12 w-full text-base font-bold text-white"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting Booking...
              </>
            ) : (
              <>
                <CalendarCheck className="mr-2 h-4 w-4" />
                Confirm Appointment
              </>
            )}
          </Button>
          <p className="flex items-center justify-center gap-1 text-[11px] text-[#64748B]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Slot availability is locked atomically on submission.
          </p>
        </form>
      </main>
    </div>
  );
}
