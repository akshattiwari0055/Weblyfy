import { LITE_BUSINESS_TYPES } from "@/constants/lite";
import { LiteOwnerHome } from "@/components/lite/lite-owner-home";
import { getLiteDashboardOpsData } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function LiteDashboardHomePage() {
  const ctx = await requireLiteDashboardContext();
  const org = ctx.activeOrganisation!;
  const ops = await getLiteDashboardOpsData(
    org.id,
    ctx.userId,
    ctx.activeOutlet?.id
  );

  const ownerFirstName = (
    ctx.profile?.full_name ||
    ctx.email.split("@")[0] ||
    "Owner"
  ).split(" ")[0];

  const typeLabel =
    LITE_BUSINESS_TYPES.find((t) => t.value === org.business_type)?.label ??
    "Local Business";

  const paymentConfigured = Boolean(
    ops.settings?.pay_at_shop_enabled ||
      ops.settings?.cod_enabled ||
      ops.settings?.online_payment_enabled
  );
  const isPublished = ops.settings?.is_published !== false;

  const checklist = [
    {
      label: "Add business logo",
      done: Boolean(org.logo_url),
      href: "/dashboard/business-page/appearance",
    },
    {
      label: "Add business description",
      done: Boolean(org.description && org.description.trim().length > 5),
      href: "/dashboard/lite/settings",
    },
    {
      label: "Add products or services",
      done: ops.productCount > 0,
      href: "/dashboard/business-page/catalogue",
    },
    {
      label: "Set business hours",
      done: ops.hours.length > 0,
      href: "/dashboard/lite/settings",
    },
    {
      label: "Configure payment methods",
      done: paymentConfigured,
      href: "/dashboard/lite/settings",
    },
    {
      label: "Publish business page",
      done: isPublished,
      href: "/dashboard/business-page/appearance",
    },
    {
      label: "Generate QR code",
      done: ops.qrCount > 0,
      href: "/dashboard/business-page/qr",
    },
  ];

  return (
    <LiteOwnerHome
      organisation={{
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo_url: org.logo_url ?? null,
        business_type: org.business_type ?? "other",
        interaction_mode: org.interaction_mode ?? "ordering",
      }}
      greeting={getTimeGreeting()}
      ownerFirstName={ownerFirstName}
      typeLabel={typeLabel}
      todayIso={ops.todayIso}
      todayStart={ops.todayStart}
      settings={ops.settings}
      hours={ops.hours}
      initialOrders={ops.orders}
      initialBookings={ops.bookings}
      unreadNotifications={ops.unreadNotifications}
      checklist={checklist}
      checklistDismissed={Boolean(ops.settings?.setup_checklist_dismissed)}
    />
  );
}
