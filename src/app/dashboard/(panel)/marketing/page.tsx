import type { Metadata } from "next";
import { MarketingOverviewView } from "@/components/engagement/marketing-overview-view";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Marketing & Automations",
};

export default async function DashboardMarketingPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  const whatsappTokenPresent = Boolean(process.env.WHATSAPP_ACCESS_TOKEN);

  return (
    <MarketingOverviewView
      campaigns={data.campaigns}
      automations={data.automations}
      whatsappConfig={data.whatsappConfig}
      whatsappTokenPresent={whatsappTokenPresent}
    />
  );
}
