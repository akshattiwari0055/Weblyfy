import type { Metadata } from "next";
import { CustomerShell } from "@/components/customer-portal/customer-shell";
import { Badge } from "@/components/ui/badge";
import { requireAuthContext } from "@/lib/auth/session";
import { getCustomerPortalData } from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "My Loyalty Points",
};

export default async function CustomerLoyaltyPage() {
  const ctx = await requireAuthContext();
  const data = await getCustomerPortalData(ctx.userId);
  const name = ctx.profile?.full_name || ctx.email.split("@")[0] || "Guest";

  return (
    <CustomerShell name={name}>
      <div className="space-y-6">
        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-5">
          <div>
            <h1 className="text-xl font-bold">Points &amp; Tier</h1>
            <p className="text-xs text-muted-foreground">
              Tier: {data?.tierName ?? "Bronze"}
            </p>
          </div>
          <span className="font-mono text-2xl font-bold text-[#E62E4D]">
            {data?.pointsBalance ?? 0} pts
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!data || data.transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-xs text-muted-foreground"
                  >
                    No points transactions yet.
                  </td>
                </tr>
              ) : (
                data.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="capitalize">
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
                      {new Date(tx.created_at).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CustomerShell>
  );
}
