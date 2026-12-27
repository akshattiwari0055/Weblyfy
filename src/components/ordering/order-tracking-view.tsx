"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Star,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatMoney,
  ORDER_TIMELINE_STEPS,
  type OrderStatus,
  type PublicOrderPayload,
} from "@/constants/ordering";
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
import { cn } from "@/lib/utils/cn";

const STATUS_INDEX: Record<OrderStatus, number> = {
  received: 0,
  confirmed: 1,
  preparing: 2,
  ready: 3,
  served: 4,
  completed: 5,
  cancelled: -1,
};

export function OrderTrackingView({
  initialOrder,
}: {
  initialOrder: PublicOrderPayload;
}) {
  const [order, setOrder] = React.useState<PublicOrderPayload>(initialOrder);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [feedbackSubmittedLocal, setFeedbackSubmittedLocal] = React.useState(false);
  const [rating, setRating] = React.useState(0);
  const [feedbackMsg, setFeedbackMsg] = React.useState("");
  const [submittingFeedback] = React.useState(false);
  const promptedRef = React.useRef(false);

  const savedQrToken = React.useSyncExternalStore(
    () => () => {},
    () => window.localStorage.getItem("weblyfy_last_qr_token"),
    () => null
  );
  const storedFeedbackDone = React.useSyncExternalStore(
    () => () => {},
    () => window.localStorage.getItem(`weblyfy_feedback_done_${order.order_token}`),
    () => null
  );
  const feedbackSubmitted = feedbackSubmittedLocal || storedFeedbackDone === "1";
  const backMenuHref = savedQrToken ? `/menu/${savedQrToken}` : null;

  React.useEffect(() => {
    if (order.status !== "completed" || feedbackSubmitted || promptedRef.current) return;
    promptedRef.current = true;
    const timer = window.setTimeout(() => {
      setFeedbackOpen(true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [order.status, feedbackSubmitted]);

  function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error("Please tap a star rating (1 to 5).");
      return;
    }
    try {
      window.localStorage.setItem(`weblyfy_feedback_done_${order.order_token}`, "1");
    } catch {
      // Ignore storage errors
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
          // Ignore
        }
        setFeedbackSubmittedLocal(false);
        toast.error(res.error);
      }
    });
  }

  const refreshStatus = React.useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(
        `/api/public/order/${encodeURIComponent(order.order_token)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const next = (await res.json()) as PublicOrderPayload;
        if (next && next.order_token) {
          setOrder(next);
        }
      }
    } catch {
      // Silent retry on next poll
    } finally {
      setIsRefreshing(false);
    }
  }, [order.order_token]);

  // Safe polling fallback for live order updates
  React.useEffect(() => {
    if (order.status === "completed" || order.status === "cancelled") {
      return;
    }
    const timer = window.setInterval(() => {
      void refreshStatus();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [order.status, refreshStatus]);

  const currentIdx = STATUS_INDEX[order.status] ?? 0;
  const isCancelled = order.status === "cancelled";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] pb-12">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F3] text-[#E62E4D]">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">
                {order.outlet_name}
              </p>
              <p className="text-xs text-[#64748B]">
                {order.organisation_name} • Table {order.table_number}
              </p>
            </div>
          </div>
          {backMenuHref && (
            <Button asChild variant="outline" size="sm" className="text-xs">
              <Link href={backMenuHref}>Order More</Link>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshStatus()}
            disabled={isRefreshing}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-5">
        {/* Order Header Card */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center space-y-3">
          <Badge className="bg-[#FFF1F3] text-[#E62E4D] hover:bg-[#FFF1F3] border border-[#FECDD3] font-mono">
            Order #{order.order_number}
          </Badge>
          <h1 className="text-2xl font-bold text-[#111827]">
            {isCancelled
              ? "Order Cancelled"
              : order.status === "completed"
                ? "Order Completed"
                : "Your Order is Confirmed"}
          </h1>
          <p className="text-xs text-[#64748B]">
            Placed on{" "}
            {new Date(order.created_at).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </section>

        {/* Status Timeline */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
              Live Status
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
              <Clock className="h-3.5 w-3.5" />
              Auto-updates every 10s
            </span>
          </div>

          {isCancelled ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">This order was cancelled</p>
                <p className="text-xs text-rose-700">
                  Please speak with your server if you need assistance.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {ORDER_TIMELINE_STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return (
                  <div key={step.status} className="flex items-start gap-3">
                    <div
                      className={cn(
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                        done
                          ? "border-[#E62E4D] bg-[#E62E4D] text-white"
                          : "border-[#CBD5E1] bg-white text-[#94A3B8]"
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={cn(
                            "text-sm font-semibold",
                            done ? "text-[#111827]" : "text-[#94A3B8]"
                          )}
                        >
                          {step.label}
                        </p>
                        {active && (
                          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 text-[10px]">
                            Current
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Itemized Bill Snapshot */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#64748B]">
            Order Items
          </h2>
          <div className="divide-y divide-[#E5E7EB]">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold text-[#111827]">
                    {item.quantity} &times; {item.item_name}
                  </p>
                  {item.variant_name && (
                    <p className="text-xs text-[#64748B]">
                      Option: {item.variant_name}
                    </p>
                  )}
                  {item.modifiers.length > 0 && (
                    <p className="text-xs text-[#64748B]">
                      Add-ons:{" "}
                      {item.modifiers.map((m) => m.option_name).join(", ")}
                    </p>
                  )}
                  {item.special_instructions && (
                    <p className="text-xs italic text-[#64748B]">
                      Note: {item.special_instructions}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-semibold">
                  {formatMoney(Number(item.line_total), order.currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3 text-sm">
            <div className="flex justify-between text-[#64748B]">
              <span>Subtotal</span>
              <span>{formatMoney(Number(order.subtotal), order.currency)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>
                {order.tax_label} ({order.tax_percentage}%)
              </span>
              <span>
                {formatMoney(Number(order.tax_amount), order.currency)}
              </span>
            </div>
            {Number(order.service_charge_amount) > 0 && (
              <div className="flex justify-between text-[#64748B]">
                <span>
                  Service Charge ({order.service_charge_percentage}%)
                </span>
                <span>
                  {formatMoney(
                    Number(order.service_charge_amount),
                    order.currency
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold text-[#111827]">
              <span>Total</span>
              <span>
                {formatMoney(Number(order.total_amount), order.currency)}
              </span>
            </div>
          </div>
        </section>

        {order.status === "completed" && !feedbackSubmitted && (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFeedbackOpen(true)}
            >
              <Star className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
              Rate Your Experience
            </Button>
          </div>
        )}

        <div className="text-center">
          <Button asChild variant="outline" size="sm">
            <Link href="/">Powered by Weblyfy Restaurant OS</Link>
          </Button>
        </div>
      </main>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>How was your experience?</DialogTitle>
            <DialogDescription>
              Tap a star rating for #{order.order_number} at {order.outlet_name}.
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
                      star <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              placeholder="Optional message (e.g. Great food and fast service!)"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#E62E4D] focus:outline-none"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFeedbackOpen(false)}
              >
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
