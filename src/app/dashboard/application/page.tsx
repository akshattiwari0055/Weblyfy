import { Suspense } from "react";
import type { Metadata } from "next";
import { ApplicantStatusView } from "@/components/onboarding/applicant-status-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthContext } from "@/lib/auth/session";
import {
  getApplicantLatestApplication,
  getUserNotifications,
} from "@/services/onboarding-service";

export const metadata: Metadata = {
  title: "Application Status",
  description: "Track your Weblyfy restaurant onboarding application.",
};

async function ApplicationDashboardLoader() {
  const ctx = await requireAuthContext();
  const [data, notifications] = await Promise.all([
    getApplicantLatestApplication(),
    getUserNotifications(),
  ]);

  return (
    <ApplicantStatusView
      userId={ctx.userId}
      userEmail={ctx.email}
      data={data}
      notifications={notifications}
    />
  );
}

export default function ApplicantDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6 p-8">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <ApplicationDashboardLoader />
    </Suspense>
  );
}
