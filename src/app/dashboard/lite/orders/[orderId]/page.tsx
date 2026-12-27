import { notFound } from "next/navigation";
import { LiteOrderDetailView } from "@/components/lite/lite-detail-views";
import { getLiteOrderDetailForOwner } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const ctx = await requireLiteDashboardContext();
  const { orderId } = await params;
  const org = ctx.activeOrganisation!;
  const detail = await getLiteOrderDetailForOwner(org.id, orderId);

  if (!detail) notFound();

  return (
    <LiteOrderDetailView
      order={detail.order}
      timeline={detail.timeline}
      businessName={org.name}
    />
  );
}
