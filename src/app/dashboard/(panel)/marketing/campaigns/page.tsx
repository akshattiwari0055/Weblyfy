import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Campaigns",
};

export default async function DashboardMarketingCampaignsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;
  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/marketing">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Marketing
            </Link>
          </Button>
          <h1 className="text-xl font-bold">
            Campaigns ({data.campaigns.length})
          </h1>
        </div>
        <Button asChild size="sm" className="bg-[#E62E4D] text-white">
          <Link href="/dashboard/marketing/campaigns/new">
            <Plus className="mr-1.5 h-4 w-4" />
            New Campaign
          </Link>
        </Button>
      </div>

      <div className="space-y-3">
        {data.campaigns.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between rounded-xl border border-border bg-surface p-4"
          >
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {c.channel} • {c.campaign_type}
              </p>
            </div>
            <Badge variant="outline" className="capitalize">
              {c.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
