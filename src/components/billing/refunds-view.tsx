"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { PaymentRecord, RefundRecord } from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import {
  requestRefundAction,
  reviewRefundAction,
} from "@/services/billing-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RefundsView({
  refunds,
  payments,
  isManager,
}: {
  refunds: RefundRecord[];
  payments: PaymentRecord[];
  isManager: boolean;
}) {
  const router = useRouter();
  const completedPayments = payments.filter(
    (p) => p.payment_status === "completed"
  );
  const [selectedPayId, setSelectedPayId] = React.useState(
    completedPayments[0]?.id ?? ""
  );
  const [amount, setAmount] = React.useState(
    completedPayments[0] ? String(completedPayments[0].amount) : ""
  );
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    const pay = completedPayments.find((p) => p.id === selectedPayId);
    if (!pay) return;
    setBusy(true);
    const res = await requestRefundAction({
      paymentId: pay.id,
      invoiceId: pay.invoice_id,
      amount: Number(amount),
      reason,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Refund requested.");
    setReason("");
    router.refresh();
  }

  async function handleReview(id: string, decision: "completed" | "rejected") {
    const res = await reviewRefundAction(id, decision);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Refund ${decision}.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/billing">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Billing
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Refunds &amp; Adjustments</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleRequest}
          className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Request Refund
            </h2>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Completed Payment</Label>
            <select
              value={selectedPayId}
              onChange={(e) => {
                setSelectedPayId(e.target.value);
                const found = completedPayments.find(
                  (p) => p.id === e.target.value
                );
                if (found) setAmount(String(found.amount));
              }}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="">Select payment...</option>
              {completedPayments.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.invoice_number} — {p.payment_method.toUpperCase()} (
                  {formatMoney(p.amount, p.currency)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Refund Amount</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Reason *</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="E.g. Dish returned / overcharged"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={busy || !selectedPayId}
            className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            Submit Refund Request
          </Button>
        </form>

        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3 lg:col-span-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Refund History ({refunds.length})
          </h2>
          {refunds.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No refunds requested yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {refunds.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold">
                      {r.invoice_number} •{" "}
                      <span className="font-mono">
                        {formatMoney(r.amount)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{r.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {r.refund_status}
                    </Badge>
                    {isManager && r.refund_status === "requested" && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleReview(r.id, "completed")}
                          className="h-7 bg-emerald-600 text-white text-xs"
                        >
                          <Check className="mr-1 h-3 w-3" />
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleReview(r.id, "rejected")}
                          className="h-7 text-rose-600 text-xs"
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
