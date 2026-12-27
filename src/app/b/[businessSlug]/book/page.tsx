import { notFound, redirect } from "next/navigation";
import { LiteBookingSelector } from "@/components/lite/lite-booking-flow";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export default async function LiteBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const { businessSlug } = await params;
  const { service } = await searchParams;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  if (business.redirect_slug) {
    redirect(`/b/${business.redirect_slug}/book`);
  }
  if (business.interaction_mode !== "booking" && business.interaction_mode !== "both") {
    redirect(`/b/${business.slug}`);
  }

  return <LiteBookingSelector business={business} initialServiceId={service} />;
}
