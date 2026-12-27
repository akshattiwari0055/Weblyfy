"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import type { DiscountRuleRecord } from "@/constants/billing";
import {
  createDiscountRuleAction,
  toggleDiscountStatusAction,
} from "@/services/billing-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DiscountsView({
  discounts,
}: {
  discounts: DiscountRuleRecord[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [couponCode, setCouponCode] = React.useState("");
  const [discountType, setDiscountType] = React.useState<
    "percentage" | "fixed"
  >("percentage");
  const [discountValue, setDiscountValue] = React.useState("10");
  const [minOrder, setMinOrder] = React.useState("0");
  const [maxDiscount, setMaxDiscount] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createDiscountRuleAction({
      name,
      couponCode: couponCode.trim() || undefined,
      discountType,
      discountValue: Number(discountValue),
      minimumOrderAmount: Number(minOrder) || 0,
      maximumDiscount: maxDiscount ? Number(maxDiscount) : null,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Discount rule created.");
    setName("");
    setCouponCode("");
    router.refresh();
  }

  async function handleToggle(d: DiscountRuleRecord) {
    const next = d.status === "active" ? "inactive" : "active";
    const res = await toggleDiscountStatusAction(d.id, next);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Discount marked ${next}.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/billing">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Billing
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Discounts &amp; Coupons</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            New Discount Rule
          </h2>
          <div className="space-y-1">
            <Label className="text-xs">Rule Name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="E.g. Weekend 10% Off"
              required
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Coupon Code (optional)</Label>
            <Input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="E.g. WEEKEND10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "percentage" | "fixed")
                }
                className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Value</Label>
              <Input
                type="number"
                step="0.01"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Min Order (₹)</Label>
              <Input
                type="number"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Max Cap (₹)</Label>
              <Input
                type="number"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <Button
            type="submit"
            disabled={saving}
            className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Create Discount
          </Button>
        </form>

        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3 lg:col-span-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Configured Rules ({discounts.length})
          </h2>
          {discounts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No discount rules configured yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {discounts.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3.5 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{d.name}</span>
                      {d.coupon_code && (
                        <Badge variant="outline" className="font-mono">
                          {d.coupon_code}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {d.discount_value}
                      {d.discount_type === "percentage" ? "%" : " ₹"} off • Used{" "}
                      {d.usage_count} times
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleToggle(d)}
                  >
                    {d.status === "active" ? "Disable" : "Enable"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
