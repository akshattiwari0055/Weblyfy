import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Feedback Settings",
};

export default async function DashboardFeedbackSettingsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;
  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/feedback">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Feedback
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Feedback Configuration</h1>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-3 text-sm">
        <p>
          <strong>Anonymous Submissions:</strong>{" "}
          {data.feedbackSettings?.allow_anonymous ?? true
            ? "Allowed"
            : "Disabled"}
        </p>
        <p>
          <strong>Auto-Publish Minimum Rating:</strong>{" "}
          {data.feedbackSettings?.auto_publish_min_rating ?? 4} stars
        </p>
      </div>
    </div>
  );
}
