"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionPlanRecord } from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { saveSubscriptionPlanAction } from "@/services/subscription-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminPlansView({
  plans,
}: {
  plans: SubscriptionPlanRecord[];
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<SubscriptionPlanRecord | null>(null);
  const [showForm, setShowForm] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [monthlyPrice, setMonthlyPrice] = React.useState("999");
  const [annualPrice, setAnnualPrice] = React.useState("9990");
  const [trialDays, setTrialDays] = React.useState("14");
  const [maxOutlets, setMaxOutlets] = React.useState("1");
  const [maxStaff, setMaxStaff] = React.useState("10");
  const [kdsEnabled, setKdsEnabled] = React.useState(true);
  const [loyaltyEnabled, setLoyaltyEnabled] = React.useState(false);
  const [marketingEnabled, setMarketingEnabled] = React.useState(false);
  const [multiOutletEnabled, setMultiOutletEnabled] = React.useState(false);
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [status, setStatus] = React.useState<"active" | "inactive" | "archived">("active");

  function openNew() {
    setEditing(null);
    setName("");
    setSlug("");
    setDescription("");
    setMonthlyPrice("999");
    setAnnualPrice("9990");
    setTrialDays("14");
    setMaxOutlets("1");
    setMaxStaff("10");
    setKdsEnabled(true);
    setLoyaltyEnabled(false);
    setMarketingEnabled(false);
    setMultiOutletEnabled(false);
    setIsFeatured(false);
    setStatus("active");
    setShowForm(true);
  }

  function openEdit(plan: SubscriptionPlanRecord) {
    setEditing(plan);
    setName(plan.name);
    setSlug(plan.slug);
    setDescription(plan.description ?? "");
    setMonthlyPrice(String(plan.monthly_price));
    setAnnualPrice(String(plan.annual_price));
    setTrialDays(String(plan.trial_days));
    setMaxOutlets(String(plan.usage_limits?.max_outlets ?? 1));
    setMaxStaff(String(plan.usage_limits?.max_staff ?? 10));
    setKdsEnabled(Boolean(plan.feature_entitlements?.kds));
    setLoyaltyEnabled(Boolean(plan.feature_entitlements?.loyalty));
    setMarketingEnabled(Boolean(plan.feature_entitlements?.marketing));
    setMultiOutletEnabled(Boolean(plan.feature_entitlements?.multi_outlet));
    setIsFeatured(plan.is_featured);
    setStatus(plan.status);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveSubscriptionPlanAction({
      id: editing?.id,
      name,
      slug,
      description,
      monthlyPrice: Number(monthlyPrice),
      annualPrice: Number(annualPrice),
      trialDays: Number(trialDays),
      maxOutlets: Number(maxOutlets),
      maxStaff: Number(maxStaff),
      kdsEnabled,
      loyaltyEnabled,
      marketingEnabled,
      multiOutletEnabled,
      isFeatured,
      status,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(editing ? "Plan updated." : "Plan created.");
    setShowForm(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create Plan
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-semibold text-[#111827]">
              {editing ? `Edit ${editing.name}` : "New Subscription Plan"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#64748B] hover:text-[#111827]"
            >
              Close
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Plan Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "inactive" | "archived")
                }
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Monthly Price (INR)</Label>
              <Input
                type="number"
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Annual Price (INR)</Label>
              <Input
                type="number"
                value={annualPrice}
                onChange={(e) => setAnnualPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Trial Days</Label>
              <Input
                type="number"
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Max Outlets</Label>
              <Input
                type="number"
                value={maxOutlets}
                onChange={(e) => setMaxOutlets(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Max Staff</Label>
              <Input
                type="number"
                value={maxStaff}
                onChange={(e) => setMaxStaff(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-sm text-[#111827]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={kdsEnabled}
                onChange={(e) => setKdsEnabled(e.target.checked)}
              />
              Kitchen Display (KDS)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={loyaltyEnabled}
                onChange={(e) => setLoyaltyEnabled(e.target.checked)}
              />
              Loyalty &amp; Rewards
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={marketingEnabled}
                onChange={(e) => setMarketingEnabled(e.target.checked)}
              />
              Marketing &amp; Coupons
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={multiOutletEnabled}
                onChange={(e) => setMultiOutletEnabled(e.target.checked)}
              />
              Multi-Outlet Support
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured Plan
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Plan"}
            </Button>
          </div>
        </form>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#111827]">{plan.name}</h3>
                <div className="flex items-center gap-1.5">
                  {plan.is_featured && (
                    <Badge variant="default" className="gap-1">
                      <Sparkles className="h-3 w-3" />
                      Featured
                    </Badge>
                  )}
                  <Badge variant="secondary" className="capitalize">
                    {plan.status}
                  </Badge>
                </div>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">{plan.description}</p>
              <div className="mt-4">
                <p className="text-2xl font-bold text-[#111827]">
                  {formatMoney(plan.monthly_price)}
                  <span className="text-xs font-normal text-[#64748B]">/mo</span>
                </p>
                <p className="text-xs text-[#64748B]">
                  {formatMoney(plan.annual_price)}/yr • {plan.trial_days}-day trial
                </p>
              </div>
              <ul className="mt-4 space-y-1.5 border-t border-[#E5E7EB] pt-3 text-xs text-[#475569]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  Up to {plan.usage_limits?.max_outlets ?? 1} outlets
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  Up to {plan.usage_limits?.max_staff ?? 10} staff
                </li>
                {plan.feature_entitlements?.kds && (
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                    Kitchen Display System
                  </li>
                )}
                {plan.feature_entitlements?.loyalty && (
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                    Loyalty &amp; CRM
                  </li>
                )}
              </ul>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-5 w-full"
              onClick={() => openEdit(plan)}
            >
              Edit Plan
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
