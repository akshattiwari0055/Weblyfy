import { notFound, redirect } from "next/navigation";
import { LiteCheckoutView } from "@/components/lite/lite-checkout-view";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";
import { isRazorpayConfigured } from "@/services/razorpay-service";

export const dynamic = "force-dynamic";

export default async function LiteCheckoutPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  if (business.redirect_slug) {
    redirect(`/b/${business.redirect_slug}/checkout`);
  }

  return (
    <LiteCheckoutView
      business={business}
      onlineGatewayConfigured={isRazorpayConfigured()}
    />
  );
}
