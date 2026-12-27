"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Mail,
  Printer,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import {
  PAYMENT_METHOD_OPTIONS,
  type DiscountRuleRecord,
  type InvoiceRecord,
  type PaymentMethod,
  type PaymentRecord,
} from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import {
  initiateRazorpayPaymentAction,
  issueOrderInvoiceAction,
  recordInvoicePaymentAction,
  sendInvoiceBillEmailAction,
} from "@/services/billing-actions";
import type { RestaurantOutlet } from "@/types/database";
import { PosShell } from "@/components/pos/pos-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PosCheckoutViewProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  order: {
    id: string;
    order_number: string;
    order_type: string;
    status: string;
    subtotal: number;
    tax_amount: number;
    service_charge_amount: number;
    total_amount: number;
    currency: string;
    table_number: string | null;
  };
  invoice: InvoiceRecord | null;
  payments: PaymentRecord[];
  discounts: DiscountRuleRecord[];
}

export function PosCheckoutView({
  outlet,
  outlets,
  staffName,
  isManager,
  order,
  invoice,
  payments,
  discounts,
}: PosCheckoutViewProps) {
  const router = useRouter();
  const [discountId, setDiscountId] = React.useState("");
  const [couponCode, setCouponCode] = React.useState("");
  const [issuing, setIssuing] = React.useState(false);

  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("cash");
  const [payAmount, setPayAmount] = React.useState(
    invoice ? String(invoice.amount_due) : String(order.total_amount)
  );
  const [splitLabel, setSplitLabel] = React.useState("");
  const [paying, setPaying] = React.useState(false);
  const urlEmail = React.useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("email") ?? "",
    () => ""
  );
  const [customerEmailInput, setCustomerEmailInput] = React.useState<string | null>(null);
  const customerEmail = customerEmailInput ?? urlEmail;
  const setCustomerEmail = (val: string) => setCustomerEmailInput(val);
  const [sendingEmail, setSendingEmail] = React.useState(false);
  const [gmailLink, setGmailLink] = React.useState<string | null>(null);

  async function handleSendBillEmail() {
    if (!invoice || sendingEmail) return;
    setSendingEmail(true);
    const res = await sendInvoiceBillEmailAction({
      invoiceId: invoice.id,
      recipientEmail: customerEmail,
    });
    setSendingEmail(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.emailSent) {
      setGmailLink(null);
      toast.success(`Bill & payment link automatically sent to ${customerEmail}`);
    } else {
      if (res.gmailComposeUrl) setGmailLink(res.gmailComposeUrl);
      toast.error(
        res.emailError
          ? `Auto-send blocked: ${res.emailError}`
          : "Could not auto-send email. Use Open in Gmail as fallback."
      );
    }
  }

  async function handleIssueInvoice() {
    setIssuing(true);
    const res = await issueOrderInvoiceAction({
      orderId: order.id,
      discountRuleId: discountId || null,
      couponCode: couponCode.trim() || undefined,
    });
    setIssuing(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Invoice ${res.invoiceNumber} issued.`);
    router.refresh();
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice || paying) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    if (paymentMethod === "gateway") {
      setPaying(true);
      const gw = await initiateRazorpayPaymentAction(invoice.id, amt);
      setPaying(false);
      if (!gw.configured || gw.error) {
        toast.info(gw.error ?? "Razorpay test/live keys are not configured.");
        return;
      }
      toast.success(`Razorpay order ${gw.razorpayOrderId} initiated.`);
      return;
    }

    setPaying(true);
    const res = await recordInvoicePaymentAction({
      invoiceId: invoice.id,
      paymentMethod,
      amount: amt,
      idempotencyKey: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      splitLabel: splitLabel.trim() || undefined,
    });
    setPaying(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      res.invoiceStatus === "paid"
        ? "Invoice fully settled!"
        : `Recorded partial payment. Remaining: ${formatMoney(res.amountDue ?? 0, invoice.currency)}`
    );
    setSplitLabel("");
    router.refresh();
  }

  return (
    <PosShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="mx-auto max-w-5xl grid gap-6 lg:grid-cols-12">
        {/* Left: Invoice / Order Summary */}
        <section className="rounded-2xl border border-border bg-surface p-6 space-y-5 lg:col-span-7">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold">
                {invoice ? `Invoice ${invoice.invoice_number}` : `Order #${order.order_number}`}
              </h1>
              <p className="text-xs text-muted-foreground">
                {order.order_type.replace("_", " ")}
                {order.table_number ? ` • Table ${order.table_number}` : ""}
              </p>
            </div>
            <Badge
              variant="outline"
              className="capitalize font-semibold"
            >
              {invoice ? invoice.invoice_status.replace("_", " ") : order.status}
            </Badge>
          </div>

          {!invoice ? (
            <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
              <p className="text-sm font-semibold">
                Generate Official GST Invoice
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Discount Rule (optional)</Label>
                  <select
                    value={discountId}
                    onChange={(e) => setDiscountId(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                  >
                    <option value="">No discount</option>
                    {discounts
                      .filter((d) => d.status === "active")
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.discount_value}
                          {d.discount_type === "percentage" ? "%" : ""})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Coupon Code (optional)</Label>
                  <Input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="E.g. WELCOME10"
                  />
                </div>
              </div>
              <Button
                type="button"
                disabled={issuing}
                onClick={() => void handleIssueInvoice()}
                className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                <Receipt className="mr-1.5 h-4 w-4" />
                Issue Invoice
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5 text-sm border-t border-border pt-3">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatMoney(invoice.subtotal, invoice.currency)}</span>
                </div>
                {invoice.discount_total > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>
                      -{formatMoney(invoice.discount_total, invoice.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Taxable Value</span>
                  <span>
                    {formatMoney(invoice.taxable_total, invoice.currency)}
                  </span>
                </div>
                {invoice.cgst_amount > 0 && (
                  <>
                    <div className="flex justify-between text-muted-foreground">
                      <span>CGST</span>
                      <span>
                        {formatMoney(invoice.cgst_amount, invoice.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>SGST</span>
                      <span>
                        {formatMoney(invoice.sgst_amount, invoice.currency)}
                      </span>
                    </div>
                  </>
                )}
                {invoice.igst_amount > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>IGST</span>
                    <span>
                      {formatMoney(invoice.igst_amount, invoice.currency)}
                    </span>
                  </div>
                )}
                {invoice.service_charge > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Service Charge</span>
                    <span>
                      {formatMoney(invoice.service_charge, invoice.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                  <span>Grand Total</span>
                  <span>
                    {formatMoney(invoice.grand_total, invoice.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Amount Paid</span>
                  <span>
                    {formatMoney(invoice.amount_paid, invoice.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#E62E4D] font-bold">
                  <span>Balance Due</span>
                  <span>
                    {formatMoney(invoice.amount_due, invoice.currency)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/dashboard/billing/invoices/${invoice.id}`}>
                    <Printer className="mr-1.5 h-3.5 w-3.5" />
                    Print / PDF Invoice
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const url = `${window.location.origin}/bill/${invoice.public_token}`;
                    void navigator.clipboard.writeText(url);
                    toast.success("Customer bill link copied");
                  }}
                >
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Share Customer Bill Link
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
                <Label className="text-xs font-semibold">
                  Send Bill &amp; Payment Link to Customer Gmail
                </Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="customer@gmail.com"
                    className="h-9 flex-1 min-w-[200px] bg-white text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={sendingEmail || !customerEmail.trim()}
                    onClick={() => void handleSendBillEmail()}
                  >
                    <Mail className="mr-1.5 h-3.5 w-3.5" />
                    {sendingEmail ? "Sending..." : "Send Bill & Pay Link"}
                  </Button>
                  {gmailLink && (
                    <Button asChild type="button" size="sm" variant="outline">
                      <a href={gmailLink} target="_blank" rel="noopener noreferrer">
                        Open in Gmail
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right: Payment Collection & Split Bills */}
        <section className="rounded-2xl border border-border bg-surface p-6 space-y-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Collect Payment
            </h2>
          </div>

          {!invoice ? (
            <p className="text-xs text-muted-foreground">
              Issue the invoice first to collect full, partial, or split
              payments.
            </p>
          ) : invoice.amount_due <= 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-emerald-800 space-y-1">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="font-bold text-sm">Bill Settled in Full</p>
              <p className="text-xs">
                Table session closed and marked for cleaning.
              </p>
            </div>
          ) : (
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHOD_OPTIONS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setPaymentMethod(m.value)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                      paymentMethod === m.value
                        ? "border-[#E62E4D] bg-[#E62E4D]/10 text-[#E62E4D]"
                        : "border-border"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <Label className="text-xs">
                  Amount (max {formatMoney(invoice.amount_due, invoice.currency)})
                </Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={invoice.amount_due}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPayAmount((invoice.amount_due / 2).toFixed(2))
                    }
                  >
                    50% Split
                  </Button>
                </div>
              </div>

              <Input
                value={splitLabel}
                onChange={(e) => setSplitLabel(e.target.value)}
                placeholder="Split label (e.g. Guest 1, UPI ref)"
                className="text-xs"
              />

              <Button
                type="submit"
                disabled={paying}
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                Record Payment
              </Button>
            </form>
          )}

          {payments.length > 0 && (
            <div className="border-t border-border pt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                Payments Recorded
              </h3>
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs rounded-lg border border-border px-3 py-2"
                >
                  <div>
                    <span className="font-semibold uppercase">
                      {p.payment_method}
                    </span>
                    {p.split_label && (
                      <span className="ml-1.5 text-muted-foreground">
                        ({p.split_label})
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold">
                    {formatMoney(p.amount, p.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PosShell>
  );
}
