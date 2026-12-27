"use client";

import * as React from "react";
import { CheckCircle2, CreditCard, Printer, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/constants/ordering";
import { initiatePublicBillRazorpayAction } from "@/services/billing-actions";
import { Button } from "@/components/ui/button";

export function PublicBillActions({
  secureToken,
  amountDue,
  currency,
  razorpayConfigured,
}: {
  secureToken: string;
  amountDue: number;
  currency: string;
  razorpayConfigured: boolean;
}) {
  const [busy, setBusy] = React.useState(false);

  async function handlePayOnline() {
    if (!razorpayConfigured) {
      toast.info(
        "Online payment gateway is not configured yet. Please pay via Cash or UPI at the counter."
      );
      return;
    }
    setBusy(true);
    const res = await initiatePublicBillRazorpayAction(secureToken);
    setBusy(false);
    if (!res.configured || res.error) {
      toast.info(
        res.error ??
          "Online payment gateway is not configured yet. Please pay at the counter."
      );
      return;
    }
    toast.success(`Payment order ${res.razorpayOrderId} initiated.`);
  }

  return (
    <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
      {amountDue <= 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Paid in Full — Thank you for dining with us!</span>
        </div>
      ) : (
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F3]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111827]">
              Payment Options
            </span>
            <span className="text-xs font-bold text-[#E62E4D]">
              Due: {formatMoney(amountDue, currency)}
            </span>
          </div>

          <Button
            type="button"
            disabled={busy}
            onClick={() => void handlePayOnline()}
            className="w-full"
          >
            <CreditCard className="mr-2 h-4 w-4" />
            {busy
              ? "Initiating Payment..."
              : razorpayConfigured
                ? `Pay ${formatMoney(amountDue, currency)} Online (UPI / Card)`
                : "Pay Online (Gateway Setup Pending)"}
          </Button>

          <div className="flex items-start gap-2 text-[11px] text-[#64748B]">
            <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E62E4D]" />
            <span>
              {razorpayConfigured
                ? "Supports UPI, Debit/Credit Cards, and NetBanking via Razorpay."
                : "Online card/UPI gateway is not configured yet. You can pay via Cash, UPI QR, or Card with your server or at the billing counter."}
            </span>
          </div>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => window.print()}
      >
        <Printer className="mr-1.5 h-3.5 w-3.5" />
        Print / Save Bill
      </Button>
    </div>
  );
}
