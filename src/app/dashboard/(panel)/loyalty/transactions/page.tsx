import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Points Ledger",
};

export default async function DashboardLoyaltyTransactionsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/loyalty">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Loyalty
          </Link>
        </Button>
        <h1 className="text-xl font-bold">
          Loyalty Points Ledger ({data.transactions.length})
        </h1>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.transactions.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No loyalty point transactions yet.
                </td>
              </tr>
            ) : (
              data.transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3 font-medium">
                    {tx.customer_name}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {tx.transaction_type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold">
                    {tx.points > 0 ? `+${tx.points}` : tx.points}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {tx.description || "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(tx.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
