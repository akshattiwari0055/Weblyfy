import type { Metadata } from "next";
import { CheckoutView } from "@/components/ordering/checkout-view";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { getPublicMenuByQr } from "@/services/ordering-service";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review and submit your table order.",
};

export default async function PublicTableCheckoutPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const payload = await getPublicMenuByQr(token);

  if (!payload) {
    return <QrInvalidView />;
  }

  return <CheckoutView qrToken={token} payload={payload} />;
}
