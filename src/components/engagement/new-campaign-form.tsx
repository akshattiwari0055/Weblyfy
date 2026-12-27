"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { toast } from "sonner";
import type { CustomerSegmentRecord } from "@/constants/engagement";
import { createCampaignAction } from "@/services/engagement-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function NewCampaignForm({
  segments,
}: {
  segments: CustomerSegmentRecord[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [campaignType, setCampaignType] = React.useState("special_offer");
  const [channel, setChannel] = React.useState<"email" | "whatsapp" | "in_app">(
    "email"
  );
  const [segmentId, setSegmentId] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [content, setContent] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createCampaignAction({
      name,
      campaignType,
      channel,
      segmentId: segmentId || null,
      subject,
      content,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Campaign saved as draft.");
    router.push("/dashboard/marketing/campaigns");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/marketing/campaigns">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Campaigns
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Create Campaign</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface p-6 space-y-4"
      >
        <div className="space-y-1">
          <Label className="text-xs">Campaign Name *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">Type</Label>
            <select
              value={campaignType}
              onChange={(e) => setCampaignType(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="welcome">Welcome</option>
              <option value="birthday">Birthday</option>
              <option value="win_back">Win-back</option>
              <option value="special_offer">Special Offer</option>
              <option value="new_menu">New Menu</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Channel</Label>
            <select
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value as "email" | "whatsapp" | "in_app")
              }
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="email">Email</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="in_app">In-App</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Segment</Label>
            <select
              value={segmentId}
              onChange={(e) => setSegmentId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="">All Consented</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Subject</Label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Message Content *</Label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <Button
          type="submit"
          disabled={saving}
          className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          <Send className="mr-1.5 h-4 w-4" />
          Save Campaign Draft
        </Button>
      </form>
    </div>
  );
}
