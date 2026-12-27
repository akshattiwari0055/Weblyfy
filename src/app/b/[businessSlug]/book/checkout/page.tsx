import { notFound, redirect } from "next/navigation";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export default async function LiteBookCheckoutPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getPublicBusinessPageBySlug(businessSlug);

  if (!business) notFound();
  redirect(`/b/${business.redirect_slug || business.slug}`);
}
