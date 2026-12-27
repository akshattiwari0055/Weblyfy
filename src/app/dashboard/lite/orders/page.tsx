import { LiteOrdersInbox } from "@/components/lite/lite-owner-inboxes";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { getOwnerLiteOrders } from "@/services/lite-ordering-service";
import { requireLiteDashboardContext } from "@/services/lite-service";
import { isRazorpayConfigured } from "@/services/razorpay-service";

export const dynamic = "force-dynamic";

export default async function LiteOrdersPage() {
  const ctx = await requireLiteDashboardContext();
  const orgId = ctx.activeOrganisation!.id;
  const [orders, pageData] = await Promise.all([
    getOwnerLiteOrders(orgId),
    getOwnerBusinessPageData(orgId),
  ]);

  return (
    <LiteOrdersInbox
      orders={orders}
      settings={pageData.settings}
      onlineGatewayConfigured={isRazorpayConfigured()}
    />
  );
}
