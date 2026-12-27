import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/analytics-view";
import { getAdminOverviewData } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Analytics",
};

export default async function AdminAnalyticsPage() {
  const overview = await getAdminOverviewData();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Platform Analytics
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Growth velocity, order volume, and revenue trends across Weblyfy.
        </p>
      </div>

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
