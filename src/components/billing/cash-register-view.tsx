"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Banknote, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import type {
  CashMovementRecord,
  CashRegisterSessionRecord,
} from "@/constants/billing";
import { formatMoney } from "@/constants/ordering";
import {
  closeCashRegisterAction,
  openCashRegisterAction,
  recordCashMovementAction,
} from "@/services/billing-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CashRegisterView({
  outletId,
  outletName,
  openSession,
  history,
  movements,
}: {
  outletId: string;
  outletName: string;
  openSession: CashRegisterSessionRecord | null;
  history: CashRegisterSessionRecord[];
  movements: CashMovementRecord[];
}) {
  const router = useRouter();
  const [openingBalance, setOpeningBalance] = React.useState("2000");
  const [closingBalance, setClosingBalance] = React.useState("");
  const [movType, setMovType] = React.useState<"cash_in" | "cash_out">(
    "cash_in"
  );
  const [movAmount, setMovAmount] = React.useState("");
  const [movReason, setMovReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const expectedCash = React.useMemo(() => {
    if (!openSession) return 0;
    let total = openSession.opening_balance;
    for (const m of movements) {
      if (m.movement_type === "cash_sale" || m.movement_type === "cash_in") {
        total += m.amount;
      } else {
        total -= m.amount;
      }
    }
    return total;
  }, [movements, openSession]);

  async function handleOpen(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await openCashRegisterAction({
      outletId,
      openingBalance: Number(openingBalance) || 0,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Cash register opened.");
    router.refresh();
  }

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!openSession) return;
    setBusy(true);
    const res = await recordCashMovementAction({
      registerSessionId: openSession.id,
      movementType: movType,
      amount: Number(movAmount),
      reason: movReason,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Cash movement recorded.");
    setMovAmount("");
    setMovReason("");
    router.refresh();
  }

  async function handleClose(e: React.FormEvent) {
    e.preventDefault();
    if (!openSession) return;
    setBusy(true);
    const res = await closeCashRegisterAction({
      registerSessionId: openSession.id,
      closingBalance: Number(closingBalance) || 0,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Cash register closed & reconciled.");
    setClosingBalance("");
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
        <div>
          <h1 className="text-xl font-bold">Cash Register Management</h1>
          <p className="text-xs text-muted-foreground">{outletName}</p>
        </div>
      </div>

      {!openSession ? (
        <form
          onSubmit={handleOpen}
          className="max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Unlock className="h-4 w-4 text-emerald-600" />
            <h2 className="font-semibold">Open Cash Register Session</h2>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Opening Cash Balance (₹)</Label>
            <Input
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            Open Register
          </Button>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote className="h-4 w-4 text-emerald-600" />
                <h2 className="font-semibold">Active Register</h2>
              </div>
              <Badge className="bg-emerald-600 text-white">Open</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Opening</p>
                <p className="font-mono font-bold">
                  {formatMoney(openSession.opening_balance)}
                </p>
              </div>
              <div className="rounded-xl bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Expected Cash</p>
                <p className="font-mono font-bold text-[#E62E4D]">
                  {formatMoney(expectedCash)}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleMovement}
              className="space-y-3 border-t border-border pt-3"
            >
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Cash In / Cash Out Adjustment
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={movType}
                  onChange={(e) =>
                    setMovType(e.target.value as "cash_in" | "cash_out")
                  }
                  className="h-9 rounded-md border border-border bg-background px-2 text-xs"
                >
                  <option value="cash_in">Cash In</option>
                  <option value="cash_out">Cash Out</option>
                </select>
                <Input
                  type="number"
                  step="0.01"
                  value={movAmount}
                  onChange={(e) => setMovAmount(e.target.value)}
                  placeholder="Amount"
                  required
                />
              </div>
              <Input
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                placeholder="Reason (e.g. petty cash, milk purchase)"
                required
              />
              <Button type="submit" variant="outline" size="sm" disabled={busy}>
                Record Movement
              </Button>
            </form>

            <form
              onSubmit={handleClose}
              className="space-y-3 border-t border-border pt-3"
            >
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Close Register
              </p>
              <Input
                type="number"
                step="0.01"
                value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
                placeholder="Actual counted cash (₹)"
                required
              />
              <Button
                type="submit"
                disabled={busy}
                className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                <Lock className="mr-1.5 h-3.5 w-3.5" />
                Close Register
              </Button>
            </form>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 space-y-3 lg:col-span-7">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Session Movements ({movements.length})
            </h2>
            <div className="divide-y divide-border text-xs max-h-96 overflow-y-auto">
              {movements.map((m) => (
                <div key={m.id} className="flex justify-between py-2.5">
                  <div>
                    <p className="font-semibold capitalize">
                      {m.movement_type.replace("_", " ")}
                    </p>
                    <p className="text-muted-foreground">{m.reason}</p>
                  </div>
                  <span className="font-mono font-bold">
                    {formatMoney(m.amount)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {history.filter((h) => h.status === "closed").length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Previous Closed Sessions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2">Closed</th>
                  <th className="py-2">Opening</th>
                  <th className="py-2">Expected</th>
                  <th className="py-2">Actual</th>
                  <th className="py-2">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history
                  .filter((h) => h.status === "closed")
                  .map((h) => (
                    <tr key={h.id}>
                      <td className="py-2">
                        {h.closed_at
                          ? new Date(h.closed_at).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : "-"}
                      </td>
                      <td className="py-2 font-mono">
                        {formatMoney(h.opening_balance)}
                      </td>
                      <td className="py-2 font-mono">
                        {formatMoney(h.expected_balance ?? 0)}
                      </td>
                      <td className="py-2 font-mono">
                        {formatMoney(h.closing_balance ?? 0)}
                      </td>
                      <td className="py-2 font-mono font-bold">
                        {formatMoney(h.difference ?? 0)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
