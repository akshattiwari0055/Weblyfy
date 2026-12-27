"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import type { RewardRecord } from "@/constants/engagement";
import { redeemRewardAction } from "@/services/engagement-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function CustomerRewardsView({
  customerId,
  pointsBalance,
  rewards,
  redemptions,
}: {
  customerId: string;
  pointsBalance: number;
  rewards: RewardRecord[];
  redemptions: Array<{
    id: string;
    redemption_code_hint: string;
    points_spent: number;
    status: string;
    redeemed_at: string;
  }>;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [latestCode, setLatestCode] = React.useState<string | null>(null);

  async function handleRedeem(rewardId: string) {
    setBusyId(rewardId);
    const idempotencyKey = crypto.randomUUID();
    const res = await redeemRewardAction(customerId, rewardId, idempotencyKey);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setLatestCode(res.code ?? null);
    toast.success(`Reward redeemed! Code: ${res.code}`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-5">
        <div>
          <h1 className="text-xl font-bold">Redeem Rewards</h1>
          <p className="text-xs text-muted-foreground">
            Available balance:{" "}
            <strong className="text-[#E62E4D] font-mono">
              {pointsBalance} pts
            </strong>
          </p>
        </div>
        {latestCode && (
          <Badge className="bg-emerald-600 text-white font-mono text-sm px-3 py-1">
            Code: {latestCode}
          </Badge>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rewards.map((r) => {
          const canAfford = pointsBalance >= r.points_cost;
          return (
            <div
              key={r.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4 space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Gift className="h-5 w-5 text-[#E62E4D]" />
                  <Badge variant="outline" className="font-mono">
                    {r.points_cost} pts
                  </Badge>
                </div>
                <h2 className="mt-2 font-semibold">{r.name}</h2>
                {r.description && (
                  <p className="text-xs text-muted-foreground">
                    {r.description}
                  </p>
                )}
              </div>

              <Button
                type="button"
                disabled={!canAfford || busyId === r.id}
                onClick={() => void handleRedeem(r.id)}
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                {canAfford ? "Redeem Now" : "Insufficient Points"}
              </Button>
            </div>
          );
        })}
      </div>

      {redemptions.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Your Redemption Codes
          </h2>
          <div className="space-y-2 text-xs">
            {redemptions.map((rd) => (
              <div
                key={rd.id}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <span className="font-mono font-bold">
                  {rd.redemption_code_hint}
                </span>
                <span>{rd.points_spent} pts</span>
                <Badge variant="outline" className="capitalize">
                  {rd.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
