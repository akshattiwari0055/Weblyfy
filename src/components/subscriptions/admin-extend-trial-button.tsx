"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminExtendTrialAction } from "@/services/subscription-actions";
import { Button } from "@/components/ui/button";

export function AdminExtendTrialButton({
  subscriptionId,
  days = 7,
}: {
  subscriptionId: string;
  days?: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function handleExtend() {
    setBusy(true);
    const res = await adminExtendTrialAction(subscriptionId, days);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Trial extended by ${days} days.`);
    router.refresh();
  }

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={handleExtend}
    >
      {busy ? "Updating..." : `+${days} Days`}
    </Button>
  );
}
