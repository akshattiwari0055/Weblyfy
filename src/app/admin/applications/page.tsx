import type { Metadata } from "next";
import { OnboardingApplicationsTable } from "@/components/admin/onboarding-applications-table";
import { getAdminOnboardingApplications } from "@/services/onboarding-service";

export const metadata: Metadata = {
  title: "Applications",
};

export default async function AdminApplicationsPage() {
  const applications = await getAdminOnboardingApplications();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Restaurant Applications
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review submitted restaurant &amp; hotel onboarding applications,
          inspect private verification documents, and approve workspaces.
        </p>
      </div>

      <OnboardingApplicationsTable applications={applications} />
    </div>
  );
}
