import { notFound } from "next/navigation";
import { LiteBookingDetailView } from "@/components/lite/lite-detail-views";
import { getLiteBookingDetailForOwner } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteBookingDetailPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const ctx = await requireLiteDashboardContext();
  const { bookingId } = await params;
  const org = ctx.activeOrganisation!;
  const detail = await getLiteBookingDetailForOwner(org.id, bookingId);

  if (!detail) notFound();

  return (
    <LiteBookingDetailView
      booking={detail.booking}
      timeline={detail.timeline}
      businessSlug={org.slug}
    />
  );
}
