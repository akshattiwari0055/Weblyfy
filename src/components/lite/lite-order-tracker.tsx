"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Package,
  Phone,
  RefreshCw,
  Star,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/constants/ordering";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import type { LiteOrderTrackingPayload } from "@/services/lite-ordering-service";
import { submitQuickOrderFeedbackAction } from "@/services/ordering-actions";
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

const STATUS_LABELS: Record<string, string> = {
  new: "Order Placed",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export function LiteOrderTracker({
  initialOrder,
}: {
  initialOrder: LiteOrderTrackingPayload;
}) {
  const [order, setOrder] = React.useState(initialOrder);
  const [refreshing, setRefreshing] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [feedbackSubmittedLocal, setFeedbackSubmittedLocal] = React.useState(false);
  const [rating, setRating] = React.useState(0);
  const [feedbackMsg, setFeedbackMsg] = React.useState("");
  const [submittingFeedback] = React.useState(false);
  const promptedRef = React.useRef(false);

  const storedFeedbackDone = React.useSyncExternalStore(
    () => () => {},
    () => window.localStorage.getItem(`weblyfy_feedback_done_${order.order_token}`),
    () => null
  );
  const feedbackSubmitted = feedbackSubmittedLocal || storedFeedbackDone === "1";

  React.useEffect(() => {
    if (order.lite_status !== "completed" || feedbackSubmitted || promptedRef.current) return;
    promptedRef.current = true;
    const t = window.setTimeout(() => setFeedbackOpen(true), 400);
    return () => window.clearTimeout(t);
  }, [order.lite_status, feedbackSubmitted]);

  function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      toast.error("Please tap a star rating (1 to 5).");
      return;
    }
    try {
      window.localStorage.setItem(`weblyfy_feedback_done_${order.order_token}`, "1");
    } catch {
      // ignore storage errors
    }
    setFeedbackSubmittedLocal(true);
    setFeedbackOpen(false);
    toast.success("Thank you for your feedback!");

    void submitQuickOrderFeedbackAction({
      orderToken: order.order_token,
      rating,
      message: feedbackMsg,
    }).then((res) => {
      if (res.error) {
        try {
          window.localStorage.removeItem(`weblyfy_feedback_done_${order.order_token}`);
        } catch {
          // ignore
        }
        setFeedbackSubmittedLocal(false);
        toast.error(res.error);
      }
    });
  }

  const refreshOrder = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/public/lite-order/${encodeURIComponent(order.order_token)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as LiteOrderTrackingPayload;
        setOrder(json);
      }
    } finally {
      setRefreshing(false);
    }
  }, [order.order_token]);

  React.useEffect(() => {
    const isFinal =
      order.lite_status === "completed" ||
      order.lite_status === "rejected" ||
      order.lite_status === "cancelled";

    const supabase = createSupabaseBrowserClient();
    const poll = isFinal
      ? null
      : window.setInterval(() => {
          if (document.visibilityState === "visible") {
            void refreshOrder();
          }
        }, 1500);

    const onVisibility = () => {
      if (document.visibilityState === "visible" && !isFinal) {
        void refreshOrder();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (!supabase) {
      return () => {
        if (poll) window.clearInterval(poll);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    const broadcastChannel = supabase
      .channel(`lite-order-broadcast-${order.order_token}`)
      .on(
        "broadcast",
        { event: "status_update" },
        ({ payload }: { payload: { lite_status?: string; payment_status?: string } }) => {
          if (payload && (payload.lite_status || payload.payment_status)) {
            setOrder((curr) => ({
              ...curr,
              ...(payload.lite_status
                ? { lite_status: payload.lite_status as LiteOrderTrackingPayload["lite_status"] }
                : {}),
              ...(payload.payment_status
                ? { payment_status: payload.payment_status as LiteOrderTrackingPayload["payment_status"] }
                : {}),
            }));
          }
          void refreshOrder();
        }
      )
      .subscribe();

    return () => {
      if (poll) window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibility);
      void supabase.removeChannel(broadcastChannel);
    };
  }, [order.order_token, order.lite_status, refreshOrder]);

  const steps = React.useMemo(() => {
    if (order.fulfilment_type === "delivery") {
      return ["new", "accepted", "preparing", "ready", "out_for_delivery", "completed"];
    }
    return ["new", "accepted", "preparing", "ready", "completed"];
  }, [order.fulfilment_type]);

  const isTerminated =
    order.lite_status === "rejected" || order.lite_status === "cancelled";
  const currentStepIdx = steps.indexOf(order.lite_status);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href={`/b/${order.business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            {order.business.name}
          </Link>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refreshOrder()}
            disabled={refreshing}
          >
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {/* Status Hero */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {order.business.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={order.business.logo_url}
                  alt={order.business.name}
                  className="h-11 w-11 rounded-xl object-cover border border-[#E5E7EB]"
                />
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Order #{order.order_number}
                </p>
                <h1 className="text-lg font-bold text-[#111827]">
                  {STATUS_LABELS[order.lite_status] ?? order.lite_status}
                </h1>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <Badge
                variant="outline"
                className={cn(
                  "capitalize",
                  order.payment_status === "paid"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                )}
              >
                Payment: {order.payment_status}
              </Badge>
              <span className="text-[11px] text-[#64748B] capitalize">
                {order.payment_method.replace(/_/g, " ")} •{" "}
                {order.fulfilment_type.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {order.estimated_prep_minutes && !isTerminated && order.lite_status !== "completed" && (
            <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569]">
              <Clock className="h-4 w-4 text-[#2563EB]" />
              Estimated preparation time: ~{order.estimated_prep_minutes} mins
            </div>
          )}

          {isTerminated ? (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-3 text-xs font-medium text-rose-700">
              <XCircle className="h-4 w-4 shrink-0" />
              This order was {order.lite_status}. Please contact {order.business.name} if you need help.
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              {steps.map((step, idx) => {
                const done = currentStepIdx >= idx;
                return (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold",
                        done
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-[#CBD5E1] bg-white text-[#94A3B8]"
                      )}
                    >
                      {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                    </div>
                    <span
                      className={cn(
                        "text-xs font-semibold",
                        done ? "text-[#111827]" : "text-[#94A3B8]"
                      )}
                    >
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Items */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
            <Package className="h-4 w-4" />
            Order Summary
          </h2>
          <div className="divide-y divide-[#F1F5F9]">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-[#111827]">
                    {item.quantity} × {item.name}
                    {item.variant_name ? ` (${item.variant_name})` : ""}
                  </p>
                  {item.modifiers.length > 0 && (
                    <p className="text-xs text-[#64748B]">
                      {item.modifiers.map((m) => m.name).join(", ")}
                    </p>
                  )}
                  {item.special_instructions && (
                    <p className="text-xs italic text-[#64748B]">
                      Note: {item.special_instructions}
                    </p>
                  )}
                </div>
                <span className="font-semibold text-[#111827]">
                  {formatMoney(Number(item.line_total))}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1 border-t border-[#E5E7EB] pt-3 text-xs text-[#64748B]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(Number(order.subtotal))}</span>
            </div>
            {Number(order.tax_amount) > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{formatMoney(Number(order.tax_amount))}</span>
              </div>
            )}
            {Number(order.delivery_fee) > 0 && (
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span>{formatMoney(Number(order.delivery_fee))}</span>
              </div>
            )}
            {Number(order.packing_fee ?? 0) > 0 && (
              <div className="flex justify-between">
                <span>Packing Charge</span>
                <span>{formatMoney(Number(order.packing_fee))}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-sm font-bold text-[#111827]">
              <span>Total</span>
              <span>{formatMoney(Number(order.total_amount))}</span>
            </div>
          </div>
        </section>

        {order.lite_status === "completed" && !feedbackSubmitted && (
          <Button
            type="button"
            variant="outline"
            className="w-full border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
            onClick={() => setFeedbackOpen(true)}
          >
            <Star className="mr-1.5 h-4 w-4 fill-amber-400 text-amber-500" />
            Rate Your Order
          </Button>
        )}

        {order.business.phone && (
          <Button asChild variant="outline" className="w-full">
            <a href={`tel:${order.business.phone}`}>
              <Phone className="mr-2 h-4 w-4" />
              Contact {order.business.name}
            </a>
          </Button>
        )}
      </main>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>How was your order?</DialogTitle>
            <DialogDescription>
              Tap a star rating for #{order.order_number} at {order.business.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitFeedback} className="space-y-4">
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="rounded-lg p-1.5 transition hover:scale-110"
                  aria-label={`${star} star`}
                >
                  <Star
                    className={cn(
                      "h-8 w-8",
                      star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              placeholder="Optional comment (e.g. Fresh items and fast service!)"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#E62E4D] focus:outline-none"
            />
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setFeedbackOpen(false)}>
                Skip
              </Button>
              <Button type="submit" disabled={submittingFeedback || rating < 1}>
                {submittingFeedback ? "Submitting..." : "Submit Feedback"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
