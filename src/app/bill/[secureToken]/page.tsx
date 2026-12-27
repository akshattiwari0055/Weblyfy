import type { Metadata } from "next";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/constants/ordering";
import { getPublicBillByToken } from "@/services/billing-service";
import { isRazorpayConfigured } from "@/services/razorpay-service";
import { PublicBillActions } from "@/components/billing/public-bill-actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Bill",
  description: "View your itemized restaurant bill and payment status.",
};

export default async function PublicCustomerBillPage({
  params,
}: {
  params: Promise<{ secureToken: string }>;
}) {
  const { secureToken } = await params;
  const bill = await getPublicBillByToken(secureToken);

  if (!bill) {
    return (
      <QrInvalidView
        title="Bill Not Found"
        message="This bill link is invalid, expired, or has been voided."
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#111827]">
      <div className="mx-auto max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
          <div>
            <h1 className="text-lg font-bold">
              {bill.outlet_snapshot.legal_name ||
                bill.outlet_snapshot.organisation_name}
            </h1>
            <p className="text-xs text-[#64748B]">
              {bill.outlet_snapshot.outlet_name}
            </p>
            {bill.outlet_snapshot.gstin && (
              <p className="mt-1 font-mono text-[11px]">
                GSTIN: {bill.outlet_snapshot.gstin}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono font-bold">{bill.invoice_number}</p>
            <Badge variant="outline" className="mt-1 capitalize">
              {bill.invoice_status.replace("_", " ")}
            </Badge>
          </div>
        </div>

        <div className="divide-y divide-[#E5E7EB] text-sm">
          {bill.items.map((it, idx) => (
            <div key={idx} className="flex justify-between py-2.5">
              <div>
                <p className="font-medium">
                  {it.quantity} &times; {it.name}
                </p>
                {it.variant && (
                  <p className="text-xs text-[#64748B]">{it.variant}</p>
                )}
              </div>
              <span className="font-mono font-semibold">
                {formatMoney(Number(it.total_amount), bill.currency)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border-t border-[#E5E7EB] pt-4 text-sm">
          <div className="flex justify-between text-[#64748B]">
            <span>Subtotal</span>
            <span>{formatMoney(Number(bill.subtotal), bill.currency)}</span>
          </div>
          {Number(bill.discount_total) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>
                -{formatMoney(Number(bill.discount_total), bill.currency)}
              </span>
            </div>
          )}
          {Number(bill.cgst_amount) > 0 && (
            <>
              <div className="flex justify-between text-[#64748B]">
                <span>CGST</span>
                <span>
                  {formatMoney(Number(bill.cgst_amount), bill.currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>SGST</span>
                <span>
                  {formatMoney(Number(bill.sgst_amount), bill.currency)}
                </span>
              </div>
            </>
          )}
          {Number(bill.igst_amount) > 0 && (
            <div className="flex justify-between text-[#64748B]">
              <span>IGST</span>
              <span>
                {formatMoney(Number(bill.igst_amount), bill.currency)}
              </span>
            </div>
          )}
          {Number(bill.service_charge) > 0 && (
            <div className="flex justify-between text-[#64748B]">
              <span>Service Charge</span>
              <span>
                {formatMoney(Number(bill.service_charge), bill.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold">
            <span>Grand Total</span>
            <span>{formatMoney(Number(bill.grand_total), bill.currency)}</span>
          </div>
          <div className="flex justify-between text-xs text-emerald-700 font-medium">
            <span>Paid</span>
            <span>{formatMoney(Number(bill.amount_paid), bill.currency)}</span>
          </div>
          <div className="flex justify-between text-xs font-bold text-[#E62E4D]">
            <span>Balance Due</span>
            <span>{formatMoney(Number(bill.amount_due), bill.currency)}</span>
          </div>
        </div>

        <PublicBillActions
          secureToken={secureToken}
          amountDue={Number(bill.amount_due)}
          currency={bill.currency}
          razorpayConfigured={isRazorpayConfigured()}
        />
      </div>
    </div>
  );
}
