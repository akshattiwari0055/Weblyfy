import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/analytics-view";
import { PageHeader } from "@/components/ui/page-header";
import { getAdminOverviewData } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Analytics",
};

export default async function AdminAnalyticsPage() {
  const overview = await getAdminOverviewData();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Platform Analytics"
        description="Growth velocity, order volume, and revenue trends across Weblyfy."
      />

      <AnalyticsView
        liveCounts={{
          restaurants: overview?.liveStats.totalRestaurants ?? 0,
          outlets: overview?.liveStats.totalOutlets ?? 0,
          users: overview?.liveStats.totalUsers ?? 0,
        }}
      />
    </div>
  );
}
