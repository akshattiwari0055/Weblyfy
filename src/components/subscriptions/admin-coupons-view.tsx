"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionCouponRecord } from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { createSubscriptionCouponAction } from "@/services/subscription-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminCouponsView({
  coupons,
}: {
  coupons: SubscriptionCouponRecord[];
}) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [discountType, setDiscountType] = React.useState<"percentage" | "fixed">(
    "percentage"
  );
  const [discountValue, setDiscountValue] = React.useState("20");
  const [usageLimit, setUsageLimit] = React.useState("100");
  const [saving, setSaving] = React.useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createSubscriptionCouponAction({
      code,
      discountType,
      discountValue: Number(discountValue),
      usageLimit: usageLimit ? Number(usageLimit) : null,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("SaaS coupon created.");
    setCode("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-[#E5E7EB] bg-white p-6"
      >
        <h2 className="text-base font-semibold text-[#111827]">
          Create Promotional Coupon
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Coupon Code</Label>
            <Input
              placeholder="LAUNCH20"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Discount Type</Label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percentage" | "fixed")
              }
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (INR)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Value</Label>
            <Input
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Usage Limit</Label>
            <Input
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button type="submit" disabled={saving}>
            <Plus className="mr-1.5 h-4 w-4" />
            {saving ? "Creating..." : "Create Coupon"}
          </Button>
        </div>
      </form>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {coupons.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <TicketPercent className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No SaaS coupons yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Discount</th>
                  <th className="px-5 py-3">Redemptions</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-mono font-semibold text-[#111827]">
                      {c.code}
                    </td>
                    <td className="px-5 py-3 text-[#111827]">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}%`
                        : formatMoney(c.discount_value)}
                    </td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {c.usage_count} / {c.usage_limit ?? "Unlimited"}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          c.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
