import type { Metadata } from "next";
import { ApplicationsBoard } from "@/components/admin/applications-board";
import { getAdminApplications } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Applications",
};

export default async function AdminApplicationsPage() {
  const applications = await getAdminApplications();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Restaurant Applications
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Review, verify, and approve or reject incoming hospitality
          onboarding requests.
        </p>
      </div>

      <ApplicationsBoard applications={applications} />
    </div>
  );
}
