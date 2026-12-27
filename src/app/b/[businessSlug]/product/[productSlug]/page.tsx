import { notFound, redirect } from "next/navigation";
import { LiteProductDetail } from "@/components/lite/lite-product-detail";
import { extractItemIdSuffix } from "@/lib/utils/lite-cart";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export default async function LiteProductPage({
  params,
}: {
  params: Promise<{ businessSlug: string; productSlug: string }>;
}) {
  const { businessSlug, productSlug } = await params;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  if (business.redirect_slug) {
    redirect(`/b/${business.redirect_slug}/product/${productSlug}`);
  }

  const suffix = extractItemIdSuffix(productSlug).toLowerCase();
  const item = business.items.find(
    (i) => i.id.toLowerCase() === suffix || i.id.toLowerCase().startsWith(suffix)
  );

  if (!item) notFound();

  return <LiteProductDetail business={business} item={item} />;
}
