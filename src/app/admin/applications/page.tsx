import type { Metadata } from "next";
import { ApplicationsBoard } from "@/components/admin/applications-board";
import { PageHeader } from "@/components/ui/page-header";
import { getAdminApplications } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Applications",
};

export default async function AdminApplicationsPage() {
  const applications = await getAdminApplications();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Restaurant Applications"
        description="Review, verify, and approve or reject incoming hospitality onboarding requests."
      />

      <ApplicationsBoard applications={applications} />
    </div>
  );
}
