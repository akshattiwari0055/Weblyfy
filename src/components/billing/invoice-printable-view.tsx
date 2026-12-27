"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Printer } from "lucide-react";
import { toast } from "sonner";
import type { InvoiceRecord, PaymentRecord } from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function InvoicePrintableView({
  invoice,
  payments,
}: {
  invoice: InvoiceRecord;
  payments: PaymentRecord[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/billing/invoices">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            All Invoices
          </Link>
        </Button>

        <div className="flex gap-2">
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
            Copy Customer Link
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => window.print()}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Printable Invoice Sheet */}
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-white p-8 text-[#111827] shadow-xs space-y-6 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-5">
          <div>
            <h1 className="text-xl font-bold">
              {invoice.outlet_snapshot.legal_name ||
                invoice.outlet_snapshot.organisation_name}
            </h1>
            <p className="text-sm font-medium text-[#475569]">
              {invoice.outlet_snapshot.outlet_name}
            </p>
            {invoice.outlet_snapshot.address && (
              <p className="text-xs text-[#64748B]">
                {invoice.outlet_snapshot.address}
              </p>
            )}
            {invoice.outlet_snapshot.gstin && (
              <p className="mt-1 font-mono text-xs font-semibold">
                GSTIN: {invoice.outlet_snapshot.gstin}
              </p>
            )}
          </div>

          <div className="text-right">
            <p className="font-mono text-lg font-bold">
              {invoice.invoice_number}
            </p>
            <p className="text-xs text-[#64748B]">
              {new Date(invoice.issued_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
            <Badge variant="outline" className="mt-1 capitalize">
              {invoice.invoice_status.replace("_", " ")}
            </Badge>
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] text-xs uppercase text-[#64748B]">
            <tr>
              <th className="py-2">Item</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Rate</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {(invoice.items ?? []).map((it) => (
              <tr key={it.id}>
                <td className="py-2.5">
                  <p className="font-medium">{it.item_snapshot.name}</p>
                  {it.item_snapshot.variant && (
                    <p className="text-xs text-[#64748B]">
                      {it.item_snapshot.variant}
                    </p>
                  )}
                </td>
                <td className="py-2.5 text-right font-mono">{it.quantity}</td>
                <td className="py-2.5 text-right font-mono">
                  {formatMoney(Number(it.unit_price), invoice.currency)}
                </td>
                <td className="py-2.5 text-right font-mono font-semibold">
                  {formatMoney(Number(it.total_amount), invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto max-w-xs space-y-1.5 border-t border-[#E5E7EB] pt-4 text-sm">
          <div className="flex justify-between text-[#64748B]">
            <span>Subtotal</span>
            <span>{formatMoney(invoice.subtotal, invoice.currency)}</span>
          </div>
          {invoice.discount_total > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>
                -{formatMoney(invoice.discount_total, invoice.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#64748B]">
            <span>Taxable Value</span>
            <span>{formatMoney(invoice.taxable_total, invoice.currency)}</span>
          </div>
          {invoice.cgst_amount > 0 && (
            <>
              <div className="flex justify-between text-[#64748B]">
                <span>CGST</span>
                <span>{formatMoney(invoice.cgst_amount, invoice.currency)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>SGST</span>
                <span>{formatMoney(invoice.sgst_amount, invoice.currency)}</span>
              </div>
            </>
          )}
          {invoice.igst_amount > 0 && (
            <div className="flex justify-between text-[#64748B]">
              <span>IGST</span>
              <span>{formatMoney(invoice.igst_amount, invoice.currency)}</span>
            </div>
          )}
          {invoice.service_charge > 0 && (
            <div className="flex justify-between text-[#64748B]">
              <span>Service Charge</span>
              <span>
                {formatMoney(invoice.service_charge, invoice.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold">
            <span>Grand Total</span>
            <span>{formatMoney(invoice.grand_total, invoice.currency)}</span>
          </div>
          <div className="flex justify-between text-xs text-[#64748B]">
            <span>Paid</span>
            <span>{formatMoney(invoice.amount_paid, invoice.currency)}</span>
          </div>
          <div className="flex justify-between text-xs font-semibold text-[#E62E4D]">
            <span>Balance Due</span>
            <span>{formatMoney(invoice.amount_due, invoice.currency)}</span>
          </div>
        </div>

        {payments.length > 0 && (
          <div className="border-t border-[#E5E7EB] pt-4 text-xs text-[#64748B]">
            <p className="font-semibold text-[#111827]">Payments</p>
            {payments.map((p) => (
              <p key={p.id}>
                {p.payment_method.toUpperCase()} —{" "}
                {formatMoney(p.amount, p.currency)} ({p.payment_status})
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
