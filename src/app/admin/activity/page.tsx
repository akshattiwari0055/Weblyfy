import type { Metadata } from "next";
import { ActivityLogsTable } from "@/components/admin/activity-logs-table";
import { PageHeader } from "@/components/ui/page-header";
import { getAdminActivityLogs } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Activity Logs",
};

export default async function AdminActivityPage() {
  const logs = await getAdminActivityLogs();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Platform Activity Logs"
        description="Immutable server-side audit trail of administrative and onboarding events."
      />

      <ActivityLogsTable logs={logs} />
    </div>
  );
}
