"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PlatformBillingSettingsRecord } from "@/constants/subscriptions";
import { savePlatformBillingSettingsAction } from "@/services/subscription-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminBillingSettingsView({
  settings,
}: {
  settings: PlatformBillingSettingsRecord | null;
}) {
  const router = useRouter();
  const [legalEntityName, setLegalEntityName] = React.useState(
    settings?.legal_entity_name ?? "Weblyfy Technologies Pvt. Ltd."
  );
  const [gstin, setGstin] = React.useState(settings?.gstin ?? "");
  const [billingAddress, setBillingAddress] = React.useState(
    settings?.billing_address ?? ""
  );
  const [billingState, setBillingState] = React.useState(
    settings?.billing_state ?? "Karnataka"
  );
  const [invoicePrefix, setInvoicePrefix] = React.useState(
    settings?.invoice_prefix ?? "WBL-SAAS"
  );
  const [taxPercentage, setTaxPercentage] = React.useState(
    String(settings?.tax_percentage ?? 18)
  );
  const [gracePeriodDays, setGracePeriodDays] = React.useState(
    String(settings?.grace_period_days ?? 7)
  );
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await savePlatformBillingSettingsAction({
      legalEntityName,
      gstin,
      billingAddress,
      billingState,
      invoicePrefix,
      taxPercentage: Number(taxPercentage),
      gracePeriodDays: Number(gracePeriodDays),
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Platform billing settings saved.");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Legal Entity Name</Label>
          <Input
            value={legalEntityName}
            onChange={(e) => setLegalEntityName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Weblyfy GSTIN</Label>
          <Input
            placeholder="29ABCDE1234F1Z5"
            value={gstin}
            onChange={(e) => setGstin(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Billing State</Label>
          <Input
            value={billingState}
            onChange={(e) => setBillingState(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>SaaS Invoice Prefix</Label>
          <Input
            value={invoicePrefix}
            onChange={(e) => setInvoicePrefix(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Default GST %</Label>
          <Input
            type="number"
            value={taxPercentage}
            onChange={(e) => setTaxPercentage(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Dunning Grace Period (Days)</Label>
          <Input
            type="number"
            value={gracePeriodDays}
            onChange={(e) => setGracePeriodDays(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Registered Billing Address</Label>
        <Input
          value={billingAddress}
          onChange={(e) => setBillingAddress(e.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </form>
  );
}
