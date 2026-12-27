import type { Metadata } from "next";
import { NewCampaignForm } from "@/components/engagement/new-campaign-form";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "New Campaign",
};

export default async function DashboardNewCampaignPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;
  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  return <NewCampaignForm segments={data.segments} />;
}
