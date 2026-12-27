"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Gift, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import type {
  LoyaltyProgramRecord,
  LoyaltyTierRecord,
  RewardRecord,
} from "@/constants/engagement";
import {
  createRewardAction,
  saveLoyaltyProgramAction,
} from "@/services/engagement-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoyaltyOverviewView({
  program,
  tiers,
  rewards,
}: {
  program: LoyaltyProgramRecord | null;
  tiers: LoyaltyTierRecord[];
  rewards: RewardRecord[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState(program?.name ?? "Weblyfy Rewards");
  const [pointsPer100, setPointsPer100] = React.useState(
    String(program?.points_per_100 ?? 5)
  );
  const [minOrder, setMinOrder] = React.useState(
    String(program?.min_eligible_order_amount ?? 100)
  );
  const [pointValue, setPointValue] = React.useState(
    String(program?.point_value_currency ?? 1)
  );
  const [minRedeem, setMinRedeem] = React.useState(
    String(program?.min_redemption_points ?? 50)
  );
  const [maxRedeemPct, setMaxRedeemPct] = React.useState(
    String(program?.max_redemption_percentage ?? 50)
  );
  const [savingProg, setSavingProg] = React.useState(false);

  const [rewardName, setRewardName] = React.useState("");
  const [rewardCost, setRewardCost] = React.useState("100");
  const [rewardType, setRewardType] = React.useState<
    "free_item" | "flat_discount" | "percentage_discount" | "custom"
  >("flat_discount");
  const [rewardVal, setRewardVal] = React.useState("100");
  const [savingReward, setSavingReward] = React.useState(false);

  async function handleSaveProgram(e: React.FormEvent) {
    e.preventDefault();
    setSavingProg(true);
    const res = await saveLoyaltyProgramAction({
      name,
      pointsPer100: Number(pointsPer100),
      minEligibleOrderAmount: Number(minOrder),
      pointValueCurrency: Number(pointValue),
      minRedemptionPoints: Number(minRedeem),
      maxRedemptionPercentage: Number(maxRedeemPct),
    });
    setSavingProg(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Loyalty program saved.");
    router.refresh();
  }

  async function handleCreateReward(e: React.FormEvent) {
    e.preventDefault();
    setSavingReward(true);
    const res = await createRewardAction({
      name: rewardName,
      pointsCost: Number(rewardCost),
      rewardType,
      rewardValue: Number(rewardVal),
    });
    setSavingReward(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Reward added to catalogue.");
    setRewardName("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Loyalty &amp; Rewards
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure points earning, membership tiers, and reward catalogue.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/loyalty/programs">Programs</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/loyalty/rewards">Rewards</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/loyalty/transactions">Points Ledger</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Program Configuration */}
        <form
          onSubmit={handleSaveProgram}
          className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Loyalty Program Rules
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Program Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Points per ₹100 Spent</Label>
              <Input
                type="number"
                step="0.5"
                value={pointsPer100}
                onChange={(e) => setPointsPer100(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Min Order Amount (₹)</Label>
              <Input
                type="number"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">1 Point Value (₹)</Label>
              <Input
                type="number"
                step="0.1"
                value={pointValue}
                onChange={(e) => setPointValue(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Min Redemption Points</Label>
              <Input
                type="number"
                value={minRedeem}
                onChange={(e) => setMinRedeem(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Max Redemption % of Bill</Label>
              <Input
                type="number"
                value={maxRedeemPct}
                onChange={(e) => setMaxRedeemPct(e.target.value)}
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={savingProg}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Save className="mr-1.5 h-4 w-4" />
            Save Program
          </Button>

          {tiers.length > 0 && (
            <div className="border-t border-border pt-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Loyalty Tiers
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {tiers.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-border p-2.5"
                  >
                    <p className="font-bold">{t.name}</p>
                    <p className="text-muted-foreground">
                      ₹{t.threshold_spend}+ • {t.multiplier}x pts
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Reward Catalogue */}
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Reward Catalogue ({rewards.length})
            </h2>
          </div>

          <form
            onSubmit={handleCreateReward}
            className="grid gap-3 rounded-xl border border-border bg-muted/20 p-3.5 sm:grid-cols-2"
          >
            <Input
              value={rewardName}
              onChange={(e) => setRewardName(e.target.value)}
              placeholder="Reward name (e.g. Free Brownie)"
              required
              className="sm:col-span-2"
            />
            <Input
              type="number"
              value={rewardCost}
              onChange={(e) => setRewardCost(e.target.value)}
              placeholder="Points cost"
              required
            />
            <select
              value={rewardType}
              onChange={(e) =>
                setRewardType(e.target.value as typeof rewardType)
              }
              className="h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="flat_discount">Flat Discount (₹)</option>
              <option value="percentage_discount">Percentage Off (%)</option>
              <option value="free_item">Free Item</option>
              <option value="custom">Custom Reward</option>
            </select>
            <Input
              type="number"
              value={rewardVal}
              onChange={(e) => setRewardVal(e.target.value)}
              placeholder="Value"
            />
            <Button
              type="submit"
              disabled={savingReward}
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add Reward
            </Button>
          </form>

          <div className="space-y-2">
            {rewards.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-border p-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {r.reward_type.replace("_", " ")}
                  </p>
                </div>
                <Badge className="bg-[#E62E4D]/10 text-[#E62E4D] border border-[#E62E4D]/30 font-mono">
                  {r.points_cost} pts
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
