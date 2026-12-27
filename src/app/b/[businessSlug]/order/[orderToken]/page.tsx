import { notFound } from "next/navigation";
import { LiteOrderTracker } from "@/components/lite/lite-order-tracker";
import { getLiteOrderByToken } from "@/services/lite-ordering-service";

export const dynamic = "force-dynamic";

export default async function LiteOrderTrackingPage({
  params,
}: {
  params: Promise<{ businessSlug: string; orderToken: string }>;
}) {
  const { orderToken } = await params;
  const order = await getLiteOrderByToken(orderToken);

  if (!order) notFound();

  return <LiteOrderTracker initialOrder={order} />;
}
