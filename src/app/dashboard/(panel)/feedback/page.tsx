import type { Metadata } from "next";
import { FeedbackOverviewView } from "@/components/engagement/feedback-overview-view";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer Feedback",
};

export default async function DashboardFeedbackPage() {
  const { ctx } = await requireEngagementManagerContext();
  const outlet = ctx.activeOutlet ?? ctx.outlets[0];
  if (!ctx.activeOrganisation || !outlet) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  return (
    <FeedbackOverviewView outletId={outlet.id} feedback={data.feedback} />
  );
}
