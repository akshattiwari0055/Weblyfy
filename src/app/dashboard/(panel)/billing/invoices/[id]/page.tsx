import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoicePrintableView } from "@/components/billing/invoice-printable-view";
import {
  getInvoiceDetailById,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Invoice Details",
};

export default async function BillingInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { outlet } = await requirePosOutletContext();
  const detail = await getInvoiceDetailById(id);

  if (!detail || !outlet || detail.invoice.outlet_id !== outlet.id) {
    notFound();
  }

  return (
    <InvoicePrintableView
      invoice={detail.invoice}
      payments={detail.payments}
    />
  );
}
