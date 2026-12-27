"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Megaphone, MessageSquare, Plus, Save, Zap } from "lucide-react";
import { toast } from "sonner";
import type {
  CustomerAutomationRecord,
  MarketingCampaignRecord,
  WhatsAppConfigRecord,
} from "@/constants/engagement";
import {
  createAutomationAction,
  saveWhatsAppConfigAction,
} from "@/services/engagement-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MarketingOverviewView({
  campaigns,
  automations,
  whatsappConfig,
  whatsappTokenPresent,
}: {
  campaigns: MarketingCampaignRecord[];
  automations: CustomerAutomationRecord[];
  whatsappConfig: WhatsAppConfigRecord | null;
  whatsappTokenPresent: boolean;
}) {
  const router = useRouter();
  const [phoneId, setPhoneId] = React.useState(
    whatsappConfig?.phone_number_id ?? ""
  );
  const [bizId, setBizId] = React.useState(
    whatsappConfig?.business_account_id ?? ""
  );
  const [savingWa, setSavingWa] = React.useState(false);

  const [autoName, setAutoName] = React.useState("");
  const [trigger, setTrigger] = React.useState<
    "welcome" | "birthday" | "win_back" | "feedback" | "loyalty_credit"
  >("welcome");

  async function handleSaveWa(e: React.FormEvent) {
    e.preventDefault();
    setSavingWa(true);
    const res = await saveWhatsAppConfigAction({
      phoneNumberId: phoneId,
      businessAccountId: bizId,
    });
    setSavingWa(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("WhatsApp configuration saved.");
    router.refresh();
  }

  async function handleCreateAutomation(e: React.FormEvent) {
    e.preventDefault();
    const res = await createAutomationAction({
      name: autoName,
      triggerType: trigger,
      channel: "email",
      delayHours: 0,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Automation rule created.");
    setAutoName("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Marketing &amp; Automations
          </h1>
          <p className="text-sm text-muted-foreground">
            Consent-checked email &amp; WhatsApp Business campaigns and
            lifecycle triggers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/marketing/campaigns">Campaigns</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/marketing/automations">Automations</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/marketing/coupons">Coupons</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/dashboard/marketing/campaigns/new">
              <Plus className="mr-1.5 h-4 w-4" />
              New Campaign
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* WhatsApp Business Platform Config */}
        <form
          onSubmit={handleSaveWa}
          className="rounded-2xl border border-border bg-surface p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                WhatsApp Business Platform
              </h2>
            </div>
            <Badge variant="outline">
              {whatsappTokenPresent ? "Token Ready" : "Credentials Needed"}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground">
            Uses official Meta WhatsApp Cloud API. Add{" "}
            <code>WHATSAPP_ACCESS_TOKEN</code> in server environment variables
            for live delivery.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Phone Number ID</Label>
              <Input
                value={phoneId}
                onChange={(e) => setPhoneId(e.target.value)}
                placeholder="1092837465..."
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Business Account ID</Label>
              <Input
                value={bizId}
                onChange={(e) => setBizId(e.target.value)}
                placeholder="8837465..."
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={savingWa}
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Save WhatsApp Config
          </Button>
        </form>

        {/* Quick Automation Builder */}
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Automated Workflows ({automations.length})
            </h2>
          </div>

          <form onSubmit={handleCreateAutomation} className="flex gap-2">
            <Input
              value={autoName}
              onChange={(e) => setAutoName(e.target.value)}
              placeholder="Workflow name (e.g. Welcome Bonus)"
              required
              className="h-9 text-xs"
            />
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as typeof trigger)}
              className="h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="welcome">Welcome</option>
              <option value="birthday">Birthday</option>
              <option value="win_back">Win-back</option>
              <option value="feedback">Feedback</option>
              <option value="loyalty_credit">Loyalty</option>
            </select>
            <Button
              type="submit"
              size="sm"
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              Add
            </Button>
          </form>

          <div className="space-y-2 text-xs">
            {automations.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-border p-2.5"
              >
                <span>
                  <strong>{a.name}</strong> ({a.trigger_type})
                </span>
                <Badge variant="outline" className="capitalize">
                  {a.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Campaigns */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-[#E62E4D]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Recent Campaigns ({campaigns.length})
          </h2>
        </div>
        {campaigns.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No marketing campaigns created yet.
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            {campaigns.slice(0, 6).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-border p-3"
              >
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {c.channel} • {c.campaign_type}
                  </p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {c.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
