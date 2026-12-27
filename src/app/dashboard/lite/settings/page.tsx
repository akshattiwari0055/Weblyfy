import { LiteSettingsCenter } from "@/components/lite/lite-settings-center";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { getOwnerLiteBookings } from "@/services/lite-ordering-service";
import { getLiteHolidayExceptions } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";
import { isRazorpayConfigured } from "@/services/razorpay-service";

export const dynamic = "force-dynamic";

export default async function LiteSettingsPage() {
  const ctx = await requireLiteDashboardContext();
  const org = ctx.activeOrganisation!;

  const [pageData, bookingData, exceptions] = await Promise.all([
    getOwnerBusinessPageData(org.id),
    getOwnerLiteBookings(org.id),
    getLiteHolidayExceptions(org.id),
  ]);

  return (
    <LiteSettingsCenter
      organisation={{
        id: org.id,
        name: org.name,
        slug: org.slug,
        description: org.description ?? null,
        phone: org.phone ?? null,
        email: org.email ?? null,
        full_address: org.full_address ?? null,
        city: org.city ?? null,
        postal_code: org.postal_code ?? null,
        website: org.website ?? null,
        business_type: org.business_type ?? "other",
        interaction_mode: org.interaction_mode ?? "ordering",
      }}
      settings={pageData.settings}
      branding={pageData.branding}
      rules={bookingData.rules}
      exceptions={exceptions}
      profile={ctx.profile}
      email={ctx.email}
      onlineGatewayConfigured={isRazorpayConfigured()}
    />
  );
}
