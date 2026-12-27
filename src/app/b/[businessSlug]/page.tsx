import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { PublicBusinessStorefront } from "@/components/lite/public-business-storefront";
import { getPublicBusinessPageBySlug } from "@/services/business-page-service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}): Promise<Metadata> {
  const { businessSlug } = await params;
  const data = await getPublicBusinessPageBySlug(businessSlug);
  if (!data || data.redirect_slug) {
    return { title: "Business Not Found — Weblyfy" };
  }

  return {
    title: `${data.name} — Weblyfy`,
    description:
      data.description ??
      `Explore ${data.name}${data.city ? ` in ${data.city}` : ""} on Weblyfy.`,
    alternates: { canonical: `/b/${data.slug}` },
    openGraph: {
      title: data.name,
      description: data.description ?? `Visit ${data.name} on Weblyfy`,
      images: data.cover_image_url
        ? [data.cover_image_url]
        : data.logo_url
          ? [data.logo_url]
          : [],
    },
  };
}

export default async function PublicBusinessPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const data = await getPublicBusinessPageBySlug(businessSlug);

  if (!data) {
    return (
      <QrInvalidView
        title="Business Page Unavailable"
        message="This business page is unpublished, inactive, or does not exist."
      />
    );
  }

  if (data.redirect_slug) {
    redirect(`/b/${data.redirect_slug}`);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: data.name,
    description: data.description ?? undefined,
    telephone: data.phone ?? undefined,
    url: data.website ?? undefined,
    address: data.address
      ? {
          "@type": "PostalAddress",
          streetAddress: data.address,
          addressLocality: data.city ?? undefined,
          postalCode: data.postal_code ?? undefined,
        }
      : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicBusinessStorefront business={data} />
    </>
  );
}
