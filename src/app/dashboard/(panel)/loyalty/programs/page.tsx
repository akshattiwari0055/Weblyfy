import type { Metadata } from "next";
import { LoyaltyOverviewView } from "@/components/engagement/loyalty-overview-view";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Loyalty Programs",
};

export default async function DashboardLoyaltyProgramsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  return (
    <LoyaltyOverviewView
      program={data.program}
      tiers={data.tiers}
      rewards={data.rewards}
    />
  );
}
