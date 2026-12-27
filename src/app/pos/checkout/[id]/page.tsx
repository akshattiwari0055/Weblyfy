import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PosCheckoutView } from "@/components/pos/pos-checkout-view";
import type { DiscountRuleRecord, InvoiceRecord, PaymentRecord } from "@/constants/billing";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePosOutletContext } from "@/services/billing-service";

export const metadata: Metadata = {
  title: "POS Checkout",
};

export default async function PosCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ outlet?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } = await requirePosOutletContext(
    sp.outlet
  );
  if (!allowed || !outlet || !ctx.activeOrganisation) notFound();

  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const [orderRes, invRes, discRes] = await Promise.all([
    supabase
      .from("orders")
      .select("*, table:restaurant_tables(table_number)")
      .eq("id", id)
      .eq("outlet_id", outlet.id)
      .maybeSingle(),
    supabase.from("invoices").select("*").eq("order_id", id).maybeSingle(),
    supabase
      .from("discount_rules")
      .select("*")
      .eq("organisation_id", ctx.activeOrganisation.id),
  ]);

  if (!orderRes.data) notFound();

  let payments: PaymentRecord[] = [];
  if (invRes.data) {
    const payRes = await supabase
      .from("payments")
      .select("*")
      .eq("invoice_id", invRes.data.id)
      .order("created_at", { ascending: false });
    payments = ((payRes.data as PaymentRecord[] | null) ?? []).map((p) => ({
      ...p,
      amount: Number(p.amount),
    }));
  }

  const rawInv = invRes.data as InvoiceRecord | null;
  const invoice = rawInv
    ? {
        ...rawInv,
        subtotal: Number(rawInv.subtotal),
        discount_total: Number(rawInv.discount_total),
        taxable_total: Number(rawInv.taxable_total),
        cgst_amount: Number(rawInv.cgst_amount),
        sgst_amount: Number(rawInv.sgst_amount),
        igst_amount: Number(rawInv.igst_amount),
        tax_total: Number(rawInv.tax_total),
        service_charge: Number(rawInv.service_charge),
        grand_total: Number(rawInv.grand_total),
        amount_paid: Number(rawInv.amount_paid),
        amount_due: Number(rawInv.amount_due),
      }
    : null;

  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Cashier";

  return (
    <PosCheckoutView
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
      order={{
        id: orderRes.data.id,
        order_number: orderRes.data.order_number,
        order_type: orderRes.data.order_type ?? "dine_in",
        status: orderRes.data.status,
        subtotal: Number(orderRes.data.subtotal),
        tax_amount: Number(orderRes.data.tax_amount),
        service_charge_amount: Number(orderRes.data.service_charge_amount),
        total_amount: Number(orderRes.data.total_amount),
        currency: orderRes.data.currency,
        table_number: orderRes.data.table?.table_number ?? null,
      }}
      invoice={invoice}
      payments={payments}
      discounts={(discRes.data as DiscountRuleRecord[] | null) ?? []}
    />
  );
}
