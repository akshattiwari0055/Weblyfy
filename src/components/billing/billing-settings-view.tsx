"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import type { BillingSettingsRecord, GstMode } from "@/constants/billing";
import { saveBillingSettingsAction } from "@/services/billing-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BillingSettingsView({
  outletId,
  outletName,
  settings,
  razorpayConfigured,
}: {
  outletId: string;
  outletName: string;
  settings: BillingSettingsRecord | null;
  razorpayConfigured: boolean;
}) {
  const router = useRouter();
  const [taxLabel, setTaxLabel] = React.useState(settings?.tax_label ?? "GST");
  const [taxPercentage, setTaxPercentage] = React.useState(
    String(settings?.tax_percentage ?? 5)
  );
  const [taxInclusive, setTaxInclusive] = React.useState(
    settings?.tax_inclusive ?? false
  );
  const [gstMode, setGstMode] = React.useState<GstMode>(
    settings?.gst_mode ?? "cgst_sgst"
  );
  const [gstin, setGstin] = React.useState(settings?.gstin ?? "");
  const [legalBillingName, setLegalBillingName] = React.useState(
    settings?.legal_billing_name ?? ""
  );
  const [billingState, setBillingState] = React.useState(
    settings?.billing_state ?? ""
  );
  const [billingAddress, setBillingAddress] = React.useState(
    settings?.billing_address ?? ""
  );
  const [invoicePrefix, setInvoicePrefix] = React.useState(
    settings?.invoice_prefix ?? "INV"
  );
  const [serviceEnabled, setServiceEnabled] = React.useState(
    settings?.service_charge_enabled ?? false
  );
  const [servicePercent, setServicePercent] = React.useState(
    String(settings?.service_charge_percentage ?? 0)
  );
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveBillingSettingsAction({
      outletId,
      taxLabel,
      taxPercentage: Number(taxPercentage) || 0,
      taxInclusive,
      gstMode,
      gstin,
      legalBillingName,
      billingState,
      billingAddress,
      invoicePrefix,
      serviceChargeEnabled: serviceEnabled,
      serviceChargePercentage: Number(servicePercent) || 0,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Billing & GST settings saved.");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/billing">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Billing
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">GST &amp; Billing Settings</h1>
          <p className="text-xs text-muted-foreground">{outletName}</p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-border bg-surface p-6 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Legal Business Name</Label>
            <Input
              value={legalBillingName}
              onChange={(e) => setLegalBillingName(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">GSTIN</Label>
            <Input
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="27ABCDE1234F1Z5"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Billing State</Label>
            <Input
              value={billingState}
              onChange={(e) => setBillingState(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Invoice Prefix</Label>
            <Input
              value={invoicePrefix}
              onChange={(e) => setInvoicePrefix(e.target.value)}
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Billing Address</Label>
            <Input
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">GST Mode</Label>
            <select
              value={gstMode}
              onChange={(e) => setGstMode(e.target.value as GstMode)}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
            >
              <option value="cgst_sgst">Intra-State (CGST + SGST)</option>
              <option value="igst">Inter-State (IGST)</option>
              <option value="exempt">Tax Exempt (0%)</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tax Rate (%)</Label>
            <Input
              type="number"
              step="0.01"
              value={taxPercentage}
              onChange={(e) => setTaxPercentage(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tax Label</Label>
            <Input
              value={taxLabel}
              onChange={(e) => setTaxLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Service Charge (%)</Label>
            <Input
              type="number"
              step="0.01"
              value={servicePercent}
              onChange={(e) => setServicePercent(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-sm pt-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={taxInclusive}
              onChange={(e) => setTaxInclusive(e.target.checked)}
            />
            <span>GST-inclusive menu pricing</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={serviceEnabled}
              onChange={(e) => setServiceEnabled(e.target.checked)}
            />
            <span>Enable service charge</span>
          </label>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          <strong>Razorpay Gateway Status:</strong>{" "}
          {razorpayConfigured
            ? "Configured via server environment variables."
            : "Not configured (add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET in .env.local / Vercel for test/live UPI & Card payments)."}
        </div>

        <Button
          type="submit"
          disabled={saving}
          className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          <Save className="mr-1.5 h-4 w-4" />
          Save Settings
        </Button>
      </form>
    </div>
  );
}
