"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, EyeOff, Link2, Star } from "lucide-react";
import { toast } from "sonner";
import type { CustomerFeedbackRecord } from "@/constants/engagement";
import {
  createFeedbackInviteAction,
  moderateFeedbackAction,
} from "@/services/engagement-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function FeedbackOverviewView({
  outletId,
  feedback,
}: {
  outletId: string;
  feedback: CustomerFeedbackRecord[];
}) {
  const router = useRouter();
  const [creating, setCreating] = React.useState(false);

  const submitted = feedback.filter((f) => f.rating !== null);
  const avgRating =
    submitted.length > 0
      ? (
          submitted.reduce((s, f) => s + (f.rating ?? 0), 0) / submitted.length
        ).toFixed(1)
      : "-";

  async function handleGenerateLink() {
    setCreating(true);
    const res = await createFeedbackInviteAction(outletId);
    setCreating(false);
    if (res.error || !res.token) {
      toast.error(res.error ?? "Failed to create feedback link.");
      return;
    }
    const url = `${window.location.origin}/feedback/${res.token}`;
    void navigator.clipboard.writeText(url);
    toast.success("Feedback link created & copied to clipboard!");
    router.refresh();
  }

  async function handleModerate(
    id: string,
    status: "published" | "hidden"
  ) {
    const res = await moderateFeedbackAction(id, status);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Review marked ${status}.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Customer Feedback &amp; Reviews
          </h1>
          <p className="text-sm text-muted-foreground">
            Collect post-dining ratings, moderate reviews, and track service
            trends.
          </p>
        </div>

        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/feedback/settings">Settings</Link>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={creating}
            onClick={() => void handleGenerateLink()}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link2 className="mr-1.5 h-3.5 w-3.5" />
            Generate Feedback Link
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Average Rating</p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold font-mono">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            {avgRating}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Submissions</p>
          <p className="mt-1 text-2xl font-bold font-mono">{submitted.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Published Reviews</p>
          <p className="mt-1 text-2xl font-bold font-mono">
            {feedback.filter((f) => f.moderation_status === "published").length}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {submitted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">
            No submitted reviews yet. Generate a feedback link to collect guest
            ratings.
          </div>
        ) : (
          submitted.map((f) => (
            <div
              key={f.id}
              className="rounded-xl border border-border bg-surface p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/feedback/${f.id}`}
                    className="font-semibold hover:text-[#E62E4D]"
                  >
                    {f.customer_name}
                  </Link>
                  <Badge variant="outline">{f.outlet_name}</Badge>
                  <Badge className="bg-amber-50 text-amber-700 border border-amber-200 font-mono">
                    {f.rating}/5 ★
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="capitalize text-xs">
                    {f.moderation_status}
                  </Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleModerate(f.id, "published")}
                    className="h-7 text-xs text-emerald-600"
                  >
                    <Check className="mr-1 h-3 w-3" />
                    Publish
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleModerate(f.id, "hidden")}
                    className="h-7 text-xs text-muted-foreground"
                  >
                    <EyeOff className="mr-1 h-3 w-3" />
                    Hide
                  </Button>
                </div>
              </div>

              {f.written_review && (
                <p className="text-sm text-foreground">{f.written_review}</p>
              )}
              {f.private_comment && (
                <p className="rounded-lg bg-muted/40 p-2 text-xs text-muted-foreground">
                  Private note: {f.private_comment}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
