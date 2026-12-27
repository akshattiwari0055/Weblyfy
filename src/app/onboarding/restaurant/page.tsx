import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RestaurantWizard } from "@/components/onboarding/restaurant-wizard";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthContext } from "@/lib/auth/session";
import { getApplicantLatestApplication } from "@/services/onboarding-service";

export const metadata: Metadata = {
  title: "Restaurant Onboarding",
  description: "Complete your 6-step restaurant onboarding application.",
};

async function OnboardingWizardLoader() {
  const ctx = await requireAuthContext();
  const existing = await getApplicantLatestApplication();

  if (existing && existing.application.status !== "draft") {
    redirect("/dashboard/application");
  }

  return (
    <RestaurantWizard
      userId={ctx.userId}
      userEmail={ctx.email}
      userFullName={ctx.profile?.full_name ?? ""}
      initialApplication={existing?.application ?? null}
      initialOutlets={existing?.outlets ?? []}
      initialDocuments={existing?.documents ?? []}
    />
  );
}

export default function RestaurantOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 p-8">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <OnboardingWizardLoader />
    </Suspense>
  );
}
