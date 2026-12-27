import type { Metadata } from "next";
import { OrderTrackingView } from "@/components/ordering/order-tracking-view";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { getPublicOrderByToken } from "@/services/ordering-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Status",
  description: "Track your live restaurant order status.",
};

export default async function PublicOrderTrackingPage({
  params,
}: {
  params: Promise<{ orderToken: string }>;
}) {
  const { orderToken } = await params;
  const order = await getPublicOrderByToken(orderToken);

  if (!order) {
    return (
      <QrInvalidView
        title="Order Not Found"
        message="We could not locate an order for this tracking link. Please check with your server."
      />
    );
  }

  return <OrderTrackingView initialOrder={order} />;
}
