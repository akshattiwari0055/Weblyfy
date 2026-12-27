import { notFound, redirect } from "next/navigation";
import { LiteBookingCheckout } from "@/components/lite/lite-booking-flow";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export default async function LiteBookCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ service?: string; date?: string; slot?: string }>;
}) {
  const { businessSlug } = await params;
  const { service, date, slot } = await searchParams;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  if (business.redirect_slug) {
    redirect(`/b/${business.redirect_slug}/book/checkout`);
  }
  if (business.interaction_mode !== "booking" && business.interaction_mode !== "both") {
    redirect(`/b/${business.slug}`);
  }

  return (
    <LiteBookingCheckout
      business={business}
      serviceId={service ?? ""}
      bookingDate={date ?? ""}
      slotStartTime={slot ?? ""}
    />
  );
}
