import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Feedback Details",
};

export default async function DashboardFeedbackDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) notFound();

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  const item = data.feedback.find((f) => f.id === id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link href="/dashboard/feedback">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Feedback
        </Link>
      </Button>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">{item.customer_name}</h1>
            <p className="text-xs text-muted-foreground">{item.outlet_name}</p>
          </div>
          <Badge className="capitalize">{item.moderation_status}</Badge>
        </div>

        <p className="text-2xl font-bold font-mono">{item.rating ?? "-"}/5 ★</p>
        {item.written_review && <p className="text-sm">{item.written_review}</p>}
        {item.private_comment && (
          <div className="rounded-xl bg-muted/40 p-3 text-xs">
            <strong>Private Comment:</strong> {item.private_comment}
          </div>
        )}
      </div>
    </div>
  );
}
