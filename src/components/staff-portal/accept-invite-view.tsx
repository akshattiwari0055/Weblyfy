"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { acceptStaffInvitationAction } from "@/services/staff-actions";
import { Button } from "@/components/ui/button";

export function AcceptInviteView({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  async function handleAccept() {
    setBusy(true);
    const res = await acceptStaffInvitationAction(token);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setDone(true);
    toast.success("Welcome to the team! Invitation accepted.");
    router.push("/staff");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center space-y-5">
        {done ? (
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        ) : (
          <ShieldCheck className="mx-auto h-12 w-12 text-[#E62E4D]" />
        )}
        <h1 className="text-xl font-bold">
          {done ? "Invitation Accepted" : "Accept Staff Invitation"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Confirm to join your restaurant organisation and activate your staff
          workspace access.
        </p>
        <Button
          type="button"
          disabled={busy || done || !token}
          onClick={() => void handleAccept()}
          className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          {busy ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              Activating...
            </>
          ) : (
            "Accept & Continue"
          )}
        </Button>
      </div>
    </div>
  );
}
