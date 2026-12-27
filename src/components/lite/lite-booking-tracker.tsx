"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import { cancelLiteBookingAction } from "@/services/lite-ordering-actions";
import type { LiteBookingTrackingPayload } from "@/services/lite-ordering-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LiteBookingTracker({
  initialBooking,
}: {
  initialBooking: LiteBookingTrackingPayload;
}) {
  const [booking, setBooking] = React.useState(initialBooking);
  const [refreshing, setRefreshing] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/public/lite-booking/${encodeURIComponent(booking.booking_token)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        setBooking((await res.json()) as LiteBookingTrackingPayload);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    const res = await cancelLiteBookingAction(
      booking.booking_token,
      "Cancelled by customer from tracking page"
    );
    setCancelling(false);
    if (!res.success) {
      toast.error(res.error ?? "Unable to cancel booking.");
      return;
    }
    toast.success("Booking cancelled.");
    await refresh();
  }

  const canCancel =
    booking.status === "pending" || booking.status === "confirmed";

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${booking.business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            {booking.business.name}
          </Link>
          <Button type="button" size="sm" variant="outline" onClick={() => void refresh()}>
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Booking #{booking.booking_number}
              </p>
              <h1 className="text-lg font-bold text-[#111827]">
                {booking.service_name}
              </h1>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "capitalize",
                booking.status === "confirmed" || booking.status === "completed"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : booking.status === "rejected" || booking.status === "cancelled"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
              )}
            >
              {booking.status.replace(/_/g, " ")}
            </Badge>
          </div>

          <div className="grid gap-3 rounded-xl bg-[#F8FAFC] p-4 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2 text-[#111827]">
              <Calendar className="h-4 w-4 text-[#64748B]" />
              <span>{booking.booking_date}</span>
            </div>
            <div className="flex items-center gap-2 text-[#111827]">
              <Clock className="h-4 w-4 text-[#64748B]" />
              <span>
                {booking.slot_start_time} – {booking.slot_end_time} ({booking.duration_minutes} mins)
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#64748B] border-t border-[#E5E7EB] pt-3">
            <span>Booked for: <strong className="text-[#111827]">{booking.customer_name}</strong></span>
            <span>
              {formatMoney(Number(booking.service_price))} •{" "}
              {booking.payment_method.replace(/_/g, " ")} ({booking.payment_status})
            </span>
          </div>

          {booking.status === "pending" && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Your appointment request is awaiting confirmation from {booking.business.name}.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#111827]">Timeline</h2>
          <div className="space-y-2.5">
            {booking.timeline.map((t, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs">
                {t.status === "cancelled" || t.status === "rejected" ? (
                  <XCircle className="mt-0.5 h-4 w-4 text-rose-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                )}
                <div>
                  <p className="font-semibold capitalize text-[#111827]">
                    {t.status.replace(/_/g, " ")}
                  </p>
                  {t.notes && <p className="text-[#64748B]">{t.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {booking.business.address && (
          <div className="flex items-start gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs text-[#475569]">
            <MapPin className="h-4 w-4 shrink-0 text-[#64748B]" />
            <span>
              {[booking.business.address, booking.business.city].filter(Boolean).join(", ")}
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {booking.business.phone && (
            <Button asChild variant="outline" className="flex-1">
              <a href={`tel:${booking.business.phone}`}>
                <Phone className="mr-2 h-4 w-4" />
                Call Business
              </a>
            </Button>
          )}
          {canCancel && (
            <Button
              type="button"
              variant="outline"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="flex-1 border-rose-200 text-rose-600 hover:bg-rose-50"
            >
              {cancelling ? "Cancelling..." : "Cancel Booking"}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
