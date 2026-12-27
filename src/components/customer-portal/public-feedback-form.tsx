"use client";

import * as React from "react";
import { CheckCircle2, Star } from "lucide-react";
import { toast } from "sonner";
import { submitPublicFeedbackAction } from "@/services/engagement-actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function PublicFeedbackForm({
  token,
  outletName,
  organisationName,
  allowAnonymous,
  alreadySubmitted,
}: {
  token: string;
  outletName: string;
  organisationName: string;
  allowAnonymous: boolean;
  alreadySubmitted: boolean;
}) {
  const [rating, setRating] = React.useState(5);
  const [foodRating, setFoodRating] = React.useState(5);
  const [serviceRating, setServiceRating] = React.useState(5);
  const [writtenReview, setWrittenReview] = React.useState("");
  const [privateComment, setPrivateComment] = React.useState("");
  const [isAnonymous, setIsAnonymous] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(alreadySubmitted);
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await submitPublicFeedbackAction({
      token,
      rating,
      foodRating,
      serviceRating,
      writtenReview,
      privateComment,
      isAnonymous,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setSubmitted(true);
    toast.success("Thank you for your feedback!");
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="text-xl font-bold text-[#111827]">
          Thank You for Sharing!
        </h1>
        <p className="text-sm text-[#64748B]">
          Your feedback for {outletName} has been recorded.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-5 text-[#111827]"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#E62E4D]">
          {organisationName}
        </p>
        <h1 className="text-xl font-bold">How was your visit at {outletName}?</h1>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold">Overall Rating</Label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              className="p-1"
            >
              <Star
                className={`h-7 w-7 ${
                  n <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-[#CBD5E1]"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="space-y-1">
          <Label className="text-xs">Food Quality (1–5)</Label>
          <select
            value={foodRating}
            onChange={(e) => setFoodRating(Number(e.target.value))}
            className="h-9 w-full rounded-md border border-[#E5E7EB] px-2"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Stars
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Service Quality (1–5)</Label>
          <select
            value={serviceRating}
            onChange={(e) => setServiceRating(Number(e.target.value))}
            className="h-9 w-full rounded-md border border-[#E5E7EB] px-2"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Stars
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Public Review (optional)</Label>
        <textarea
          value={writtenReview}
          onChange={(e) => setWrittenReview(e.target.value)}
          rows={3}
          placeholder="Tell us what you loved..."
          className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Private Note to Manager (optional)</Label>
        <textarea
          value={privateComment}
          onChange={(e) => setPrivateComment(e.target.value)}
          rows={2}
          placeholder="Any private suggestion for our team..."
          className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
        />
      </div>

      {allowAnonymous && (
        <label className="flex items-center gap-2 text-xs text-[#64748B]">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
          />
          <span>Submit anonymously</span>
        </label>
      )}

      <Button
        type="submit"
        disabled={busy}
        className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
      >
        Submit Feedback
      </Button>
    </form>
  );
}
