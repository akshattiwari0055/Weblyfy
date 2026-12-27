"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CreditCard,
  Download,
  Percent,
  Receipt,
  RotateCcw,
  Settings2,
} from "lucide-react";
import type {
  InvoiceRecord,
  PaymentRecord,
  RefundRecord,
} from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface BillingOverviewViewProps {
  outletName: string;
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  refunds: RefundRecord[];
}

export function BillingOverviewView({
  outletName,
  invoices,
  payments,
  refunds,
}: BillingOverviewViewProps) {
  const currency = invoices[0]?.currency ?? "INR";
  const todayStr = new Date().toISOString().slice(0, 10);

  const metrics = React.useMemo(() => {
    const todaySales = invoices
      .filter((i) => i.issued_at.slice(0, 10) === todayStr)
      .reduce((s, i) => s + i.grand_total, 0);

    const completedPayments = payments.filter(
      (p) => p.payment_status === "completed"
    );
    const totalPayments = completedPayments.reduce((s, p) => s + p.amount, 0);
    const outstanding = invoices.reduce((s, i) => s + i.amount_due, 0);
    const refundTotal = refunds
      .filter((r) => r.refund_status === "completed")
      .reduce((s, r) => s + r.amount, 0);
    const aov =
      invoices.length > 0
        ? invoices.reduce((s, i) => s + i.grand_total, 0) / invoices.length
        : 0;

    const cash = completedPayments
      .filter((p) => p.payment_method === "cash")
      .reduce((s, p) => s + p.amount, 0);
    const upi = completedPayments
      .filter((p) => p.payment_method === "upi")
      .reduce((s, p) => s + p.amount, 0);
    const card = completedPayments
      .filter((p) => p.payment_method === "card")
      .reduce((s, p) => s + p.amount, 0);

    return {
      todaySales,
      totalPayments,
      outstanding,
      refundTotal,
      aov,
      cash,
      upi,
      card,
    };
  }, [invoices, payments, refunds, todayStr]);

  function exportInvoicesCsv() {
    const header =
      "Invoice,Date,Status,Subtotal,Discount,Tax,ServiceCharge,GrandTotal,Paid,Due\n";
    const body = invoices
      .map((i) =>
        [
          i.invoice_number,
          i.issued_at,
          i.invoice_status,
          i.subtotal,
          i.discount_total,
          i.tax_total,
          i.service_charge,
          i.grand_total,
          i.amount_paid,
          i.amount_due,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `weblyfy-billing-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Billing &amp; Payments
          </h1>
          <p className="text-sm text-muted-foreground">
            Financial summary, invoices, GST settings, and cash register for{" "}
            {outletName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={exportInvoicesCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/pos">
              Open POS Terminal
              <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Today's Sales", value: metrics.todaySales },
          { label: "Total Payments", value: metrics.totalPayments },
          { label: "Outstanding", value: metrics.outstanding },
          { label: "Refunds", value: metrics.refundTotal },
          { label: "Avg Order Value", value: metrics.aov },
          { label: "Cash Collection", value: metrics.cash },
          { label: "UPI Collection", value: metrics.upi },
          { label: "Card Collection", value: metrics.card },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className="mt-1 text-xl font-bold font-mono">
              {formatMoney(k.value, currency)}
            </p>
          </div>
        ))}
      </div>

      {/* Navigation Modules */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: "Invoices", href: "/dashboard/billing/invoices", icon: Receipt },
          { label: "Payments", href: "/dashboard/billing/payments", icon: CreditCard },
          { label: "Refunds", href: "/dashboard/billing/refunds", icon: RotateCcw },
          { label: "Discounts", href: "/dashboard/billing/discounts", icon: Percent },
          { label: "Cash Register", href: "/dashboard/billing/cash-register", icon: Banknote },
          { label: "GST Settings", href: "/dashboard/billing/settings", icon: Settings2 },
        ].map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-sm font-semibold hover:border-[#E62E4D]/50"
            >
              <Icon className="h-4 w-4 text-[#E62E4D]" />
              {mod.label}
            </Link>
          );
        })}
      </div>

      {/* Recent Invoices */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Recent Invoices
          </h2>
          <Link
            href="/dashboard/billing/invoices"
            className="text-xs font-medium text-[#E62E4D] hover:underline"
          >
            View All &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Invoice #</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Grand Total</th>
                <th className="py-2 pr-4">Paid</th>
                <th className="py-2">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.slice(0, 8).map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold">
                    <Link
                      href={`/dashboard/billing/invoices/${inv.id}`}
                      className="hover:text-[#E62E4D]"
                    >
                      {inv.invoice_number}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {inv.invoice_status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-4 font-mono">
                    {formatMoney(inv.grand_total, inv.currency)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-emerald-600">
                    {formatMoney(inv.amount_paid, inv.currency)}
                  </td>
                  <td className="py-2.5 font-mono text-[#E62E4D]">
                    {formatMoney(inv.amount_due, inv.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
