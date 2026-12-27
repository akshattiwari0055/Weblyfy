import { notFound, redirect } from "next/navigation";
import { LiteCartView } from "@/components/lite/lite-cart-view";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export default async function LiteCartPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  if (business.redirect_slug) {
    redirect(`/b/${business.redirect_slug}/cart`);
  }

  return <LiteCartView business={business} />;
}
